import type { Item } from "../api";
import { useI18n } from "../i18n";
import { formatDate, money, num } from "../utils";
import { Highlighted } from "./ProductsTable";

interface Props {
  items: Item[];
  query: string;
  onOpen: (id: string) => void;
}

/** Individual purchases (one row per line item); a click opens its receipt. */
export function ResultsTable({ items, query, onOpen }: Props) {
  const { t, lang } = useI18n();
  return (
    <div className="result-area">
      <table>
        <thead>
          <tr>
            <th>{t.columns.date}</th>
            <th>{t.columns.item}</th>
            <th>{t.columns.store}</th>
            <th className="num">{t.columns.qty}</th>
            <th className="num">{t.columns.unit}</th>
            <th className="num">{t.columns.total}</th>
          </tr>
        </thead>
        <tbody>
          {items.map((it, i) => (
            <tr
              key={`${it.receiptId}-${i}`}
              className="clickable"
              onClick={() => onOpen(it.receiptId)}
              tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && onOpen(it.receiptId)}
            >
              <td className="muted nowrap">{formatDate(it.date, lang)}</td>
              <td className="item-name">
                <Highlighted text={it.name} query={query} />
              </td>
              <td className="muted">{it.store}</td>
              <td className="num">{num(it.quantity)}</td>
              <td className="num">{money(it.unitPrice, it.currency, lang)}</td>
              <td className="num">{money(it.totalPrice, it.currency, lang)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
