// Opens the on-device SQLite database and applies the schema. A single shared
// connection is reused across the app.

import * as SQLite from "expo-sqlite";
import { receiptCurrency } from "../lidl/htmlReceipt";
import { BACKFILL_STORE_NAMES, SCHEMA } from "./schema";

const DB_NAME = "lidl.db";

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

/** Open (once) and return the shared database connection. */
export function getDB(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await db.execAsync("PRAGMA foreign_keys = ON;");
      await db.execAsync(SCHEMA);
      await db.execAsync(BACKFILL_STORE_NAMES);
      await backfillCurrencies(db);
      return db;
    })();
  }
  return dbPromise;
}

/**
 * Fills the currency of receipts parsed before every receipt layout's currency
 * was recognised, from their stored printed HTML. Mirrors backfillCurrencies in Go.
 */
async function backfillCurrencies(db: SQLite.SQLiteDatabase): Promise<void> {
  const rows = await db.getAllAsync<{ id: string; html: string | null }>(
    `SELECT id, json_extract(raw, '$.htmlPrintedReceipt') AS html FROM receipts
     WHERE COALESCE(currency, '') = '' AND json_valid(raw)`,
  );
  const found = rows
    .map((r) => ({ id: r.id, currency: receiptCurrency(r.html ?? "") }))
    .filter((r) => r.currency !== "");
  if (found.length === 0) return;
  await db.withTransactionAsync(async () => {
    for (const { id, currency } of found) {
      await db.runAsync("UPDATE receipts SET currency = ? WHERE id = ?", [currency, id]);
      await db.runAsync("UPDATE items SET currency = ? WHERE receipt_id = ? AND COALESCE(currency, '') = ''", [
        currency,
        id,
      ]);
    }
  });
}
