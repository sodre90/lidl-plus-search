import { useState } from "react";
import { fetchReceipt } from "../api";
import { useFetch } from "../hooks";
import { useI18n } from "../i18n";
import { formatDayTime, money, num } from "../utils";
import { Drawer } from "./Drawer";

type Tab = "items" | "original";

/** One receipt: store, time, what was paid, and its items or the receipt as
 * Lidl printed it, ready to print / save as PDF or copy (e.g. for warranty). */
export function ReceiptDrawer({ id, onClose }: { id: string; onClose: () => void }) {
  const { t, lang } = useI18n();
  const [tab, setTab] = useState<Tab>("items");
  const [copied, setCopied] = useState(false);
  const { data, error } = useFetch((signal) => fetchReceipt(id, signal), [id]);

  const itemSum = data ? data.items.reduce((s, it) => s + it.totalPrice, 0) : 0;
  const discount = data ? itemSum - data.total : 0;

  const copy = async () => {
    if (!data?.printedText) return;
    await navigator.clipboard.writeText(data.printedText);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const print = () => {
    setTab("original");
    window.setTimeout(() => window.print(), 0);
  };

  const actions = data?.printedText ? (
    <>
      <button className="ghost-btn small" onClick={copy}>
        {copied ? `✓ ${t.receipt.copied}` : t.receipt.copy}
      </button>
      <button className="ghost-btn small" onClick={print}>
        {t.receipt.print}
      </button>
    </>
  ) : null;

  return (
    <Drawer
      className="receipt-drawer"
      label={t.receipt.title}
      title={data?.store || t.receipt.title}
      subtitle={data ? formatDayTime(data.date, lang) : ""}
      actions={actions}
      onClose={onClose}
    >
      {error && <div className="error">⚠ {error}</div>}
      {!data && !error && <div className="empty">{t.loading}</div>}
      {data && (
        <>
          <div className="paid">
            <span className="muted">{t.receipt.paid}</span>
            <span className="paid-total">{money(data.total, data.currency, lang)}</span>
            {discount >= 1 && <span className="discount">{t.receipt.discounts(money(-discount, data.currency, lang))}</span>}
          </div>

          <div className="segmented" role="tablist">
            <button role="tab" aria-selected={tab === "items"} className={tab === "items" ? "selected" : ""} onClick={() => setTab("items")}>
              {t.receipt.itemsTab} ({data.items.length})
            </button>
            <button role="tab" aria-selected={tab === "original"} className={tab === "original" ? "selected" : ""} onClick={() => setTab("original")}>
              {t.receipt.originalTab}
            </button>
          </div>

          {tab === "items" ? (
            <table>
              <thead>
                <tr>
                  <th>{t.columns.item}</th>
                  <th className="num">{t.columns.qty}</th>
                  <th className="num">{t.columns.unit}</th>
                  <th className="num">{t.columns.total}</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((it, i) => (
                  <tr key={i}>
                    <td className="item-name">{it.name}</td>
                    <td className="num">{num(it.quantity)}</td>
                    <td className="num">{money(it.unitPrice, it.currency, lang)}</td>
                    <td className="num">{money(it.totalPrice, it.currency, lang)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : data.printedText ? (
            <pre className="printed-receipt">{data.printedText}</pre>
          ) : (
            <div className="empty">{t.receipt.noOriginal}</div>
          )}
        </>
      )}
    </Drawer>
  );
}
