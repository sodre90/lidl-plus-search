import { useEffect, useState } from "react";
import { fetchStats, search, searchProducts, type SearchParams } from "./api";
import { useDebounced, useFetch } from "./hooks";
import { useI18n } from "./i18n";
import { readUrlState, writeUrlState, type SearchView } from "./urlState";
import { Header } from "./components/Header";
import { SearchBar } from "./components/SearchBar";
import { RangeChips } from "./components/RangeChips";
import { Filters, activeFilterCount, emptyFilters, type FilterState } from "./components/Filters";
import { SearchSummary } from "./components/SearchSummary";
import { ViewToggle } from "./components/ViewToggle";
import { MonthlySpendChart } from "./components/MonthlySpendChart";
import { ProductsTable } from "./components/ProductsTable";
import { ResultsTable } from "./components/ResultsTable";
import { Overview } from "./components/Overview";
import { ReceiptDrawer } from "./components/ReceiptDrawer";
import { ProductDrawer } from "./components/ProductDrawer";

const initial = readUrlState();

function toParams(q: string, f: FilterState): SearchParams {
  return {
    q: q.trim(),
    from: f.from || undefined,
    to: f.to || undefined,
    min: f.min ? Number(f.min) : undefined,
    max: f.max ? Number(f.max) : undefined,
  };
}

export function App() {
  const { t } = useI18n();
  const [query, setQuery] = useState(initial.q);
  const [filters, setFilters] = useState<FilterState>({
    from: initial.from,
    to: initial.to,
    min: initial.min,
    max: initial.max,
  });
  const [view, setView] = useState<SearchView>(initial.view);
  const [month, setMonth] = useState(initial.month);
  const [showFilters, setShowFilters] = useState(activeFilterCount(filters) > 0);
  const [openReceipt, setOpenReceipt] = useState<string | null>(null);
  const [openProduct, setOpenProduct] = useState<string | null>(null);
  // Bumped after a sync so every data-loading effect re-runs.
  const [reloadKey, setReloadKey] = useState(0);

  const debouncedQuery = useDebounced(query, 250);
  const debouncedFilters = useDebounced(filters, 350);
  const params = toParams(debouncedQuery, debouncedFilters);
  const isSearching = params.q !== "" || activeFilterCount(debouncedFilters) > 0;

  useEffect(() => {
    writeUrlState({ q: debouncedQuery.trim(), view, month, ...debouncedFilters });
  }, [debouncedQuery, view, month, debouncedFilters]);

  // Escape closes the top-most drawer only.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (openReceipt) setOpenReceipt(null);
      else if (openProduct) setOpenProduct(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openReceipt, openProduct]);

  const stats = useFetch((s) => fetchStats(s), [reloadKey]);
  const key = JSON.stringify(params);
  const products = useFetch((s) => (isSearching && view === "products" ? searchProducts(params, s) : null), [key, view, reloadKey]);
  const purchases = useFetch((s) => (isSearching && view === "purchases" ? search(params, s) : null), [key, view, reloadKey]);
  const result = view === "products" ? products : purchases;
  const summary = result.data?.summary;
  const months = result.data?.months ?? [];

  const pickMonth = (m: string) => setMonth((current) => (current === m ? "" : m));

  return (
    <>
      <Header stats={stats.data} onSynced={() => setReloadKey((k) => k + 1)} />

      <main className="container">
        <SearchBar
          value={query}
          onChange={setQuery}
          filtersOpen={showFilters}
          activeFilters={activeFilterCount(filters)}
          onToggleFilters={() => setShowFilters((v) => !v)}
        />
        <RangeChips
          range={{ from: filters.from || undefined, to: filters.to || undefined }}
          onChange={(r) => setFilters({ ...filters, from: r.from ?? "", to: r.to ?? "" })}
          onCustom={() => setShowFilters(true)}
        />
        {showFilters && <Filters value={filters} onChange={setFilters} onReset={() => setFilters(emptyFilters)} />}

        {result.error && <div className="card error">⚠ {result.error}</div>}

        {isSearching ? (
          <>
            {summary && <SearchSummary summary={summary} loading={result.loading} />}

            {months.length >= 2 && summary && (
              <section className="card chart-card">
                <h2 className="card-title">{t.search.spendPerMonth}</h2>
                <MonthlySpendChart months={months} currency={summary.currency} />
              </section>
            )}

            <section className="card">
              <div className="card-head">
                <ViewToggle value={view} onChange={setView} />
                {result.loading && <span className="muted">{t.search.searching}</span>}
              </div>
              {!result.data && result.loading && <div className="skeleton-rows" aria-hidden="true" />}
              {result.data && summary?.purchases === 0 && <div className="empty">{t.search.noMatches}</div>}
              {view === "products" && products.data && products.data.products.length > 0 && (
                <ProductsTable products={products.data.products} query={debouncedQuery} onOpen={setOpenProduct} />
              )}
              {view === "purchases" && purchases.data && purchases.data.results.length > 0 && (
                <ResultsTable items={purchases.data.results} query={debouncedQuery} onOpen={setOpenReceipt} />
              )}
              {result.data?.truncated && (
                <p className="hint">
                  {t.search.showingFirst(view === "products" ? products.data!.products.length : purchases.data!.results.length)}
                </p>
              )}
            </section>
          </>
        ) : (
          <Overview
            reloadKey={reloadKey}
            month={month}
            onMonth={pickMonth}
            onOpenReceipt={setOpenReceipt}
            onOpenProduct={setOpenProduct}
          />
        )}

        <p className="disclaimer">{t.footer}</p>
      </main>

      {openProduct && (
        <ProductDrawer name={openProduct} onClose={() => setOpenProduct(null)} onOpenReceipt={setOpenReceipt} />
      )}
      {openReceipt && <ReceiptDrawer id={openReceipt} onClose={() => setOpenReceipt(null)} />}
    </>
  );
}
