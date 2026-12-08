// The last few search terms, newest first, kept in the local DB's meta table.

import { useCallback, useEffect, useState } from "react";
import { getMeta, setMeta } from "./db/queries";
import { normalize } from "./lidl/normalize";

const META_RECENT_SEARCHES = "recent_searches";
const MAX_RECENT = 8;

function parse(json: string | null): string[] {
  try {
    const v = JSON.parse(json ?? "[]");
    return Array.isArray(v) ? v.filter((s): s is string => typeof s === "string") : [];
  } catch {
    return [];
  }
}

export function useRecentSearches(): { recent: string[]; remember: (q: string) => void; clear: () => void } {
  const [recent, setRecent] = useState<string[]>([]);

  useEffect(() => {
    getMeta(META_RECENT_SEARCHES)
      .then((v) => setRecent(parse(v)))
      .catch(() => {});
  }, []);

  const save = useCallback((next: string[]) => {
    setRecent(next);
    void setMeta(META_RECENT_SEARCHES, JSON.stringify(next));
  }, []);

  const remember = useCallback(
    (q: string) => {
      const term = q.trim();
      if (!term) return;
      setRecent((prev) => {
        const next = [term, ...prev.filter((p) => normalize(p) !== normalize(term))].slice(0, MAX_RECENT);
        void setMeta(META_RECENT_SEARCHES, JSON.stringify(next));
        return next;
      });
    },
    [],
  );

  return { recent, remember, clear: () => save([]) };
}
