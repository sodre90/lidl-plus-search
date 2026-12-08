import { useMemo } from "react";
import type { MonthTotal } from "../api";
import { fillMonths } from "../utils";
import { BarChart } from "./BarChart";

/** Spend per month across every match of the current search. */
export function MonthlySpendChart({ months, currency }: { months: MonthTotal[]; currency: string }) {
  const data = useMemo(() => fillMonths(months), [months]);
  return <BarChart data={data} currency={currency} />;
}
