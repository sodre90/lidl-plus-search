package store

import (
	"database/sql"
	"fmt"
	"strings"
)

// SearchOpts are the search filters. Empty/zero fields are ignored.
type SearchOpts struct {
	From    string // "YYYY-MM-DD" from this date (inclusive)
	To      string // "YYYY-MM-DD" up to this date (inclusive)
	MinPric float64
	MaxPric float64
	Limit   int
}

// SearchResult is a single hit: one line item on one receipt.
type SearchResult struct {
	ReceiptID  string
	Date       string
	Store      string
	ItemName   string
	Quantity   float64
	UnitPrice  float64
	TotalPrice float64
	Currency   string
}

const (
	itemColumns = `r.id, r.date, COALESCE(r.store, ''), i.name, i.quantity, i.unit_price, i.total_price,
               COALESCE(NULLIF(i.currency, ''), r.currency, '')`
	itemsFrom = `
        FROM items i
        JOIN receipts r ON r.id = i.receipt_id`
)

// searchFilter builds the WHERE clause shared by every search view, so item,
// product and summary queries always agree on what matches.
func searchFilter(query string, opts SearchOpts) (string, []any) {
	var (
		sb   strings.Builder
		args []any
	)
	sb.WriteString(" WHERE 1=1")
	if q := normalize(query); q != "" {
		sb.WriteString(" AND i.name_norm LIKE ?")
		args = append(args, "%"+q+"%")
	}
	if opts.From != "" {
		sb.WriteString(" AND substr(r.date, 1, 10) >= ?")
		args = append(args, opts.From)
	}
	if opts.To != "" {
		sb.WriteString(" AND substr(r.date, 1, 10) <= ?")
		args = append(args, opts.To)
	}
	if opts.MinPric > 0 {
		sb.WriteString(" AND i.total_price >= ?")
		args = append(args, opts.MinPric)
	}
	if opts.MaxPric > 0 {
		sb.WriteString(" AND i.total_price <= ?")
		args = append(args, opts.MaxPric)
	}
	return sb.String(), args
}

// Search matches item names accent-insensitively, applying the given filters.
func (db *DB) Search(query string, opts SearchOpts) ([]SearchResult, error) {
	where, args := searchFilter(query, opts)
	q := "SELECT " + itemColumns + itemsFrom + where + " ORDER BY r.date DESC, i.id"
	if opts.Limit > 0 {
		q += " LIMIT ?"
		args = append(args, opts.Limit)
	}
	return db.queryResults(q, args...)
}

// SearchSummary aggregates every match of a search, ignoring its Limit.
type SearchSummary struct {
	Purchases int
	Products  int
	Total     float64
	Currency  string
}

// Summarize counts and totals all items matching a search.
func (db *DB) Summarize(query string, opts SearchOpts) (SearchSummary, error) {
	where, args := searchFilter(query, opts)
	var (
		s   SearchSummary
		cur sql.NullString
	)
	err := db.sql.QueryRow(`
        SELECT COUNT(*), COUNT(DISTINCT i.name_norm), COALESCE(SUM(i.total_price), 0),
               MAX(COALESCE(NULLIF(i.currency, ''), r.currency))`+itemsFrom+where, args...).
		Scan(&s.Purchases, &s.Products, &s.Total, &cur)
	s.Currency = cur.String
	return s, err
}

// SearchMonthly totals every item matching a search per calendar month,
// oldest first, ignoring Limit.
func (db *DB) SearchMonthly(query string, opts SearchOpts) ([]MonthTotal, error) {
	where, args := searchFilter(query, opts)
	rows, err := db.sql.Query(`
        SELECT substr(r.date, 1, 7) AS month, COALESCE(SUM(i.total_price), 0), COUNT(*)`+
		itemsFrom+where+" GROUP BY month ORDER BY month", args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var out []MonthTotal
	for rows.Next() {
		var m MonthTotal
		if err := rows.Scan(&m.Month, &m.Total, &m.Count); err != nil {
			return nil, err
		}
		out = append(out, m)
	}
	return out, rows.Err()
}

// ProductResult aggregates every matching purchase of one product.
type ProductResult struct {
	Name       string // as printed on the most recent receipt
	Purchases  int
	Spent      float64
	LastPrice  float64 // unit price on the most recent purchase
	FirstPrice float64 // unit price on the earliest purchase in range
	MinPrice   float64
	MaxPrice   float64
	LastDate   string
	Currency   string
}

const productsQuery = `
WITH hits AS (
  SELECT i.name, i.name_norm, i.unit_price, i.total_price, r.date,
         COALESCE(NULLIF(i.currency, ''), r.currency, '') AS currency,
         ROW_NUMBER() OVER (PARTITION BY i.name_norm ORDER BY r.date DESC, i.id DESC) AS newest,
         ROW_NUMBER() OVER (PARTITION BY i.name_norm ORDER BY r.date, i.id) AS oldest
  %s %s
)
SELECT MAX(CASE WHEN newest = 1 THEN name END), COUNT(*), COALESCE(SUM(total_price), 0),
       COALESCE(MAX(CASE WHEN newest = 1 THEN unit_price END), 0),
       COALESCE(MAX(CASE WHEN oldest = 1 THEN unit_price END), 0),
       COALESCE(MIN(CASE WHEN unit_price > 0 THEN unit_price END), 0),
       COALESCE(MAX(unit_price), 0), MAX(date), MAX(currency)
FROM hits
GROUP BY name_norm
ORDER BY COUNT(*) DESC, MAX(date) DESC`

// SearchProducts groups matching items by product (accent-insensitive name),
// most frequently bought first.
func (db *DB) SearchProducts(query string, opts SearchOpts) ([]ProductResult, error) {
	where, args := searchFilter(query, opts)
	q := fmt.Sprintf(productsQuery, itemsFrom, where)
	if opts.Limit > 0 {
		q += " LIMIT ?"
		args = append(args, opts.Limit)
	}
	rows, err := db.sql.Query(q, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var out []ProductResult
	for rows.Next() {
		var (
			p   ProductResult
			cur sql.NullString
		)
		if err := rows.Scan(&p.Name, &p.Purchases, &p.Spent, &p.LastPrice, &p.FirstPrice,
			&p.MinPrice, &p.MaxPrice, &p.LastDate, &cur); err != nil {
			return nil, err
		}
		p.Currency = cur.String
		out = append(out, p)
	}
	return out, rows.Err()
}

// PriceHistory returns every purchase of one product (exact accent-insensitive
// name match), oldest first.
func (db *DB) PriceHistory(name string) ([]SearchResult, error) {
	return db.queryResults("SELECT "+itemColumns+itemsFrom+
		" WHERE i.name_norm = ? ORDER BY r.date, i.id", normalize(name))
}

func (db *DB) queryResults(query string, args ...any) ([]SearchResult, error) {
	rows, err := db.sql.Query(query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var out []SearchResult
	for rows.Next() {
		var r SearchResult
		if err := rows.Scan(&r.ReceiptID, &r.Date, &r.Store, &r.ItemName, &r.Quantity,
			&r.UnitPrice, &r.TotalPrice, &r.Currency); err != nil {
			return nil, err
		}
		out = append(out, r)
	}
	return out, rows.Err()
}

// ReceiptRow is one row of the receipt list.
type ReceiptRow struct {
	ID          string
	Date        string
	Store       string
	TotalAmount float64
	Currency    string
	ItemCount   int
}

// ReceiptOpts filter the receipt list. Empty/zero fields are ignored.
type ReceiptOpts struct {
	Month string // "YYYY-MM": only receipts from this calendar month
	Limit int
}

// Receipts returns receipts, newest first.
func (db *DB) Receipts(opts ReceiptOpts) ([]ReceiptRow, error) {
	q := `SELECT id, date, COALESCE(store, ''), total_amount, COALESCE(currency, ''), item_count
          FROM receipts`
	var args []any
	if opts.Month != "" {
		q += " WHERE substr(date, 1, 7) = ?"
		args = append(args, opts.Month)
	}
	q += " ORDER BY date DESC"
	if opts.Limit > 0 {
		q += " LIMIT ?"
		args = append(args, opts.Limit)
	}
	rows, err := db.sql.Query(q, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var out []ReceiptRow
	for rows.Next() {
		var r ReceiptRow
		if err := rows.Scan(&r.ID, &r.Date, &r.Store, &r.TotalAmount, &r.Currency, &r.ItemCount); err != nil {
			return nil, err
		}
		out = append(out, r)
	}
	return out, rows.Err()
}

// ReceiptItems returns all line items of a receipt.
func (db *DB) ReceiptItems(id string) ([]SearchResult, error) {
	return db.queryResults("SELECT "+itemColumns+itemsFrom+" WHERE r.id = ? ORDER BY i.id", id)
}

// Spend is the total paid across a set of receipts.
type Spend struct {
	Total    float64
	Receipts int
}

// SpendBetween totals the receipts dated from..to ("YYYY-MM-DD", inclusive).
func (db *DB) SpendBetween(from, to string) (Spend, error) {
	var s Spend
	err := db.sql.QueryRow(`
        SELECT COALESCE(SUM(total_amount), 0), COUNT(*) FROM receipts
        WHERE substr(date, 1, 10) BETWEEN ? AND ?`, from, to).Scan(&s.Total, &s.Receipts)
	return s, err
}

// MonthTotal is the total spend (and receipt count) for one calendar month.
type MonthTotal struct {
	Month string // "YYYY-MM"
	Total float64
	Count int
}

// MonthlyTotals returns total spend per month across all receipts (oldest
// month first), plus the currency to display.
func (db *DB) MonthlyTotals() ([]MonthTotal, string, error) {
	rows, err := db.sql.Query(`
        SELECT substr(date, 1, 7) AS month, COALESCE(SUM(total_amount), 0), COUNT(*)
        FROM receipts WHERE date <> ''
        GROUP BY month ORDER BY month`)
	if err != nil {
		return nil, "", err
	}
	defer rows.Close()

	var out []MonthTotal
	for rows.Next() {
		var m MonthTotal
		if err := rows.Scan(&m.Month, &m.Total, &m.Count); err != nil {
			return nil, "", err
		}
		out = append(out, m)
	}
	if err := rows.Err(); err != nil {
		return nil, "", err
	}

	var cur sql.NullString
	err = db.sql.QueryRow(`SELECT currency FROM receipts WHERE currency <> '' ORDER BY date DESC LIMIT 1`).Scan(&cur)
	if err != nil && err != sql.ErrNoRows {
		return nil, "", err
	}
	return out, cur.String, nil
}

// Count returns the number of receipts and items stored.
func (db *DB) Count() (receipts, items int, err error) {
	if err = db.sql.QueryRow("SELECT COUNT(*) FROM receipts").Scan(&receipts); err != nil {
		return
	}
	err = db.sql.QueryRow("SELECT COUNT(*) FROM items").Scan(&items)
	return
}
