// Data hooks backed by the local SQLite store. All re-run when the DB changes.

import { useEffect, useState } from "react";
import { useAsync, type AsyncState } from "./useAsync";
import {
  count,
  monthlyTotals,
  priceHistory,
  receiptInfo,
  receiptItems,
  receipts,
  searchProducts,
  spendBetween,
  type ReceiptOpts,
} from "../db/queries";
import { dataVersion, subscribeData } from "../store-events";
import type { DateRange } from "../dates";
import type { Item, MonthTotal, PricePoint, Product, ReceiptInfo, ReceiptRow, Spend, Stats } from "../lidl/types";

/** A counter that increments whenever stored data changes. */
export function useDataVersion(): number {
  const [v, setV] = useState(dataVersion());
  useEffect(() => subscribeData(() => setV(dataVersion())), []);
  return v;
}

export function useStats(): AsyncState<Stats> {
  return useAsync(() => count(), []);
}

export function useReceipts(opts: ReceiptOpts = {}): AsyncState<ReceiptRow[]> {
  return useAsync(() => receipts(opts), [opts.month, opts.limit]);
}

export function useReceiptItems(id: string): AsyncState<Item[]> {
  return useAsync(() => receiptItems(id), [id]);
}

export function useReceiptInfo(id: string): AsyncState<ReceiptInfo | null> {
  return useAsync(() => receiptInfo(id), [id]);
}

export function useMonthly(): AsyncState<{ months: MonthTotal[]; currency: string }> {
  return useAsync(() => monthlyTotals(), []);
}

export function usePriceHistory(name: string): AsyncState<PricePoint[]> {
  return useAsync(() => priceHistory(name), [name]);
}

/** The most often bought products since a date. */
export function useTopProducts(from: string, limit: number): AsyncState<Product[]> {
  return useAsync(() => searchProducts("", { from, limit }), [from, limit]);
}

export function useSpend(range: Required<DateRange>): AsyncState<Spend> {
  return useAsync(() => spendBetween(range.from, range.to), [range.from, range.to]);
}
