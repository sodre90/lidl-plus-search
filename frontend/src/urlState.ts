// The search and the receipt-month filter live in the page's query string, so
// a reload or a bookmark returns to the same view. (Query string, not paths:
// the Go server serves the app from "/" only.)

export type SearchView = "products" | "purchases";

export interface UrlState {
  q: string;
  view: SearchView;
  from: string;
  to: string;
  min: string;
  max: string;
  month: string;
}

export function readUrlState(): UrlState {
  const p = new URLSearchParams(window.location.search);
  return {
    q: p.get("q") ?? "",
    view: p.get("view") === "purchases" ? "purchases" : "products",
    from: p.get("from") ?? "",
    to: p.get("to") ?? "",
    min: p.get("min") ?? "",
    max: p.get("max") ?? "",
    month: p.get("month") ?? "",
  };
}

export function writeUrlState(s: UrlState): void {
  const p = new URLSearchParams();
  for (const [key, value] of Object.entries(s)) {
    if (value && !(key === "view" && value === "products")) p.set(key, value);
  }
  const query = p.toString();
  const url = query ? `?${query}` : window.location.pathname;
  if (url !== `${window.location.pathname}${window.location.search}` && url !== window.location.search) {
    window.history.replaceState(null, "", url);
  }
}
