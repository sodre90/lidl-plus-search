// Query/mutation helpers over the local SQLite store, ported from
// internal/store/{store,search}.go — keep the SQL identical so the Go tests
// cover it too. SQL columns are aliased to the camelCase field names used by
// the app's types.

import { getDB } from "./index";
import { parseHTMLReceipt, printedText } from "../lidl/htmlReceipt";
import { normalize } from "../lidl/normalize";
import type {
  Item,
  MonthTotal,
  PricePoint,
  Product,
  ReceiptInfo,
  ReceiptRow,
  SearchSummary,
  Spend,
  Stats,
} from "../lidl/types";

/** Shape of the raw receipt JSON we extract fields from. */
interface RawTicket {
  id?: string;
  date?: string;
  totalAmount?: number;
  htmlPrintedReceipt?: string;
  store?: { name?: string };
}

/**
 * Store (or update) a receipt's raw JSON and re-extract its searchable line
 * items from the printed HTML. Idempotent (re-upsert does not duplicate items).
 */
export async function upsertReceipt(id: string, raw: string): Promise<{ id: string; itemCount: number }> {
  const d = JSON.parse(raw) as RawTicket;
  const rid = d.id || id;
  const { items, currency } = parseHTMLReceipt(d.htmlPrintedReceipt ?? "");

  const db = await getDB();
  await db.withTransactionAsync(async () => {
    await db.runAsync("DELETE FROM items WHERE receipt_id = ?", [rid]);
    await db.runAsync(
      `INSERT INTO receipts (id, date, store, total_amount, currency, item_count, raw, synced_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         date=excluded.date, store=excluded.store, total_amount=excluded.total_amount,
         currency=excluded.currency, item_count=excluded.item_count, raw=excluded.raw,
         synced_at=excluded.synced_at`,
      [rid, d.date ?? "", d.store?.name ?? "", d.totalAmount ?? 0, currency, items.length, raw, new Date().toISOString()],
    );
    for (const it of items) {
      await db.runAsync(
        `INSERT INTO items (receipt_id, name, name_norm, quantity, unit_price, total_price, currency)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [rid, it.name, normalize(it.name), it.quantity, it.unitPrice, it.totalPrice, currency],
      );
    }
  });
  return { id: rid, itemCount: items.length };
}

/** Whether a given receipt is already stored. */
export async function hasReceipt(id: string): Promise<boolean> {
  const db = await getDB();
  const row = await db.getFirstAsync<{ x: number }>("SELECT 1 AS x FROM receipts WHERE id = ?", [id]);
  return row != null;
}

const ITEM_COLUMNS = `r.id AS receiptId, r.date AS date, COALESCE(r.store, '') AS store, i.name AS name,
       i.quantity AS quantity, i.unit_price AS unitPrice, i.total_price AS totalPrice,
       COALESCE(NULLIF(i.currency, ''), r.currency, '') AS currency`;

const ITEMS_FROM = `
  FROM items i
  JOIN receipts r ON r.id = i.receipt_id`;

/** Search filters. Empty/zero fields are ignored. */
export interface SearchOpts {
  from?: string;
  to?: string;
  min?: number;
  max?: number;
  limit?: number;
}

type SqlArg = string | number;

/**
 * The WHERE clause shared by every search view, so item, product and summary
 * queries always agree on what matches.
 */
function searchFilter(query: string, opts: SearchOpts): { where: string; args: SqlArg[] } {
  let where = " WHERE 1=1";
  const args: SqlArg[] = [];
  const q = normalize(query);
  if (q) {
    where += " AND i.name_norm LIKE ?";
    args.push(`%${q}%`);
  }
  if (opts.from) {
    where += " AND substr(r.date, 1, 10) >= ?";
    args.push(opts.from);
  }
  if (opts.to) {
    where += " AND substr(r.date, 1, 10) <= ?";
    args.push(opts.to);
  }
  if (opts.min && opts.min > 0) {
    where += " AND i.total_price >= ?";
    args.push(opts.min);
  }
  if (opts.max && opts.max > 0) {
    where += " AND i.total_price <= ?";
    args.push(opts.max);
  }
  return { where, args };
}

function withLimit(sql: string, args: SqlArg[], limit?: number): [string, SqlArg[]] {
  return limit && limit > 0 ? [`${sql} LIMIT ?`, [...args, limit]] : [sql, args];
}

/** Match item names accent-insensitively, applying the given filters. */
export async function search(query: string, opts: SearchOpts = {}): Promise<Item[]> {
  const { where, args } = searchFilter(query, opts);
  const db = await getDB();
  return db.getAllAsync<Item>(
    ...withLimit(`SELECT ${ITEM_COLUMNS}${ITEMS_FROM}${where} ORDER BY r.date DESC, i.id`, args, opts.limit),
  );
}

/** Count and total every item matching a search, ignoring its limit. */
export async function summarize(query: string, opts: SearchOpts = {}): Promise<SearchSummary> {
  const { where, args } = searchFilter(query, opts);
  const db = await getDB();
  const row = await db.getFirstAsync<SearchSummary>(
    `SELECT COUNT(*) AS purchases, COUNT(DISTINCT i.name_norm) AS products,
            COALESCE(SUM(i.total_price), 0) AS total,
            COALESCE(MAX(COALESCE(NULLIF(i.currency, ''), r.currency)), '') AS currency${ITEMS_FROM}${where}`,
    args,
  );
  return row ?? { purchases: 0, products: 0, total: 0, currency: "" };
}

/** Group matching items by product (accent-insensitive name), most bought first. */
export async function searchProducts(query: string, opts: SearchOpts = {}): Promise<Product[]> {
  const { where, args } = searchFilter(query, opts);
  const sql = `
WITH hits AS (
  SELECT i.name, i.name_norm, i.unit_price, i.total_price, r.date,
         COALESCE(NULLIF(i.currency, ''), r.currency, '') AS currency,
         ROW_NUMBER() OVER (PARTITION BY i.name_norm ORDER BY r.date DESC, i.id DESC) AS newest,
         ROW_NUMBER() OVER (PARTITION BY i.name_norm ORDER BY r.date, i.id) AS oldest
  ${ITEMS_FROM} ${where}
)
SELECT MAX(CASE WHEN newest = 1 THEN name END) AS name, COUNT(*) AS purchases,
       COALESCE(SUM(total_price), 0) AS spent,
       COALESCE(MAX(CASE WHEN newest = 1 THEN unit_price END), 0) AS lastPrice,
       COALESCE(MAX(CASE WHEN oldest = 1 THEN unit_price END), 0) AS firstPrice,
       COALESCE(MIN(CASE WHEN unit_price > 0 THEN unit_price END), 0) AS minPrice,
       COALESCE(MAX(unit_price), 0) AS maxPrice, MAX(date) AS lastDate, MAX(currency) AS currency
FROM hits
GROUP BY name_norm
ORDER BY COUNT(*) DESC, MAX(date) DESC`;
  const db = await getDB();
  return db.getAllAsync<Product>(...withLimit(sql, args, opts.limit));
}

/** Receipt-list filters. Empty/zero fields are ignored. */
export interface ReceiptOpts {
  /** "YYYY-MM": only receipts from this calendar month. */
  month?: string;
  limit?: number;
}

/** Receipts, newest first. */
export async function receipts(opts: ReceiptOpts = {}): Promise<ReceiptRow[]> {
  let sql = `SELECT id, date, COALESCE(store, '') AS store, total_amount AS totalAmount,
             COALESCE(currency, '') AS currency, item_count AS itemCount FROM receipts`;
  const args: SqlArg[] = [];
  if (opts.month) {
    sql += " WHERE substr(date, 1, 7) = ?";
    args.push(opts.month);
  }
  sql += " ORDER BY date DESC";
  const db = await getDB();
  return db.getAllAsync<ReceiptRow>(...withLimit(sql, args, opts.limit));
}

/** All line items of one receipt. */
export async function receiptItems(id: string): Promise<Item[]> {
  const db = await getDB();
  return db.getAllAsync<Item>(`SELECT ${ITEM_COLUMNS}${ITEMS_FROM} WHERE r.id = ? ORDER BY i.id`, [id]);
}

/** One receipt's header and printed text, or null if it does not exist. */
export async function receiptInfo(id: string): Promise<ReceiptInfo | null> {
  const db = await getDB();
  const row = await db.getFirstAsync<Omit<ReceiptInfo, "printedText"> & { raw: string }>(
    `SELECT id, date, COALESCE(store, '') AS store, total_amount AS totalAmount,
            COALESCE(currency, '') AS currency, raw
     FROM receipts WHERE id = ?`,
    [id],
  );
  if (!row) return null;
  const { raw, ...header } = row;
  return { ...header, printedText: printedText(rawPrintedHTML(raw)) };
}

function rawPrintedHTML(raw: string): string {
  try {
    return (JSON.parse(raw) as RawTicket).htmlPrintedReceipt ?? "";
  } catch {
    return "";
  }
}

/** Total paid across receipts dated from..to ("YYYY-MM-DD", inclusive). */
export async function spendBetween(from: string, to: string): Promise<Spend> {
  const db = await getDB();
  const row = await db.getFirstAsync<Spend>(
    `SELECT COALESCE(SUM(total_amount), 0) AS total, COUNT(*) AS receipts FROM receipts
     WHERE substr(date, 1, 10) BETWEEN ? AND ?`,
    [from, to],
  );
  return row ?? { total: 0, receipts: 0 };
}

/** Total spend per month across all receipts (oldest month first). */
export async function monthlyTotals(): Promise<{ months: MonthTotal[]; currency: string }> {
  const db = await getDB();
  const months = await db.getAllAsync<MonthTotal>(
    `SELECT substr(date, 1, 7) AS month, COALESCE(SUM(total_amount), 0) AS total, COUNT(*) AS count
     FROM receipts WHERE date <> '' GROUP BY month ORDER BY month`,
  );
  const cur = await db.getFirstAsync<{ currency: string }>(
    "SELECT currency FROM receipts WHERE currency <> '' ORDER BY date DESC LIMIT 1",
  );
  return { months, currency: cur?.currency ?? "" };
}

/** Number of receipts and items stored. */
export async function count(): Promise<Stats> {
  const db = await getDB();
  const r = await db.getFirstAsync<{ n: number }>("SELECT COUNT(*) AS n FROM receipts");
  const i = await db.getFirstAsync<{ n: number }>("SELECT COUNT(*) AS n FROM items");
  return { receipts: r?.n ?? 0, items: i?.n ?? 0 };
}

/** Price history for one product (exact accent-insensitive name match). */
export async function priceHistory(name: string): Promise<PricePoint[]> {
  const db = await getDB();
  return db.getAllAsync<PricePoint>(
    `SELECT r.date AS date, i.unit_price AS unitPrice, i.total_price AS totalPrice,
            i.quantity AS quantity, COALESCE(NULLIF(i.currency, ''), r.currency, '') AS currency,
            r.id AS receiptId, COALESCE(r.store, '') AS store
     FROM items i JOIN receipts r ON r.id = i.receipt_id
     WHERE i.name_norm = ? ORDER BY r.date, i.id`,
    [normalize(name)],
  );
}

// --- key/value meta (last sync time, etc.) ---

export async function getMeta(key: string): Promise<string | null> {
  const db = await getDB();
  const row = await db.getFirstAsync<{ value: string }>("SELECT value FROM meta WHERE key = ?", [key]);
  return row?.value ?? null;
}

export async function setMeta(key: string, value: string): Promise<void> {
  const db = await getDB();
  await db.runAsync(
    "INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
    [key, value],
  );
}

/** Wipe all locally stored data (used on logout). */
export async function wipeAll(): Promise<void> {
  const db = await getDB();
  await db.execAsync("DELETE FROM items; DELETE FROM receipts; DELETE FROM meta;");
}
