// The UI language: the device language by default (Hungarian or English), or
// the user's explicit choice from Settings, kept in the local DB's meta table.

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { getMeta, setMeta } from "../db/queries";
import { STRINGS, type Lang, type Strings } from "./strings";

export type LangPreference = Lang | "auto";

const META_UI_LANGUAGE = "ui_language";

interface I18n {
  t: Strings;
  lang: Lang;
  preference: LangPreference;
  setPreference: (p: LangPreference) => void;
}

// Only the device locale is read from Intl (Hermes has it on both platforms);
// all formatting stays Intl-free, see src/format.ts.
function deviceLang(): Lang {
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale.toLowerCase().startsWith("hu") ? "hu" : "en";
  } catch {
    return "en";
  }
}

function isPreference(v: string | null): v is LangPreference {
  return v === "auto" || v === "en" || v === "hu";
}

// The default lets screens outside the provider (the crash fallback) render.
const I18nContext = createContext<I18n>({
  t: STRINGS.en,
  lang: "en",
  preference: "auto",
  setPreference: () => {},
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const [preference, setPreferenceState] = useState<LangPreference | null>(null);

  useEffect(() => {
    getMeta(META_UI_LANGUAGE)
      .then((v) => setPreferenceState(isPreference(v) ? v : "auto"))
      .catch(() => setPreferenceState("auto"));
  }, []);

  const setPreference = useCallback((p: LangPreference) => {
    setPreferenceState(p);
    void setMeta(META_UI_LANGUAGE, p);
  }, []);

  const value = useMemo<I18n | null>(() => {
    if (preference === null) return null;
    const lang = preference === "auto" ? deviceLang() : preference;
    return { t: STRINGS[lang], lang, preference, setPreference };
  }, [preference, setPreference]);

  // Keep the splash screen up until the language is known, so nothing renders
  // in one language and then flips to the other.
  if (value === null) return null;
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  return useContext(I18nContext);
}
