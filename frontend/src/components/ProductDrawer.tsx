import { useMemo } from "react";
import { fetchProductHistory } from "../api";
import { useFetch } from "../hooks";
import { useI18n } from "../i18n";
import { formatDate, money } from "../utils";
import { Drawer } from "./Drawer";
import { PriceChart } from "./PriceChart";

/** One product's price history and every purchase (click one for its receipt). */
export function ProductDrawer({
  name,
  onClose,
  onOpenReceipt,
}: {
  name: string;
  onClose: () => void;
  onOpenReceipt: (id: string) => void;
}) {
  const { t, lang } = useI18n();
  const { data, error } = useFetch((signal) => fetchProductHistory(name, signal), [name]);
  const purchases = data?.purchases ?? [];
  const currency = purchases[0]?.currency ?? "";

  const stats = useMemo(() => {
    const prices = purchases.map((p) => p.unitPrice).filter((p) => p > 0);
    if (prices.length === 0) return null;
    const mean = prices.reduce((s, p) => s + p, 0) / prices.length;
    return {
      min: Math.min(...prices),
      max: Math.max(...prices),
      avg: prices.every(Number.isInteger) ? Math.round(mean) : mean,
      latest: purchases[purchases.length - 1].unitPrice,
    };
  }, [purchases]);

  const newestFirst = useMemo(() => [...purchases].reverse(), [purchases]);

  return (
    <Drawer
      label={name}
      title={name}
      subtitle={
        data
          ? `${t.product.purchases(purchases.length)}${stats ? ` · ${t.product.latest(money(stats.latest, currency, lang))}` : ""}`
          : ""
      }
      onClose={onClose}
    >
      {error && <div className="error">⚠ {error}</div>}
      {!data && !error && <div className="empty">{t.loading}</div>}
      {data && (
        <>
          {new Set(purchases.map((p) => p.date.slice(0, 10))).size >= 2 && (
            <div className="drawer-chart">
              <PriceChart items={purchases} />
            </div>
          )}
          {stats && (
            <div className="mini-stats">
              <div>
                <span className="muted">{t.product.min}</span>
                <strong>{money(stats.min, currency, lang)}</strong>
              </div>
              <div>
                <span className="muted">{t.product.avg}</span>
                <strong>{money(stats.avg, currency, lang)}</strong>
              </div>
              <div>
                <span className="muted">{t.product.max}</span>
                <strong>{money(stats.max, currency, lang)}</strong>
              </div>
            </div>
          )}
          <table>
            <thead>
              <tr>
                <th>{t.columns.date}</th>
                <th>{t.columns.store}</th>
                <th className="num">{t.columns.unit}</th>
                <th className="num">{t.columns.total}</th>
              </tr>
            </thead>
            <tbody>
              {newestFirst.map((p, i) => (
                <tr key={`${p.receiptId}-${i}`} className="clickable" onClick={() => onOpenReceipt(p.receiptId)}>
                  <td className="nowrap">{formatDate(p.date, lang)}</td>
                  <td className="muted">{p.store}</td>
                  <td className="num">{money(p.unitPrice, p.currency, lang)}</td>
                  <td className="num">{money(p.totalPrice, p.currency, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </Drawer>
  );
}
