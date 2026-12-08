// Debounced search over the local store, either grouped by product or as
// individual purchases, with a summary over every match. Idle (no query runs)
// until there is a search term or a filter. Re-runs when the DB changes.

import { useEffect, useState } from "react";
import { search, searchProducts, summarize, type SearchOpts } from "../db/queries";
import type { Item, Product, SearchParams, SearchSummary } from "../lidl/types";
import { useDataVersion } from "./queries";

export type SearchView = "products" | "purchases";

export interface SearchState {
  idle: boolean;
  products: Product[];
  items: Item[];
  summary: SearchSummary | null;
  /** The rows shown are fewer than the matches. */
  truncated: boolean;
  limit: number;
  loading: boolean;
  error: string | null;
}

const LIMITS: Record<SearchView, number> = { products: 200, purchases: 500 };

export function hasCriteria(p: SearchParams): boolean {
  return p.q.trim() !== "" || !!(p.from || p.to || p.min || p.max);
}

export function useSearch(params: SearchParams, view: SearchView, debounceMs = 250): SearchState {
  const [products, setProducts] = useState<Product[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [summary, setSummary] = useState<SearchSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const version = useDataVersion();

  const idle = !hasCriteria(params);
  const limit = LIMITS[view];
  const key = JSON.stringify(params);

  useEffect(() => {
    if (idle) {
      setProducts([]);
      setItems([]);
      setSummary(null);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const opts: SearchOpts = { from: params.from, to: params.to, min: params.min, max: params.max, limit };
    const handle = setTimeout(() => {
      const rows =
        view === "products"
          ? searchProducts(params.q, opts).then((p) => !cancelled && setProducts(p))
          : search(params.q, opts).then((i) => !cancelled && setItems(i));
      Promise.all([rows, summarize(params.q, opts).then((s) => !cancelled && setSummary(s))])
        .then(() => !cancelled && setError(null))
        .catch((e) => !cancelled && setError(e instanceof Error ? e.message : String(e)))
        .finally(() => !cancelled && setLoading(false));
    }, debounceMs);

    return () => {
      cancelled = true;
      clearTimeout(handle);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, view, version, debounceMs, idle]);

  const shown = view === "products" ? products.length : items.length;
  const matches = view === "products" ? summary?.products ?? 0 : summary?.purchases ?? 0;

  return { idle, products, items, summary, truncated: shown < matches, limit, loading, error };
}
