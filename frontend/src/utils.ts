// Small formatting + text helpers shared across components.

/** Fold a string for accent- and case-insensitive comparison (mirrors the
 * Go-side normalize used for search). */
const COMBINING_MARKS = /[̀-ͯ]/g;

export function fold(s: string): string {
  return s.normalize("NFD").replace(COMBINING_MARKS, "").toLowerCase();
}

export type Lang = "en" | "hu";

const LOCALE: Record<Lang, string> = { en: "en-GB", hu: "hu-HU" };

/** Format an amount in the UI language. Whole numbers (typical for HUF/Ft)
 * drop the decimals; thousands are always grouped, also the 4-digit amounts
 * Hungarian formatting leaves ungrouped by default, to match the receipts. */
export function money(value: number, currency: string, lang: Lang): string {
  const whole = Number.isInteger(value);
  const num = value.toLocaleString(LOCALE[lang], {
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
    useGrouping: "always",
  });
  return currency ? `${num}\u00a0${currency}` : num;
}

/** A whole number grouped in the UI language. */
export function count(n: number, lang: Lang): string {
  return n.toLocaleString(LOCALE[lang], { useGrouping: "always" });
}

/** A local date from "YYYY-MM-DD[THH:MM...]" without any timezone shift. */
function localDate(iso: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(iso);
  return m ? new Date(+m[1], +m[2] - 1, +m[3], +(m[4] ?? 0), +(m[5] ?? 0)) : null;
}

/** "2026-05-17T09:57:58" -> "17 May 2026" / "2026. máj. 17." */
export function formatDate(iso: string, lang: Lang): string {
  const d = localDate(iso);
  return d ? d.toLocaleDateString(LOCALE[lang], { year: "numeric", month: "short", day: "numeric" }) : iso;
}

/** "2026-05-17T09:57:58" -> "Sun, 17 May 2026, 09:57" in the UI language. */
export function formatDayTime(iso: string, lang: Lang): string {
  const d = localDate(iso);
  if (!d) return iso;
  return d.toLocaleString(LOCALE[lang], {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** "2026-05" -> "May 2026" / "2026. május". */
export function formatMonth(month: string, lang: Lang, length: "long" | "short" = "long"): string {
  const d = localDate(`${month}-01`);
  return d ? d.toLocaleDateString(LOCALE[lang], { year: "numeric", month: length }) : month;
}

/** "+12%" / "−8%" for a relative change, or null when there is no baseline. */
export function formatChange(current: number, previous: number): string | null {
  if (previous <= 0) return null;
  const pct = Math.round(((current - previous) / previous) * 100);
  return pct > 0 ? `+${pct}%` : pct < 0 ? `−${-pct}%` : "±0%";
}

export function num(value: number): string {
  if (!value) return "";
  return Number.isInteger(value) ? String(value) : value.toPrecision(3).replace(/\.?0+$/, "");
}

export interface BarDatum {
  label: string; // "YYYY-MM"
  value: number;
}

/** Turn sparse monthly totals into a continuous, gap-filled series (months
 * with no spending become zero-value bars) so the time axis stays even. */
export function fillMonths(rows: { month: string; total: number }[]): BarDatum[] {
  if (rows.length === 0) return [];
  const map = new Map(rows.map((r) => [r.month, r.total]));
  const [fy, fm] = rows[0].month.split("-").map(Number);
  const [ly, lm] = rows[rows.length - 1].month.split("-").map(Number);

  const out: BarDatum[] = [];
  let y = fy;
  let m = fm;
  while (out.length < 1200) {
    const label = `${y}-${String(m).padStart(2, "0")}`;
    out.push({ label, value: map.get(label) ?? 0 });
    if (y === ly && m === lm) break;
    if (++m > 12) {
      m = 1;
      y++;
    }
  }
  return out;
}

export interface HighlightPart {
  text: string;
  match: boolean;
}

/** Split `name` into highlighted/plain parts for an accent-insensitive query. */
export function highlightParts(name: string, query: string): HighlightPart[] {
  const q = fold(query.trim());
  if (!q) return [{ text: name, match: false }];

  // Build a folded string plus a map from folded index -> original index so we
  // can map a match back onto the original (accented) characters.
  let folded = "";
  const map: number[] = [];
  for (let i = 0; i < name.length; i++) {
    const f = fold(name[i]);
    for (const ch of f) {
      folded += ch;
      map.push(i);
    }
  }
  map.push(name.length);

  const idx = folded.indexOf(q);
  if (idx < 0) return [{ text: name, match: false }];

  const start = map[idx];
  const end = map[idx + q.length];
  const parts: HighlightPart[] = [];
  if (start > 0) parts.push({ text: name.slice(0, start), match: false });
  parts.push({ text: name.slice(start, end), match: true });
  if (end < name.length) parts.push({ text: name.slice(end), match: false });
  return parts;
}
