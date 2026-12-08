// Line-item extraction ported from internal/store/htmlreceipt.go.
//
// HU receipts carry their line items inside the htmlPrintedReceipt string. Each
// article is a <span class="article"> carrying data attributes, e.g.:
//
//   <span class="article" data-art-id="0004685" data-art-quantity="2"
//         data-unit-price="445,00" data-tax-type="B"
//         data-art-description="CAMEMBERT SAJT">CAMEMBERT SAJT   890  B00</span>
//
// Each article typically appears twice: once as a "qty * unit price" breakdown
// line (its text contains '*') and once as the description line that ends with
// the line total and a tax code (e.g. "B00"). We keep the description line.

import { parseAmount } from "./normalize";

/** A single article extracted from a receipt's printed HTML. */
export interface HtmlItem {
  name: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

// U+00A0 (non-breaking space). Built from an escape so the source has no literal
// nbsp byte. Amounts use it as a thousands separator; regular spaces only pad the
// name from the amount and must NOT count as part of the number.
const NBSP = String.fromCharCode(0xa0);

const articleSpanRe = /<span\b([^>]*\bclass="article"[^>]*)>([\s\S]*?)<\/span>/g;
const dataAttrRe = /data-([a-z-]+)="([^"]*)"/g;
const tagStripRe = /<[^>]+>/g;
const taxCodeTailRe = /\s+[A-Za-z]\d{2}\s*$/;
const trailingNumRe = new RegExp("([0-9][0-9.,\\u00A0]*)$");
// Receipt layouts print the currency in different places; these are tried in
// order (see receiptCurrency). Amounts in the raw HTML may spell the thousands
// separator as "&nbsp;". Kept identical to currencyRes in Go.
const currencyRes = [
  // <span class="currency" data-currency="Ft">
  /data-currency="([^"]+)"/,
  // "3,000 db  *  3&nbsp;299,00 Ft /db"
  /\*\s+[0-9](?:[0-9.,\u00A0]|&nbsp;)*\s+(\S+)\s*\//,
  // <span id="purchase_summary_1">RÉSZÖSSZEG:  13&nbsp;989 Ft </span>
  /purchase_summary_\d+"[^>]*>[^<]*?\d(?:[0-9.,\u00A0]|&nbsp;)*\s+([^\s\d<]+)\s*<\/span>/,
];

// ISO-8859-1 entity names for code points 160..255, in order. Receipts spell
// Hungarian letters this way (&Aacute;, &Ouml;, ...) and use &brvbar; for frames.
const LATIN1_ENTITIES = (
  "nbsp iexcl cent pound curren yen brvbar sect uml copy ordf laquo not shy reg macr " +
  "deg plusmn sup2 sup3 acute micro para middot cedil sup1 ordm raquo frac14 frac12 frac34 iquest " +
  "Agrave Aacute Acirc Atilde Auml Aring AElig Ccedil Egrave Eacute Ecirc Euml Igrave Iacute Icirc Iuml " +
  "ETH Ntilde Ograve Oacute Ocirc Otilde Ouml times Oslash Ugrave Uacute Ucirc Uuml Yacute THORN szlig " +
  "agrave aacute acirc atilde auml aring aelig ccedil egrave eacute ecirc euml igrave iacute icirc iuml " +
  "eth ntilde ograve oacute ocirc otilde ouml divide oslash ugrave uacute ucirc uuml yacute thorn yuml"
).split(" ");

const NAMED_ENTITIES: Record<string, string> = {
  ...Object.fromEntries(LATIN1_ENTITIES.map((name, i) => [name, String.fromCharCode(160 + i)])),
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  ndash: "\u2013",
  mdash: "\u2014",
  lsquo: "\u2018",
  rsquo: "\u2019",
  ldquo: "\u201c",
  rdquo: "\u201d",
  bdquo: "\u201e",
  hellip: "\u2026",
  bull: "\u2022",
  euro: "\u20ac",
};

const entityRe = /&(#[xX][0-9a-fA-F]+|#\d+|[a-zA-Z][a-zA-Z0-9]*);/g;

/**
 * HTML-entity decoder matching Go's html.UnescapeString for what receipts use,
 * in one pass so "&amp;lt;" stays "&lt;". "&nbsp;" decodes to U+00A0 (not a
 * regular space) so the number regexes above can tell thousands separators
 * from padding. Unknown names are left as they are.
 */
function unescapeHTML(s: string): string {
  return s.replace(entityRe, (whole, ref: string) => {
    if (ref[0] !== "#") return NAMED_ENTITIES[ref] ?? whole;
    const hex = ref[1] === "x" || ref[1] === "X";
    const code = parseInt(ref.slice(hex ? 2 : 1), hex ? 16 : 10);
    return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
  });
}

const preBlockRe = /<pre[^>]*>([\s\S]*)<\/pre>/i;

/**
 * A printed receipt's HTML as the plain monospace text it shows on paper, for
 * display and sharing. Mirrors PrintedText in internal/store/htmlreceipt.go.
 */
export function printedText(doc: string): string {
  const body = preBlockRe.exec(doc)?.[1] ?? doc;
  return unescapeHTML(body.replace(tagStripRe, ""))
    .split(NBSP)
    .join(" ")
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[ \t]+$/, ""))
    .join("\n")
    .replace(/^\n+|\n+$/g, "");
}

/** The currency token printed on a receipt, or "". */
export function receiptCurrency(doc: string): string {
  for (const re of currencyRes) {
    const m = re.exec(doc);
    if (m) return unescapeHTML(m[1]).trim();
  }
  return "";
}

/**
 * Extract the article line items and the currency token from a printed
 * receipt's HTML.
 */
export function parseHTMLReceipt(doc: string): { items: HtmlItem[]; currency: string } {
  const currency = receiptCurrency(doc);

  const items: HtmlItem[] = [];
  for (const sm of doc.matchAll(articleSpanRe)) {
    const attrsRaw = sm[1];
    const inner = sm[2];
    const text = unescapeHTML(inner.replace(tagStripRe, "")).trim();
    if (text.includes("*")) continue; // the "qty * unit price" breakdown line

    const attrs: Record<string, string> = {};
    for (const a of attrsRaw.matchAll(dataAttrRe)) {
      attrs[a[1]] = unescapeHTML(a[2]);
    }
    const name = (attrs["art-description"] ?? "").trim();
    if (name === "") continue;

    const item: HtmlItem = {
      name,
      quantity: parseAmount(attrs["art-quantity"] ?? ""),
      unitPrice: parseAmount(attrs["unit-price"] ?? ""),
      totalPrice: 0,
    };
    // Line total: the trailing number once the tax code is stripped.
    const tail = text.replace(taxCodeTailRe, "").trim();
    const m = trailingNumRe.exec(tail);
    if (m) item.totalPrice = parseAmount(m[1]);
    if (item.totalPrice === 0) item.totalPrice = item.quantity * item.unitPrice;

    items.push(item);
  }

  return { items, currency };
}
