// UI copy in English and Hungarian. `hu` must provide every key of `en`.

export type Lang = "en" | "hu";

export const en = {
  tabs: { dashboard: "Overview", search: "Search", receipts: "Receipts", settings: "Settings" },

  common: {
    retry: "Retry",
    cancel: "Cancel",
    seeAll: "See all",
    clear: "Clear",
    items: (n: number) => (n === 1 ? "1 item" : `${n} items`),
    receipts: (n: number) => (n === 1 ? "1 receipt" : `${n} receipts`),
  },

  sync: {
    now: "Sync",
    running: "Syncing…",
    starting: "Starting…",
    cancel: "Cancel",
    lastSynced: (when: string) => `Last synced ${when}`,
    progress: (fetched: number, skipped: number, page: number) =>
      `${fetched} new · ${skipped} known · page ${page}`,
    never: "never",
    justNow: "just now",
    minutesAgo: (n: number) => `${n} min ago`,
    hoursAgo: (n: number) => `${n} h ago`,
    daysAgo: (n: number) => `${n} d ago`,
    onDate: (date: string) => `on ${date}`,
  },

  dashboard: {
    title: "Overview",
    thisMonth: "This month",
    sameDaysLastMonth: (amount: string) => `${amount} by this day last month`,
    monthlyAverage: "Monthly average",
    lastMonths: (n: number) => `last ${n} full months`,
    monthlySpend: "Spending by month",
    topProducts: "Most bought · last 3 months",
    recentReceipts: "Recent receipts",
    emptyTitle: "No receipts yet",
    emptySubtitle: "Tap Sync to download your Lidl Plus receipts.",
  },

  search: {
    title: "Search",
    placeholder: "Search products, e.g. kenyér",
    products: "Products",
    purchases: "Purchases",
    summary: (purchases: number, products: number) =>
      `${purchases} ${purchases === 1 ? "purchase" : "purchases"} · ${products} ${products === 1 ? "product" : "products"}`,
    showingFirst: (n: number) => `Showing the first ${n}`,
    productLine: (n: number, price: string) => `${n}× · last ${price}`,
    noMatches: "No matches",
    noMatchesSubtitle: "Try another word or a wider date range.",
    startTitle: "Search your receipts",
    startSubtitle: "Type a product name. Accents and capitals don't matter.",
    recent: "Recent searches",
    filters: "Filters",
  },

  ranges: {
    all: "Any time",
    days30: "30 days",
    months3: "3 months",
    thisYear: "This year",
    lastYear: "Last year",
    custom: "Custom",
  },

  filters: {
    title: "Filters",
    dateRange: "Date range",
    from: "From",
    to: "To",
    anyDate: "Any",
    itemPrice: "Item price",
    min: "Min",
    max: "Max",
    apply: "Apply",
    clearAll: "Clear all",
  },

  receipts: {
    title: "Receipts",
    emptySubtitle: "Sync from the Overview tab to download them.",
    showingMonth: (month: string) => `Showing ${month}`,
    showAll: "Show all",
  },

  receipt: {
    title: "Receipt",
    paid: "Paid",
    discounts: (amount: string) => `Discounts: ${amount}`,
    itemsTab: "Items",
    originalTab: "Original",
    share: "Share",
    print: "Print / PDF",
    shareTitle: (date: string) => `Lidl receipt, ${date}`,
    noItems: "No items",
    noItemsSubtitle: "No line items could be read from this receipt.",
    noOriginal: "The printed receipt isn't available for this purchase.",
  },

  item: {
    title: "Price history",
    purchases: (n: number) => (n === 1 ? "1 purchase" : `${n} purchases`),
    latest: (price: string) => `latest ${price}`,
    min: "Min",
    avg: "Avg",
    max: "Max",
    purchasesHeading: "Purchases",
    noHistory: "No price history",
  },

  settings: {
    title: "Settings",
    language: "Language",
    languageAuto: "Automatic",
    moreSync: "More sync options",
    moreSyncSubtitle:
      "Full re-sync re-downloads and re-parses everything. “Sync since” fetches only receipts on or after a date.",
    fullResync: "Full re-sync",
    fullResyncConfirm: "Re-download and re-parse every receipt? This can take a while.",
    resync: "Re-sync",
    syncSince: "Sync since",
    region: "Account region",
    regionSubtitle: "Country is the 2-letter Lidl code (e.g. HU). Language e.g. hu-HU.",
    country: "Country",
    languageCode: "Language code",
    saveRegion: "Save region",
    invalidCountry: "Invalid country",
    invalidCountryMessage: "Use the 2-letter Lidl country code, e.g. HU.",
    invalidLanguage: "Invalid language",
    invalidLanguageMessage: "Enter a language code, e.g. hu-HU.",
    saved: "Saved",
    savedMessage: "Country and language updated.",
    storedData: "Stored data",
    storedDataLine: (receipts: number, items: number) =>
      `${receipts} receipts · ${items} items, stored only on this device.`,
    signOut: "Sign out",
    signOutQuestion: "Keep the downloaded receipts on this device?",
    signOutAndWipe: "Sign out & wipe",
    footer: (version: string) => `Lidl Receipts v${version} · Unofficial. Not affiliated with Lidl.`,
  },

  login: {
    tagline: "Sync, browse and search your Lidl Plus receipts — all on your device.",
    signIn: "Sign in with Lidl Plus",
    signInTitle: "Sign in",
    disclaimer:
      "Unofficial app. It talks directly to Lidl Plus using your own account and stores everything locally. Nothing is sent anywhere else.",
  },

  errors: {
    title: "Something broke",
    subtitle: "The app hit an unexpected error. Your downloaded receipts are safe on this device.",
    tryAgain: "Try again",
  },
};

export type Strings = typeof en;

export const hu: Strings = {
  tabs: { dashboard: "Áttekintés", search: "Keresés", receipts: "Blokkok", settings: "Beállítások" },

  common: {
    retry: "Újra",
    cancel: "Mégse",
    seeAll: "Összes",
    clear: "Törlés",
    items: (n) => `${n} tétel`,
    receipts: (n) => `${n} blokk`,
  },

  sync: {
    now: "Szinkronizálás",
    running: "Szinkronizálás…",
    starting: "Indítás…",
    cancel: "Leállítás",
    lastSynced: (when) => `Utolsó szinkron: ${when}`,
    progress: (fetched, skipped, page) => `${fetched} új · ${skipped} meglévő · ${page}. oldal`,
    never: "még soha",
    justNow: "épp most",
    minutesAgo: (n) => `${n} perce`,
    hoursAgo: (n) => `${n} órája`,
    daysAgo: (n) => `${n} napja`,
    onDate: (date) => date,
  },

  dashboard: {
    title: "Áttekintés",
    thisMonth: "Ebben a hónapban",
    sameDaysLastMonth: (amount) => `múlt hónapban eddig: ${amount}`,
    monthlyAverage: "Havi átlag",
    lastMonths: (n) => `utolsó ${n} teljes hónap`,
    monthlySpend: "Havi költés",
    topProducts: "Leggyakrabban vett · utolsó 3 hónap",
    recentReceipts: "Legutóbbi blokkok",
    emptyTitle: "Még nincs blokk",
    emptySubtitle: "Koppints a Szinkronizálásra a Lidl Plus blokkjaid letöltéséhez.",
  },

  search: {
    title: "Keresés",
    placeholder: "Termék keresése, pl. kenyér",
    products: "Termékek",
    purchases: "Vásárlások",
    summary: (purchases, products) => `${purchases} vásárlás · ${products} termék`,
    showingFirst: (n) => `Az első ${n} látható`,
    productLine: (n, price) => `${n}× · legutóbb ${price}`,
    noMatches: "Nincs találat",
    noMatchesSubtitle: "Próbálj másik szót vagy tágabb időszakot.",
    startTitle: "Keress a blokkjaidban",
    startSubtitle: "Írd be egy termék nevét. Az ékezet és a kisbetű-nagybetű nem számít.",
    recent: "Legutóbbi keresések",
    filters: "Szűrők",
  },

  ranges: {
    all: "Bármikor",
    days30: "30 nap",
    months3: "3 hónap",
    thisYear: "Idén",
    lastYear: "Tavaly",
    custom: "Egyéni",
  },

  filters: {
    title: "Szűrők",
    dateRange: "Időszak",
    from: "Ettől",
    to: "Eddig",
    anyDate: "Bármikor",
    itemPrice: "Tétel ára",
    min: "Min.",
    max: "Max.",
    apply: "Alkalmaz",
    clearAll: "Összes törlése",
  },

  receipts: {
    title: "Blokkok",
    emptySubtitle: "Az Áttekintés fülön szinkronizálva letöltheted őket.",
    showingMonth: (month) => `Csak: ${month}`,
    showAll: "Mind",
  },

  receipt: {
    title: "Blokk",
    paid: "Fizetve",
    discounts: (amount) => `Kedvezmény: ${amount}`,
    itemsTab: "Tételek",
    originalTab: "Eredeti",
    share: "Megosztás",
    print: "Nyomtatás / PDF",
    shareTitle: (date) => `Lidl blokk, ${date}`,
    noItems: "Nincs tétel",
    noItemsSubtitle: "Erről a blokkról nem sikerült tételeket kiolvasni.",
    noOriginal: "Ehhez a vásárláshoz nem érhető el az eredeti blokk.",
  },

  item: {
    title: "Ártörténet",
    purchases: (n) => `${n} vásárlás`,
    latest: (price) => `legutóbb ${price}`,
    min: "Min.",
    avg: "Átlag",
    max: "Max.",
    purchasesHeading: "Vásárlások",
    noHistory: "Nincs ártörténet",
  },

  settings: {
    title: "Beállítások",
    language: "Nyelv",
    languageAuto: "Automatikus",
    moreSync: "További szinkronizálás",
    moreSyncSubtitle:
      "A teljes újraszinkronizálás mindent újra letölt és feldolgoz. A „Szinkron dátumtól” csak az adott naptól kezdődő blokkokat tölti le.",
    fullResync: "Teljes újraszinkronizálás",
    fullResyncConfirm: "Minden blokkot újra letöltesz és feldolgozol? Ez eltarthat egy ideig.",
    resync: "Újraszinkronizálás",
    syncSince: "Szinkron dátumtól",
    region: "Fiók régiója",
    regionSubtitle: "Az ország a kétbetűs Lidl-kód (pl. HU), a nyelv pl. hu-HU.",
    country: "Ország",
    languageCode: "Nyelvkód",
    saveRegion: "Régió mentése",
    invalidCountry: "Érvénytelen ország",
    invalidCountryMessage: "Add meg a kétbetűs Lidl országkódot, pl. HU.",
    invalidLanguage: "Érvénytelen nyelv",
    invalidLanguageMessage: "Adj meg egy nyelvkódot, pl. hu-HU.",
    saved: "Mentve",
    savedMessage: "Ország és nyelv frissítve.",
    storedData: "Tárolt adatok",
    storedDataLine: (receipts, items) => `${receipts} blokk · ${items} tétel, csak ezen az eszközön tárolva.`,
    signOut: "Kijelentkezés",
    signOutQuestion: "Megtartod a letöltött blokkokat ezen az eszközön?",
    signOutAndWipe: "Kijelentkezés és törlés",
    footer: (version) => `Lidl Receipts v${version} · Nem hivatalos, nem kapcsolódik a Lidlhez.`,
  },

  login: {
    tagline: "Szinkronizáld, böngészd és keresd a Lidl Plus blokkjaidat — mindezt a telefonodon.",
    signIn: "Bejelentkezés Lidl Plus fiókkal",
    signInTitle: "Bejelentkezés",
    disclaimer:
      "Nem hivatalos alkalmazás. Közvetlenül a Lidl Plusszal kommunikál a saját fiókoddal, és mindent helyben tárol. Semmit nem küld máshová.",
  },

  errors: {
    title: "Hiba történt",
    subtitle: "Váratlan hiba történt az alkalmazásban. A letöltött blokkjaid biztonságban vannak ezen az eszközön.",
    tryAgain: "Újrapróbálás",
  },
};

export const STRINGS: Record<Lang, Strings> = { en, hu };
