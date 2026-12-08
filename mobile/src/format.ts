// Display formatting helpers (money, dates, months). Implemented without Intl so
// behaviour is consistent across Hermes builds.

import { STRINGS, type Lang } from "./i18n/strings";

const NBSP = "\u00a0";

/** Group an integer part with non-breaking spaces: 1234567 -> "1 234 567". */
function groupThousands(intPart: string): string {
  return intPart.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
}

/**
 * Format a monetary amount with thousands grouping and a trailing currency.
 * Whole numbers show no decimals (typical for HUF "Ft"); otherwise 2 decimals.
 * All separators are U+00A0 so an amount never wraps across a line.
 */
export function formatMoney(amount: number, currency = ""): string {
  const neg = amount < 0;
  const abs = Math.abs(amount);
  const isWhole = Math.abs(abs - Math.round(abs)) < 0.005;
  let body: string;
  if (isWhole) {
    body = groupThousands(String(Math.round(abs)));
  } else {
    const fixed = abs.toFixed(2);
    const [int, dec] = fixed.split(".");
    body = `${groupThousands(int)},${dec}`;
  }
  const sign = neg ? "-" : "";
  return currency ? `${sign}${body}${NBSP}${currency}` : `${sign}${body}`;
}

const MONTHS_SHORT: Record<Lang, string[]> = {
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  hu: ["jan.", "febr.", "márc.", "ápr.", "máj.", "jún.", "júl.", "aug.", "szept.", "okt.", "nov.", "dec."],
};

const MONTHS_LONG: Record<Lang, string[]> = {
  en: [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ],
  hu: [
    "január", "február", "március", "április", "május", "június",
    "július", "augusztus", "szeptember", "október", "november", "december",
  ],
};

// Chart axis labels: as short as possible while still unambiguous.
const MONTHS_AXIS: Record<Lang, string[]> = {
  en: MONTHS_SHORT.en,
  hu: ["jan", "feb", "márc", "ápr", "máj", "jún", "júl", "aug", "szep", "okt", "nov", "dec"],
};

const WEEKDAYS_SHORT: Record<Lang, string[]> = {
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  hu: ["V", "H", "K", "Sze", "Cs", "P", "Szo"],
};

const isoDateRe = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/;
const monthKeyRe = /^(\d{4})-(\d{2})$/;

/** "2026-05-01T14:23:00" -> "1 May 2026" / "2026. máj. 1.". Falls back to the raw string. */
export function formatDate(iso: string, lang: Lang): string {
  const m = isoDateRe.exec(iso ?? "");
  if (!m) return iso ?? "";
  const [, y, mo, d] = m;
  const month = MONTHS_SHORT[lang][parseInt(mo, 10) - 1] ?? mo;
  const day = parseInt(d, 10);
  return lang === "hu" ? `${y}. ${month} ${day}.` : `${day} ${month} ${y}`;
}

/** "2026-05-17T09:57:58" -> "Sun 17 May · 09:57" / "máj. 17., V · 09:57". */
export function formatDayTime(iso: string, lang: Lang): string {
  const m = isoDateRe.exec(iso ?? "");
  if (!m) return iso ?? "";
  const [, y, mo, d, hh, mm] = m;
  const weekday = WEEKDAYS_SHORT[lang][new Date(+y, +mo - 1, +d).getDay()];
  const month = MONTHS_SHORT[lang][+mo - 1] ?? mo;
  const date = lang === "hu" ? `${month} ${+d}., ${weekday}` : `${weekday} ${+d} ${month}`;
  return hh ? `${date} · ${hh}:${mm}` : date;
}

/** "2026-05" -> "May 2026" / "2026. május". */
export function formatMonth(month: string, lang: Lang): string {
  const m = monthKeyRe.exec(month ?? "");
  if (!m) return month ?? "";
  const [, y, mo] = m;
  const name = MONTHS_LONG[lang][parseInt(mo, 10) - 1] ?? mo;
  return lang === "hu" ? `${y}. ${name}` : `${name} ${y}`;
}

/** Short month label for chart axes: "2026-05" -> "May" / "máj". */
export function shortMonth(month: string, lang: Lang): string {
  const m = /^\d{4}-(\d{2})$/.exec(month ?? "");
  if (!m) return month ?? "";
  return MONTHS_AXIS[lang][parseInt(m[1], 10) - 1] ?? month;
}

/** The current month as a "YYYY-MM" key, in local time (matching stored dates). */
export function currentMonthKey(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

/** Relative-ish "last synced" label from an ISO timestamp. */
export function formatSyncTime(iso: string | null, lang: Lang): string {
  const s = STRINGS[lang].sync;
  if (!iso) return s.never;
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return s.never;
  const diffMin = Math.floor((Date.now() - t) / 60000);
  if (diffMin < 1) return s.justNow;
  if (diffMin < 60) return s.minutesAgo(diffMin);
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return s.hoursAgo(diffH);
  const diffD = Math.floor(diffH / 24);
  if (diffD < 7) return s.daysAgo(diffD);
  return s.onDate(formatDate(localYmd(new Date(t)), lang));
}

/** "+12%" / "−8%" for a relative change, or null when there is no baseline. */
export function formatChange(current: number, previous: number): string | null {
  if (previous <= 0) return null;
  const pct = Math.round(((current - previous) / previous) * 100);
  return pct > 0 ? `+${pct}%` : pct < 0 ? `−${-pct}%` : "±0%";
}

/** A Date as "YYYY-MM-DD" in local time (never via toISOString, which is UTC). */
export function localYmd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Advance a "YYYY-MM" key by one month. */
function nextMonth(month: string): string {
  const y = parseInt(month.slice(0, 4), 10);
  const m = parseInt(month.slice(5, 7), 10);
  const [ny, nm] = m === 12 ? [y + 1, 1] : [y, m + 1];
  return `${ny}-${String(nm).padStart(2, "0")}`;
}

/**
 * Insert zero-valued entries for months with no receipts, so a chart of the
 * result is evenly spaced in time rather than skipping gaps.
 */
export function fillMonthGaps<T extends { month: string }>(
  rows: T[],
  blank: (month: string) => T,
): T[] {
  if (rows.length === 0) return rows;
  const sorted = [...rows].sort((a, b) => a.month.localeCompare(b.month));
  const out: T[] = [sorted[0]];
  for (const row of sorted.slice(1)) {
    let cursor = nextMonth(out[out.length - 1].month);
    // Guard against a malformed key producing an endless walk.
    for (let i = 0; cursor < row.month && i < 600; i++) {
      out.push(blank(cursor));
      cursor = nextMonth(cursor);
    }
    out.push(row);
  }
  return out;
}
