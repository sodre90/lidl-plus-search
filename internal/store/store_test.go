package store

import (
	"context"
	"encoding/json"
	"errors"
	"path/filepath"
	"strings"
	"testing"
)

// sampleHTML mirrors the HU printed-receipt layout: KENYÉR appears as a single
// description line; TEJ appears as a "qty * unit price" line plus a description
// line carrying the line total and a tax code.
const sampleHTML = `<html><body><pre>
<span class="purchase_list"><span id="purchase_list_line_1" class="article" data-art-id="0001" data-art-quantity="1" data-unit-price="499,00" data-tax-type="A" data-art-description="KENYÉR 1KG">KENYÉR 1KG                  499  A00</span>
<span id="purchase_list_line_2" class="article" data-art-id="0002" data-art-quantity="2" data-unit-price="329,00" data-tax-type="A" data-art-description="TEJ 2,8%">2,000 db  *        329,00 Ft /db</span>
<span id="purchase_list_line_3" class="article" data-art-id="0002" data-art-quantity="2" data-unit-price="329,00" data-tax-type="A" data-art-description="TEJ 2,8%">TEJ 2,8%                  658  A00</span>
</span>
</pre></body></html>`

func sampleTicket(t *testing.T) []byte {
	t.Helper()
	raw, err := json.Marshal(map[string]any{
		"id":                 "RX-001",
		"date":               "2026-05-01T14:23:00",
		"totalAmount":        1157.0,
		"htmlPrintedReceipt": sampleHTML,
	})
	if err != nil {
		t.Fatal(err)
	}
	return raw
}

func newTestDB(t *testing.T) *DB {
	t.Helper()
	db, err := Open(filepath.Join(t.TempDir(), "test.db"))
	if err != nil {
		t.Fatalf("Open: %v", err)
	}
	t.Cleanup(func() { db.Close() })
	return db
}

func TestUpsertAndSearch(t *testing.T) {
	db := newTestDB(t)
	ctx := context.Background()

	res, err := db.UpsertReceipt(ctx, "RX-001", sampleTicket(t))
	if err != nil {
		t.Fatalf("UpsertReceipt: %v", err)
	}
	if res.ItemCount != 2 {
		t.Fatalf("ItemCount = %d, want 2", res.ItemCount)
	}

	// Accent- and case-insensitive: "kenyer" must match "KENYÉR 1KG".
	hits, err := db.Search("kenyer", SearchOpts{})
	if err != nil {
		t.Fatalf("Search: %v", err)
	}
	if len(hits) != 1 || hits[0].ItemName != "KENYÉR 1KG" {
		t.Fatalf("search kenyer = %+v, want one 'KENYÉR 1KG'", hits)
	}
	if hits[0].Currency != "Ft" {
		t.Errorf("currency = %q, want Ft", hits[0].Currency)
	}

	// Line total parsed from the description line ("... 658  A00").
	hits, err = db.Search("tej", SearchOpts{})
	if err != nil {
		t.Fatalf("Search tej: %v", err)
	}
	if len(hits) != 1 || hits[0].TotalPrice != 658 {
		t.Fatalf("tej total = %+v, want 658", hits)
	}

	// Price filter excludes the cheaper bread line.
	hits, err = db.Search("", SearchOpts{MinPric: 600})
	if err != nil {
		t.Fatalf("Search min: %v", err)
	}
	if len(hits) != 1 || hits[0].ItemName != "TEJ 2,8%" {
		t.Fatalf("min=600 = %+v, want only 'TEJ 2,8%%'", hits)
	}

	// Idempotency: re-upsert must not duplicate items.
	if _, err := db.UpsertReceipt(ctx, "RX-001", sampleTicket(t)); err != nil {
		t.Fatalf("re-upsert: %v", err)
	}
	receipts, items, err := db.Count()
	if err != nil {
		t.Fatalf("Count: %v", err)
	}
	if receipts != 1 || items != 2 {
		t.Fatalf("Count = %d receipts, %d items; want 1, 2", receipts, items)
	}
}

func TestParseAmount(t *testing.T) {
	cases := map[string]float64{
		"":         0,
		"499":      499,
		"658,00":   658,
		"1.157,00": 1157,
		"1 234 Ft": 1234,
		"-50,5":    -50.5,
		"1,234.56": 1234.56,
	}
	for in, want := range cases {
		if got := parseAmount(in); got != want {
			t.Errorf("parseAmount(%q) = %v, want %v", in, got, want)
		}
	}
}

// discountHTML is a receipt whose paid total (1 000) is below the sum of its
// items (1 100) because of a Lidl Plus discount line, which is not an article.
const discountHTML = `<html><body><pre>
<span class="header"><span id="header_line_1">  LIDL MAGYARORSZ&Aacute;G BT.  </span>
</span><span class="purchase_list"><span id="purchase_list_line_1" class="article" data-art-id="0003" data-unit-price="1100,00" data-tax-type="C" data-art-description="COTTAGE CH.20%(9)">COTTAGE CH.20%(9)          1&nbsp;100  C00</span>
<span id="purchase_list_line_2" class="discount">LIDL PLUS KEDVEZM&Eacute;NY           -100 eC00</span>
</span><span class="purchase_summary"><span id="purchase_summary_1">&brvbar;  &Ouml;SSZESEN:   1&nbsp;000 Ft  &brvbar;</span>
</span>
</pre></body></html>`

func upsertTicket(t *testing.T, db *DB, id, date string, total float64, store, htmlDoc string) {
	t.Helper()
	raw, err := json.Marshal(map[string]any{
		"id": id, "date": date, "totalAmount": total,
		"store":              map[string]any{"name": store},
		"htmlPrintedReceipt": htmlDoc,
	})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := db.UpsertReceipt(context.Background(), id, raw); err != nil {
		t.Fatalf("UpsertReceipt %s: %v", id, err)
	}
}

func TestReceiptUsesPaidTotalAndStore(t *testing.T) {
	db := newTestDB(t)
	upsertTicket(t, db, "RX-D", "2026-05-17T09:57:58", 1000, "Érd, Balatoni Str.", discountHTML)

	info, err := db.Receipt("RX-D")
	if err != nil {
		t.Fatalf("Receipt: %v", err)
	}
	if info.TotalAmount != 1000 || info.Store != "Érd, Balatoni Str." || info.Currency != "" {
		t.Fatalf("Receipt = %+v, want paid total 1000 at Érd", info)
	}
	want := "LIDL MAGYARORSZÁG BT.\nCOTTAGE CH.20%(9)          1 100  C00\n" +
		"LIDL PLUS KEDVEZMÉNY           -100 eC00\n¦  ÖSSZESEN:   1 000 Ft  ¦"
	if got := info.PrintedText; got != "  "+want {
		t.Fatalf("PrintedText =\n%q\nwant\n%q", got, "  "+want)
	}

	if _, err := db.Receipt("missing"); !errors.Is(err, ErrNotFound) {
		t.Fatalf("Receipt(missing) err = %v, want ErrNotFound", err)
	}
}

func TestOpenBackfillsStoreNames(t *testing.T) {
	path := filepath.Join(t.TempDir(), "old.db")
	db, err := Open(path)
	if err != nil {
		t.Fatal(err)
	}
	upsertTicket(t, db, "RX-OLD", "2026-01-02T10:00:00", 499, "Budaörs, Károly király út", sampleHTML)
	if _, err := db.sql.Exec("UPDATE receipts SET store = ''"); err != nil {
		t.Fatal(err)
	}
	db.Close()

	db, err = Open(path)
	if err != nil {
		t.Fatalf("reopen: %v", err)
	}
	defer db.Close()
	rows, err := db.Receipts(ReceiptOpts{})
	if err != nil {
		t.Fatal(err)
	}
	if len(rows) != 1 || rows[0].Store != "Budaörs, Károly király út" {
		t.Fatalf("Receipts = %+v, want the store backfilled from raw JSON", rows)
	}
}

func TestReceiptCurrencyLayouts(t *testing.T) {
	cases := map[string]string{
		"currency attribute":        `<span id="purchase_list_line_1" class="currency" data-currency="Ft">   Ft</span>`,
		"quantity line with &nbsp;": `<span class="article">    3,000 db  *      3&nbsp;299,00 Ft /db </span>`,
		"summary line": `<span class="purchase_summary"><span id="purchase_summary_1">R&Eacute;SZ&Ouml;SSZEG:` +
			`      13&nbsp;989 Ft </span>`,
	}
	for name, doc := range cases {
		if got := receiptCurrency(doc); got != "Ft" {
			t.Errorf("%s: receiptCurrency = %q, want Ft", name, got)
		}
	}
	if got := receiptCurrency(`<span id="purchase_summary_1">RÉSZÖSSZEG:  13 989 </span>`); got != "" {
		t.Errorf("summary without currency: receiptCurrency = %q, want empty", got)
	}
}

func TestOpenBackfillsCurrencies(t *testing.T) {
	path := filepath.Join(t.TempDir(), "old.db")
	db, err := Open(path)
	if err != nil {
		t.Fatal(err)
	}
	upsertTicket(t, db, "RX-OLD", "2026-01-02T10:00:00", 499, "Érd", sampleHTML)
	if _, err := db.sql.Exec("UPDATE receipts SET currency = ''; UPDATE items SET currency = ''"); err != nil {
		t.Fatal(err)
	}
	db.Close()

	db, err = Open(path)
	if err != nil {
		t.Fatalf("reopen: %v", err)
	}
	defer db.Close()
	info, err := db.Receipt("RX-OLD")
	if err != nil {
		t.Fatal(err)
	}
	if info.Currency != "Ft" {
		t.Fatalf("Currency = %q, want Ft backfilled from the printed HTML", info.Currency)
	}
	items, err := db.ReceiptItems("RX-OLD")
	if err != nil {
		t.Fatal(err)
	}
	for _, it := range items {
		if it.Currency != "Ft" {
			t.Fatalf("item %q currency = %q, want Ft", it.ItemName, it.Currency)
		}
	}
}

func TestSearchProductsAndSummary(t *testing.T) {
	db := newTestDB(t)
	upsertTicket(t, db, "RX-1", "2026-03-01T10:00:00", 1157, "A", sampleHTML)
	upsertTicket(t, db, "RX-2", "2026-04-01T10:00:00", 1157, "A",
		strings.ReplaceAll(sampleHTML, "499,00", "549,00"))
	upsertTicket(t, db, "RX-3", "2026-05-17T09:57:58", 1000, "B", discountHTML)

	products, err := db.SearchProducts("", SearchOpts{})
	if err != nil {
		t.Fatalf("SearchProducts: %v", err)
	}
	if len(products) != 3 {
		t.Fatalf("got %d products, want 3: %+v", len(products), products)
	}
	bread := products[0]
	if bread.Name != "KENYÉR 1KG" || bread.Purchases != 2 || bread.FirstPrice != 499 ||
		bread.LastPrice != 549 || bread.MinPrice != 499 || bread.MaxPrice != 549 ||
		bread.LastDate != "2026-04-01T10:00:00" {
		t.Fatalf("most bought product = %+v, want KENYÉR 1KG bought twice, 499 -> 549", bread)
	}

	sum, err := db.Summarize("", SearchOpts{Limit: 1})
	if err != nil {
		t.Fatalf("Summarize: %v", err)
	}
	if sum.Purchases != 5 || sum.Products != 3 || sum.Currency != "Ft" {
		t.Fatalf("Summarize = %+v, want 5 purchases of 3 products regardless of Limit", sum)
	}

	months, err := db.SearchMonthly("kenyer", SearchOpts{Limit: 1})
	if err != nil {
		t.Fatalf("SearchMonthly: %v", err)
	}
	if len(months) != 2 || months[0].Month != "2026-03" || months[1].Month != "2026-04" ||
		months[0].Total != 499 || months[1].Count != 1 {
		t.Fatalf("SearchMonthly = %+v, want one 499 line in March and one in April", months)
	}

	history, err := db.PriceHistory("cottage ch.20%(9)")
	if err != nil {
		t.Fatalf("PriceHistory: %v", err)
	}
	if len(history) != 1 || history[0].Store != "B" || history[0].ReceiptID != "RX-3" {
		t.Fatalf("PriceHistory = %+v, want the one COTTAGE purchase at B", history)
	}
}

func TestReceiptsByMonthAndSpendBetween(t *testing.T) {
	db := newTestDB(t)
	upsertTicket(t, db, "RX-1", "2026-03-31T23:30:00", 100, "A", sampleHTML)
	upsertTicket(t, db, "RX-2", "2026-04-01T08:00:00", 200, "A", sampleHTML)
	upsertTicket(t, db, "RX-3", "2026-04-15T08:00:00", 400, "A", sampleHTML)

	april, err := db.Receipts(ReceiptOpts{Month: "2026-04"})
	if err != nil {
		t.Fatal(err)
	}
	if len(april) != 2 || april[0].ID != "RX-3" {
		t.Fatalf("April receipts = %+v, want RX-3 then RX-2", april)
	}

	spend, err := db.SpendBetween("2026-03-31", "2026-04-01")
	if err != nil {
		t.Fatal(err)
	}
	if spend.Total != 300 || spend.Receipts != 2 {
		t.Fatalf("SpendBetween = %+v, want 300 over 2 receipts (inclusive bounds)", spend)
	}
}
