// Ranges are built from local calendar dates; the clock is fixed per test.

import { monthToDate, monthlyAverage, presetOf, rangeFor, sameDaysLastMonth } from "../src/dates";
import { localYmd } from "../src/format";

describe("localYmd", () => {
  it("uses the local calendar day, not UTC", () => {
    expect(localYmd(new Date(2026, 11, 7, 0, 30))).toBe("2026-12-07");
  });
});

describe("rangeFor / presetOf", () => {
  const now = new Date(2026, 11, 7, 0, 30);

  it("builds inclusive quick ranges", () => {
    expect(rangeFor("days30", now)).toEqual({ from: "2026-11-08" });
    expect(rangeFor("months3", now)).toEqual({ from: "2026-09-07" });
    expect(rangeFor("thisYear", now)).toEqual({ from: "2026-01-01" });
    expect(rangeFor("lastYear", now)).toEqual({ from: "2025-01-01", to: "2025-12-31" });
    expect(rangeFor("all", now)).toEqual({});
  });

  it("recognises a preset and calls anything else custom", () => {
    expect(presetOf({ from: "2025-01-01", to: "2025-12-31" }, now)).toBe("lastYear");
    expect(presetOf({}, now)).toBe("all");
    expect(presetOf({ from: "2026-02-03" }, now)).toBe("custom");
  });
});

describe("month-to-date comparison", () => {
  it("compares the same days of last month", () => {
    const now = new Date(2026, 11, 7, 12);
    expect(monthToDate(now)).toEqual({ from: "2026-12-01", to: "2026-12-07" });
    expect(sameDaysLastMonth(now)).toEqual({ from: "2026-11-01", to: "2026-11-07" });
  });

  it("caps at the end of a shorter month and crosses the year", () => {
    expect(sameDaysLastMonth(new Date(2026, 2, 31))).toEqual({ from: "2026-02-01", to: "2026-02-28" });
    expect(sameDaysLastMonth(new Date(2026, 0, 15))).toEqual({ from: "2025-12-01", to: "2025-12-15" });
  });
});

describe("monthlyAverage", () => {
  const now = new Date(2026, 11, 7);

  it("averages complete months only, counting months without spending", () => {
    const months = [
      { month: "2026-09", total: 300 },
      { month: "2026-11", total: 600 },
      { month: "2026-12", total: 9999 },
    ];
    expect(monthlyAverage(months, now)).toEqual({ average: 300, months: 3 });
  });

  it("leaves out the latest month with data, which may be partly synced", () => {
    const months = [
      { month: "2026-04", total: 100 },
      { month: "2026-05", total: 300 },
    ];
    expect(monthlyAverage(months, now)).toEqual({ average: 100, months: 1 });
  });

  it("returns null without a complete month", () => {
    expect(monthlyAverage([{ month: "2026-12", total: 5 }], now)).toBeNull();
    expect(monthlyAverage([], now)).toBeNull();
  });
});
