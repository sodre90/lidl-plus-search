import { RANGE_PRESETS, presetOf, rangeFor, type DateRange, type RangePreset } from "../dates";
import { useI18n } from "../i18n";

/** Quick date ranges; "Custom" opens the filter panel. */
export function RangeChips({
  range,
  onChange,
  onCustom,
}: {
  range: DateRange;
  onChange: (r: DateRange) => void;
  onCustom: () => void;
}) {
  const { t } = useI18n();
  const current = presetOf(range);
  const choose = (p: RangePreset) => onChange(rangeFor(p));
  return (
    <div className="chips" role="group">
      {RANGE_PRESETS.map((p) => (
        <button key={p} className={`chip-btn${current === p ? " selected" : ""}`} aria-pressed={current === p} onClick={() => choose(p)}>
          {t.ranges[p]}
        </button>
      ))}
      <button className={`chip-btn${current === "custom" ? " selected" : ""}`} aria-pressed={current === "custom"} onClick={onCustom}>
        {t.ranges.custom}…
      </button>
    </div>
  );
}
