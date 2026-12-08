// UI copy in English and Hungarian, and the chosen language: the browser's
// language by default, or the user's pick from the header, kept in
// localStorage.

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Lang } from "./utils";

const en = {
  tagline: "Search your Lidl Plus receipts",
  stats: (receipts: number, items: number) => `${receipts.toLocaleString("en-GB")} receipts · ${items.toLocaleString("en-GB")} items`,
  statsTitle: "What's in your local database",
  theme: (t: string) => `Theme: ${t} (click to change)`,
  language: "Language",

  sync: {
    button: "Sync",
    running: "Syncing…",
    starting: "starting…",
    title: "Download new receipts from Lidl Plus",
    progress: (fetched: number, skipped: number) => `${fetched} new · ${skipped} checked`,
    done: (n: number) => (n > 0 ? `✓ ${n} new receipt${n === 1 ? "" : "s"}` : "✓ up to date"),
  },

  search: {
    placeholder: "Search products, e.g. kenyér, tej, kávé…",
    shortcutHint: "Press / to search",
    filters: "Filters",
    products: "Products",
    purchases: "Purchases",
    purchasesLabel: "purchases",
    productsLabel: "products",
    totalSpent: "total spent",
    searching: "Searching…",
    noMatches: "No matches. Try another word or a wider date range.",
    showingFirst: (n: number) => `Showing the first ${n}.`,
    unitPriceOverTime: "Unit price over time",
    spendPerMonth: "Spend per month",
  },

  ranges: {
    all: "Any time",
    days30: "30 days",
    months3: "3 months",
    thisYear: "This year",
    lastYear: "Last year",
    custom: "Custom",
  },

  filters: { from: "From", to: "To", min: "Min price", max: "Max price", reset: "Reset" },

  columns: {
    date: "Date",
    item: "Item",
    product: "Product",
    store: "Store",
    qty: "Qty",
    unit: "Unit",
    total: "Total",
    bought: "Bought",
    lastPrice: "Last price",
    trend: "Trend",
    spent: "Spent",
    items: "Items",
  },

  overview: {
    thisMonth: "This month",
    sameDaysLastMonth: (amount: string) => `${amount} by this day last month`,
    monthlyAverage: "Monthly average",
    lastMonths: (n: number) => `last ${n} full months`,
    spendingByMonth: "Spending by month",
    barHint: "Click a bar to list that month's receipts.",
    topProducts: "Most bought · last 3 months",
    receipts: "Receipts",
    recentReceipts: "Recent receipts",
    showingMonth: (month: string) => `Showing ${month}`,
    receiptCount: (n: number) => `${n} ${n === 1 ? "receipt" : "receipts"}`,
    showAll: "Show all receipts",
    loadAll: "Show all",
    noReceipts: "No receipts yet. Click Sync to download them.",
  },

  receipt: {
    title: "Receipt",
    paid: "Paid",
    discounts: (amount: string) => `Discounts ${amount}`,
    itemsTab: "Items",
    originalTab: "Original",
    print: "Print / PDF",
    copy: "Copy text",
    copied: "Copied",
    noOriginal: "The printed receipt isn't available for this purchase.",
    close: "Close",
  },

  product: {
    purchases: (n: number) => `${n} ${n === 1 ? "purchase" : "purchases"}`,
    latest: (price: string) => `latest ${price}`,
    min: "Min",
    avg: "Avg",
    max: "Max",
  },

  loading: "Loading…",
  footer: "Local & offline: everything comes from your own lidl.db. Use Sync to fetch new receipts.",
};

export type Strings = typeof en;

const hu: Strings = {
  tagline: "Keresés a Lidl Plus blokkjaidban",
  stats: (receipts, items) => `${receipts.toLocaleString("hu-HU")} blokk · ${items.toLocaleString("hu-HU")} tétel`,
  statsTitle: "A helyi adatbázisod tartalma",
  theme: (t) => `Téma: ${t} (kattints a váltáshoz)`,
  language: "Nyelv",

  sync: {
    button: "Szinkronizálás",
    running: "Szinkronizálás…",
    starting: "indítás…",
    title: "Új blokkok letöltése a Lidl Plusból",
    progress: (fetched, skipped) => `${fetched} új · ${skipped} ellenőrizve`,
    done: (n) => (n > 0 ? `✓ ${n} új blokk` : "✓ naprakész"),
  },

  search: {
    placeholder: "Termék keresése, pl. kenyér, tej, kávé…",
    shortcutHint: "Keresés: /",
    filters: "Szűrők",
    products: "Termékek",
    purchases: "Vásárlások",
    purchasesLabel: "vásárlás",
    productsLabel: "termék",
    totalSpent: "összesen",
    searching: "Keresés…",
    noMatches: "Nincs találat. Próbálj másik szót vagy tágabb időszakot.",
    showingFirst: (n) => `Az első ${n} látható.`,
    unitPriceOverTime: "Egységár időben",
    spendPerMonth: "Költés havonta",
  },

  ranges: {
    all: "Bármikor",
    days30: "30 nap",
    months3: "3 hónap",
    thisYear: "Idén",
    lastYear: "Tavaly",
    custom: "Egyéni",
  },

  filters: { from: "Ettől", to: "Eddig", min: "Min. ár", max: "Max. ár", reset: "Törlés" },

  columns: {
    date: "Dátum",
    item: "Tétel",
    product: "Termék",
    store: "Üzlet",
    qty: "Menny.",
    unit: "Egységár",
    total: "Összeg",
    bought: "Vásárolva",
    lastPrice: "Utolsó ár",
    trend: "Változás",
    spent: "Költés",
    items: "Tétel",
  },

  overview: {
    thisMonth: "Ebben a hónapban",
    sameDaysLastMonth: (amount) => `múlt hónapban eddig: ${amount}`,
    monthlyAverage: "Havi átlag",
    lastMonths: (n) => `utolsó ${n} teljes hónap`,
    spendingByMonth: "Havi költés",
    barHint: "Kattints egy oszlopra a hónap blokkjaihoz.",
    topProducts: "Leggyakrabban vett · utolsó 3 hónap",
    receipts: "Blokkok",
    recentReceipts: "Legutóbbi blokkok",
    showingMonth: (month) => `Csak: ${month}`,
    receiptCount: (n) => `${n} blokk`,
    showAll: "Összes blokk",
    loadAll: "Összes mutatása",
    noReceipts: "Még nincs blokk. Kattints a Szinkronizálásra a letöltésükhöz.",
  },

  receipt: {
    title: "Blokk",
    paid: "Fizetve",
    discounts: (amount) => `Kedvezmény ${amount}`,
    itemsTab: "Tételek",
    originalTab: "Eredeti",
    print: "Nyomtatás / PDF",
    copy: "Szöveg másolása",
    copied: "Másolva",
    noOriginal: "Ehhez a vásárláshoz nem érhető el az eredeti blokk.",
    close: "Bezárás",
  },

  product: {
    purchases: (n) => `${n} vásárlás`,
    latest: (price) => `legutóbb ${price}`,
    min: "Min.",
    avg: "Átlag",
    max: "Max.",
  },

  loading: "Betöltés…",
  footer: "Helyi és offline: minden adat a saját lidl.db fájlodból jön. Új blokkokhoz kattints a Szinkronizálásra.",
};

const STRINGS: Record<Lang, Strings> = { en, hu };

export type LangPreference = Lang | "auto";

function browserLang(): Lang {
  return navigator.language.toLowerCase().startsWith("hu") ? "hu" : "en";
}

interface I18n {
  t: Strings;
  lang: Lang;
  preference: LangPreference;
  setPreference: (p: LangPreference) => void;
}

const I18nContext = createContext<I18n | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [preference, setPreference] = useState<LangPreference>(() => {
    const stored = localStorage.getItem("lang");
    return stored === "en" || stored === "hu" ? stored : "auto";
  });
  const lang = preference === "auto" ? browserLang() : preference;

  useEffect(() => {
    if (preference === "auto") localStorage.removeItem("lang");
    else localStorage.setItem("lang", preference);
    document.documentElement.lang = lang;
  }, [preference, lang]);

  const value = useMemo(() => ({ t: STRINGS[lang], lang, preference, setPreference }), [lang, preference]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within an I18nProvider");
  return ctx;
}
