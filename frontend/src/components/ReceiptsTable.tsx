import { Fragment, useMemo } from "react";
import type { ReceiptRow } from "../api";
import { useI18n } from "../i18n";
import { formatDayTime, formatMonth, money } from "../utils";

interface MonthGroup {
  month: string;
  total: number;
  currency: string;
  receipts: ReceiptRow[];
}

function byMonth(rows: ReceiptRow[]): MonthGroup[] {
  const groups: MonthGroup[] = [];
  for (const r of rows) {
    const month = r.date.slice(0, 7);
    const last = groups[groups.length - 1];
    if (last?.month === month) {
      last.receipts.push(r);
      last.total += r.totalAmount;
    } else {
      groups.push({ month, total: r.totalAmount, currency: r.currency, receipts: [r] });
    }
  }
  return groups;
}

/** Receipts under a header row per month with that month's total. */
export function ReceiptsTable({ receipts, onOpen }: { receipts: ReceiptRow[]; onOpen: (id: string) => void }) {
  const { t, lang } = useI18n();
  const groups = useMemo(() => byMonth(receipts), [receipts]);

  return (
    <div className="result-area">
      <table>
        <thead>
          <tr>
            <th>{t.columns.date}</th>
            <th>{t.columns.store}</th>
            <th className="num">{t.columns.items}</th>
            <th className="num">{t.columns.total}</th>
          </tr>
        </thead>
        <tbody>
          {groups.map((g) => (
            <Fragment key={g.month}>
              <tr className="month-row">
                <td colSpan={3}>
                  {formatMonth(g.month, lang)} <span className="month-count">· {t.overview.receiptCount(g.receipts.length)}</span>
                </td>
                <td className="num">{money(g.total, g.currency, lang)}</td>
              </tr>
              {g.receipts.map((r) => (
                <tr
                  key={r.id}
                  className="clickable"
                  onClick={() => onOpen(r.id)}
                  tabIndex={0}
                  onKeyDown={(e) => e.key === "Enter" && onOpen(r.id)}
                >
                  <td className="muted nowrap">{formatDayTime(r.date, lang)}</td>
                  <td>{r.store}</td>
                  <td className="num">{r.itemCount}</td>
                  <td className="num">{money(r.totalAmount, r.currency, lang)}</td>
                </tr>
              ))}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}
