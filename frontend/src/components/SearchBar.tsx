import { useRef } from "react";
import { useSlashToFocus } from "../hooks";
import { useI18n } from "../i18n";

interface Props {
  value: string;
  onChange: (v: string) => void;
  filtersOpen: boolean;
  activeFilters: number;
  onToggleFilters: () => void;
}

export function SearchBar({ value, onChange, filtersOpen, activeFilters, onToggleFilters }: Props) {
  const { t } = useI18n();
  const input = useRef<HTMLInputElement>(null);
  useSlashToFocus(input);

  return (
    <section className="searchbar">
      <div className="search-input-wrap">
        <span className="search-icon" aria-hidden="true">
          ⌕
        </span>
        <input
          ref={input}
          id="q"
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={t.search.placeholder}
          aria-label={t.search.placeholder}
          autoComplete="off"
          autoFocus
        />
        {!value && (
          <kbd className="kbd-hint" title={t.search.shortcutHint}>
            /
          </kbd>
        )}
        <button className="ghost-btn" onClick={onToggleFilters} aria-expanded={filtersOpen}>
          {t.search.filters}
          {activeFilters > 0 && <span className="badge">{activeFilters}</span>}
        </button>
      </div>
    </section>
  );
}
