import type { Stats } from "../api";
import { useTheme } from "../hooks";
import { useI18n, type LangPreference } from "../i18n";
import { SyncButton } from "./SyncButton";

const THEME_ICON = { auto: "◐", light: "☀", dark: "☾" } as const;

export function Header({ stats, onSynced }: { stats: Stats | null; onSynced: () => void }) {
  const [theme, cycleTheme] = useTheme();
  const { t, preference, setPreference } = useI18n();
  return (
    <header className="topbar">
      <div className="brand">
        <span className="logo" aria-hidden="true">
          <span className="sq sq-blue" />
          <span className="sq sq-yellow" />
          <span className="sq sq-red" />
        </span>
        <div className="brand-text">
          <h1>lidlsearch</h1>
          <p className="tagline">{t.tagline}</p>
        </div>
      </div>
      <div className="topbar-right">
        {stats && (
          <span className="stats" title={t.statsTitle}>
            {t.stats(stats.receipts, stats.items)}
          </span>
        )}
        <SyncButton onSynced={onSynced} />
        <select
          className="lang-select"
          value={preference}
          onChange={(e) => setPreference(e.target.value as LangPreference)}
          aria-label={t.language}
          title={t.language}
        >
          <option value="auto">Auto</option>
          <option value="hu">Magyar</option>
          <option value="en">English</option>
        </select>
        <button className="icon-btn" onClick={cycleTheme} title={t.theme(theme)} aria-label={t.theme(theme)}>
          {THEME_ICON[theme]}
        </button>
      </div>
    </header>
  );
}
