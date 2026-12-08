import type { SearchSummary as Summary } from "../api";
import { useI18n } from "../i18n";
import { count, money } from "../utils";

/** Totals over every match of the search, not just the rows shown. */
export function SearchSummary({ summary, loading }: { summary: Summary; loading: boolean }) {
  const { t, lang } = useI18n();
  return (
    <section className="summary" aria-busy={loading}>
      <div className="stat-card">
        <div className="value">{count(summary.purchases, lang)}</div>
        <div className="label">{t.search.purchasesLabel}</div>
      </div>
      <div className="stat-card">
        <div className="value">{count(summary.products, lang)}</div>
        <div className="label">{t.search.productsLabel}</div>
      </div>
      <div className="stat-card">
        <div className="value">{money(summary.total, summary.currency, lang)}</div>
        <div className="label">{t.search.totalSpent}</div>
      </div>
    </section>
  );
}
