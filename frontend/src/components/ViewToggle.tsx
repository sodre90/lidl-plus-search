import { useI18n } from "../i18n";
import type { SearchView } from "../urlState";

export function ViewToggle({ value, onChange }: { value: SearchView; onChange: (v: SearchView) => void }) {
  const { t } = useI18n();
  const options: { key: SearchView; label: string }[] = [
    { key: "products", label: t.search.products },
    { key: "purchases", label: t.search.purchases },
  ];
  return (
    <div className="segmented" role="tablist">
      {options.map((o) => (
        <button
          key={o.key}
          role="tab"
          aria-selected={value === o.key}
          className={value === o.key ? "selected" : ""}
          onClick={() => onChange(o.key)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
