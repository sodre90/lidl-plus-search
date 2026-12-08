// Calendar ranges built from local dates: search quick ranges and the
// dashboard's month-to-date comparison.

import { currentMonthKey, localYmd } from "./format";

export type RangePreset = "all" | "days30" | "months3" | "thisYear" | "lastYear";

export const RANGE_PRESETS: RangePreset[] = ["all", "days30", "months3", "thisYear", "lastYear"];

export interface DateRange {
  from?: string;
  to?: string;
}

/** The "YYYY-MM-DD" bounds of a quick range, relative to `now`. */
export function rangeFor(preset: RangePreset, now = new Date()): DateRange {
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();
  switch (preset) {
    case "all":
      return {};
    case "days30":
      return { from: localYmd(new Date(y, m, d - 29)) };
    case "months3":
      return { from: localYmd(new Date(y, m - 3, d)) };
    case "thisYear":
      return { from: `${y}-01-01` };
    case "lastYear":
      return { from: `${y - 1}-01-01`, to: `${y - 1}-12-31` };
  }
}

/** The quick range a date range corresponds to, or "custom". */
export function presetOf(range: DateRange, now = new Date()): RangePreset | "custom" {
  const match = RANGE_PRESETS.find((p) => {
    const r = rangeFor(p, now);
    return (r.from ?? "") === (range.from ?? "") && (r.to ?? "") === (range.to ?? "");
  });
  return match ?? "custom";
}

/** From the 1st of this month up to today. */
export function monthToDate(now = new Date()): Required<DateRange> {
  return { from: `${currentMonthKey(now)}-01`, to: localYmd(now) };
}

/**
 * The same stretch of last month (1st up to today's day number, capped at the
 * month's length), so a partial month is compared with a partial month.
 */
export function sameDaysLastMonth(now = new Date()): Required<DateRange> {
  const first = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastDay = new Date(now.getFullYear(), now.getMonth(), 0).getDate();
  const end = new Date(first.getFullYear(), first.getMonth(), Math.min(now.getDate(), lastDay));
  return { from: localYmd(first), to: localYmd(end) };
}

/**
 * Average spend over the last `n` complete months, counting months without
 * spending. A month only counts once a later receipt shows it was fully synced,
 * so the window ends before the latest month with data (and no later than last
 * month): a partly synced month never drags the average down.
 */
export function monthlyAverage(
  months: { month: string; total: number }[],
  now = new Date(),
  n = 12,
): { average: number; months: number } | null {
  const keys = months.map((m) => m.month).sort();
  const first = keys[0];
  if (!first) return null;
  const [latestYear, latestMonth] = keys[keys.length - 1].split("-").map(Number);
  const beforeLatest = currentMonthKey(new Date(latestYear, latestMonth - 2, 1));
  const lastMonth = currentMonthKey(new Date(now.getFullYear(), now.getMonth() - 1, 1));
  const end = [beforeLatest, lastMonth].sort()[0];
  const [endYear, endMonth] = end.split("-").map(Number);
  const window = Array.from({ length: n }, (_, i) => currentMonthKey(new Date(endYear, endMonth - n + i, 1))).filter(
    (key) => key >= first,
  );
  if (window.length === 0) return null;
  const totals = new Map(months.map((m) => [m.month, m.total]));
  const sum = window.reduce((s, key) => s + (totals.get(key) ?? 0), 0);
  return { average: sum / window.length, months: window.length };
}
