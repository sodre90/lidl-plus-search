package store

import (
	"html"
	"regexp"
	"strings"
)

// htmlItem is a single article extracted from a receipt's printed HTML.
type htmlItem struct {
	Name       string
	Quantity   float64
	UnitPrice  float64
	TotalPrice float64
}

// HU receipts carry their line items inside the htmlPrintedReceipt string. Each
// article is a <span class="article"> carrying data attributes, e.g.:
//
//	<span class="article" data-art-id="0004685" data-art-quantity="2"
//	      data-unit-price="445,00" data-tax-type="B"
//	      data-art-description="CAMEMBERT SAJT">CAMEMBERT SAJT   890  B00</span>
//
// Each article typically appears twice: once as a "qty * unit price" breakdown
// line (its text contains '*') and once as the description line that ends with
// the line total and a tax code (e.g. "B00"). We keep the description line.
var (
	articleSpanRe = regexp.MustCompile(`(?s)<span\b([^>]*\bclass="article"[^>]*)>(.*?)</span>`)
	dataAttrRe    = regexp.MustCompile(`data-([a-z-]+)="([^"]*)"`)
	tagStripRe    = regexp.MustCompile(`<[^>]+>`)
	taxCodeTailRe = regexp.MustCompile(`\s+[A-Za-z]\d{2}\s*$`)
	// The amount may use a non-breaking space (U+00A0) as thousands separator,
	// but regular spaces only pad the name from the amount — so they must NOT be
	// part of the number, otherwise digits in the name get merged in.
	trailingNumRe = regexp.MustCompile(`([0-9][0-9.,\x{00a0}]*)$`)
	// Receipt layouts print the currency in different places; these are tried
	// in order (see receiptCurrency). Amounts in the raw HTML may spell the
	// thousands separator as "&nbsp;".
	currencyRes = []*regexp.Regexp{
		// <span class="currency" data-currency="Ft">
		regexp.MustCompile(`data-currency="([^"]+)"`),
		// "3,000 db  *  3&nbsp;299,00 Ft /db"
		regexp.MustCompile(`\*\s+[0-9](?:[0-9.,\x{00a0}]|&nbsp;)*\s+(\S+)\s*/`),
		// <span id="purchase_summary_1">RÉSZÖSSZEG:  13&nbsp;989 Ft </span>
		regexp.MustCompile(`purchase_summary_\d+"[^>]*>[^<]*?\d(?:[0-9.,\x{00a0}]|&nbsp;)*\s+([^\s\d<]+)\s*</span>`),
	}
	preBlockRe = regexp.MustCompile(`(?is)<pre[^>]*>(.*)</pre>`)
)

// PrintedText renders a printed receipt's HTML as the plain monospace text it
// shows on paper, for display and sharing.
func PrintedText(doc string) string {
	if m := preBlockRe.FindStringSubmatch(doc); m != nil {
		doc = m[1]
	}
	text := html.UnescapeString(tagStripRe.ReplaceAllString(doc, ""))
	text = strings.ReplaceAll(text, "\u00a0", " ")
	text = strings.ReplaceAll(text, "\r\n", "\n")
	lines := strings.Split(text, "\n")
	for i, line := range lines {
		lines[i] = strings.TrimRight(line, " \t")
	}
	return strings.Trim(strings.Join(lines, "\n"), "\n")
}

// receiptCurrency returns the currency token printed on a receipt, or "".
func receiptCurrency(doc string) string {
	for _, re := range currencyRes {
		if m := re.FindStringSubmatch(doc); m != nil {
			return strings.TrimSpace(html.UnescapeString(m[1]))
		}
	}
	return ""
}

// parseHTMLReceipt extracts the article line items and the currency token from a
// printed receipt's HTML.
func parseHTMLReceipt(doc string) (items []htmlItem, currency string) {
	currency = receiptCurrency(doc)
	for _, sm := range articleSpanRe.FindAllStringSubmatch(doc, -1) {
		attrsRaw, inner := sm[1], sm[2]
		text := strings.TrimSpace(html.UnescapeString(tagStripRe.ReplaceAllString(inner, "")))
		if strings.Contains(text, "*") {
			continue // the "qty * unit price" breakdown line, not the item line
		}

		attrs := map[string]string{}
		for _, a := range dataAttrRe.FindAllStringSubmatch(attrsRaw, -1) {
			attrs[a[1]] = html.UnescapeString(a[2])
		}
		name := strings.TrimSpace(attrs["art-description"])
		if name == "" {
			continue
		}

		it := htmlItem{
			Name:      name,
			Quantity:  parseAmount(attrs["art-quantity"]),
			UnitPrice: parseAmount(attrs["unit-price"]),
		}
		// Line total: the trailing number once the tax code is stripped.
		tail := strings.TrimSpace(taxCodeTailRe.ReplaceAllString(text, ""))
		if m := trailingNumRe.FindStringSubmatch(tail); m != nil {
			it.TotalPrice = parseAmount(m[1])
		}
		if it.TotalPrice == 0 {
			it.TotalPrice = it.Quantity * it.UnitPrice
		}
		items = append(items, it)
	}
	return items, currency
}
