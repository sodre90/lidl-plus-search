import { useI18n } from "../i18n";

export interface FilterState {
  from: string;
  to: string;
  min: string;
  max: string;
}

export const emptyFilters: FilterState = { from: "", to: "", min: "", max: "" };

export function activeFilterCount(f: FilterState): number {
  return [f.from, f.to, f.min, f.max].filter(Boolean).length;
}

interface Props {
  value: FilterState;
  onChange: (f: FilterState) => void;
  onReset: () => void;
}

export function Filters({ value, onChange, onReset }: Props) {
  const { t } = useI18n();
  const set = (k: keyof FilterState) => (e: React.ChangeEvent<HTMLInputElement>) =>
    onChange({ ...value, [k]: e.target.value });

  return (
    <div className="filters">
      <label>
        {t.filters.from}
        <input type="date" value={value.from} max={value.to || undefined} onChange={set("from")} />
      </label>
      <label>
        {t.filters.to}
        <input type="date" value={value.to} min={value.from || undefined} onChange={set("to")} />
      </label>
      <label>
        {t.filters.min}
        <input type="number" min="0" step="any" placeholder="0" value={value.min} onChange={set("min")} />
      </label>
      <label>
        {t.filters.max}
        <input type="number" min="0" step="any" placeholder="∞" value={value.max} onChange={set("max")} />
      </label>
      <button className="ghost-btn" onClick={onReset}>
        {t.filters.reset}
      </button>
    </div>
  );
}
