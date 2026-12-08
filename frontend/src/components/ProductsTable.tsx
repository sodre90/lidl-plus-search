import type { Product } from "../api";
import { useI18n } from "../i18n";
import { formatChange, formatDate, highlightParts, money } from "../utils";

export function Highlighted({ text, query }: { text: string; query: string }) {
  return (
    <>
      {highlightParts(text, query).map((p, j) => (p.match ? <mark key={j}>{p.text}</mark> : <span key={j}>{p.text}</span>))}
    </>
  );
}

/** Price change from the first to the latest purchase in range. */
export function Trend({ product }: { product: Product }) {
  const change = product.purchases > 1 ? formatChange(product.lastPrice, product.firstPrice) : null;
  if (!change || change === "±0%") return <span className="muted">–</span>;
  const rising = product.lastPrice > product.firstPrice;
  return <span className={rising ? "trend-up" : "trend-down"}>{`${rising ? "▲" : "▼"} ${change}`}</span>;
}

interface Props {
  products: Product[];
  query: string;
  onOpen: (name: string) => void;
}

export function ProductsTable({ products, query, onOpen }: Props) {
  const { t, lang } = useI18n();
  return (
    <div className="result-area">
      <table>
        <thead>
          <tr>
            <th>{t.columns.product}</th>
            <th className="num">{t.columns.bought}</th>
            <th className="num">{t.columns.lastPrice}</th>
            <th className="num">{t.columns.trend}</th>
            <th className="num">{t.columns.spent}</th>
          </tr>
        </thead>
        <tbody>
          {products.map((p) => (
            <tr key={p.name} className="clickable" onClick={() => onOpen(p.name)} tabIndex={0} onKeyDown={(e) => e.key === "Enter" && onOpen(p.name)}>
              <td>
                <div className="item-name">
                  <Highlighted text={p.name} query={query} />
                </div>
                <div className="sub muted">{formatDate(p.lastDate, lang)}</div>
              </td>
              <td className="num">{p.purchases}×</td>
              <td className="num">{money(p.lastPrice, p.currency, lang)}</td>
              <td className="num">
                <Trend product={p} />
              </td>
              <td className="num strong">{money(p.spent, p.currency, lang)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
