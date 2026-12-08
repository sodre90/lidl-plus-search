import { useMemo, useState } from "react";
import { fetchMonthly, fetchReceipts, fetchSpend, searchProducts } from "../api";
import { monthToDate, monthlyAverage, rangeFor, sameDaysLastMonth } from "../dates";
import { useFetch } from "../hooks";
import { useI18n } from "../i18n";
import { fillMonths, formatChange, formatMonth, money } from "../utils";
import { BarChart } from "./BarChart";
import { ProductsTable } from "./ProductsTable";
import { ReceiptsTable } from "./ReceiptsTable";

const RECENT_LIMIT = 50;
const TOP_PRODUCTS = 5;

/** The landing page: this month against the same days of last month, the
 * monthly average, spending by month (click a month to list its receipts),
 * the most bought products and the receipts themselves. */
export function Overview({
  reloadKey,
  month,
  onMonth,
  onOpenReceipt,
  onOpenProduct,
}: {
  reloadKey: number;
  month: string;
  onMonth: (month: string) => void;
  onOpenReceipt: (id: string) => void;
  onOpenProduct: (name: string) => void;
}) {
  const { t, lang } = useI18n();
  const [showAll, setShowAll] = useState(false);

  const thisMonth = monthToDate();
  const lastMonth = sameDaysLastMonth();
  const monthly = useFetch((s) => fetchMonthly(s), [reloadKey]);
  const mtd = useFetch((s) => fetchSpend(thisMonth.from, thisMonth.to, s), [reloadKey, thisMonth.to]);
  const before = useFetch((s) => fetchSpend(lastMonth.from, lastMonth.to, s), [reloadKey, lastMonth.to]);
  const top = useFetch(
    (s) => searchProducts({ q: "", from: rangeFor("months3").from, limit: TOP_PRODUCTS }, s),
    [reloadKey],
  );
  const receipts = useFetch(
    (s) => fetchReceipts({ limit: month || showAll ? 0 : RECENT_LIMIT, month }, s),
    [reloadKey, month, showAll],
  );

  const currency = monthly.data?.currency ?? "";
  const bars = useMemo(() => fillMonths(monthly.data?.months ?? []), [monthly.data]);
  const average = useMemo(() => monthlyAverage(monthly.data?.months ?? []), [monthly.data]);
  const spentNow = mtd.data?.total ?? 0;
  const spentBefore = before.data?.total ?? 0;
  const change = formatChange(spentNow, spentBefore);
  const rows = receipts.data?.receipts;

  return (
    <>
      <section className="summary">
        <div className="stat-card">
          <div className="label">{t.overview.thisMonth}</div>
          <div className="value">
            {money(spentNow, currency, lang)}
            {change && <span className={`delta ${spentNow > spentBefore ? "trend-up" : "trend-down"}`}>{change}</span>}
          </div>
          <div className="label">{t.overview.sameDaysLastMonth(money(spentBefore, currency, lang))}</div>
        </div>
        <div className="stat-card">
          <div className="label">{t.overview.monthlyAverage}</div>
          <div className="value">{average ? money(Math.round(average.average), currency, lang) : "–"}</div>
          <div className="label">{average ? t.overview.lastMonths(average.months) : ""}</div>
        </div>
      </section>

      {bars.length >= 2 && (
        <section className="card chart-card">
          <h2 className="card-title">{t.overview.spendingByMonth}</h2>
          <BarChart data={bars} currency={currency} selected={month} onSelect={onMonth} />
          <p className="hint">{t.overview.barHint}</p>
        </section>
      )}

      {(top.data?.products.length ?? 0) > 0 && (
        <section className="card">
          <h2 className="card-title">{t.overview.topProducts}</h2>
          <ProductsTable products={top.data!.products} query="" onOpen={onOpenProduct} />
        </section>
      )}

      <section className="card">
        <h2 className="card-title">
          {month ? (
            <span className="filter-chip">
              {t.overview.showingMonth(formatMonth(month, lang))}
              <button onClick={() => onMonth("")} aria-label={t.overview.showAll} title={t.overview.showAll}>
                ✕
              </button>
            </span>
          ) : (
            t.overview.recentReceipts
          )}
        </h2>
        {receipts.error && <div className="error">⚠ {receipts.error}</div>}
        {!rows && !receipts.error && <div className="skeleton-rows" aria-hidden="true" />}
        {rows && rows.length === 0 && <div className="empty">{t.overview.noReceipts}</div>}
        {rows && rows.length > 0 && <ReceiptsTable receipts={rows} onOpen={onOpenReceipt} />}
        {rows && !month && !showAll && rows.length >= RECENT_LIMIT && (
          <button className="ghost-btn load-more" onClick={() => setShowAll(true)}>
            {t.overview.loadAll}
          </button>
        )}
      </section>
    </>
  );
}
