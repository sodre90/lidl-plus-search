import { Ionicons } from "@expo/vector-icons";
import { Card } from "./Card";
import { Txt } from "./Text";
import { spacing, useTheme } from "./theme";

/** A compact stat tile: icon + label + value, with an optional detail line. */
export function SummaryCard({
  icon,
  value,
  label,
  detail,
  badge,
  badgeColor,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  value: string;
  label: string;
  detail?: string;
  badge?: string;
  badgeColor?: string;
}) {
  const { colors } = useTheme();
  return (
    <Card style={{ flex: 1, gap: spacing.xs, minWidth: 140 }}>
      <Ionicons name={icon} size={20} color={colors.primary} />
      <Txt variant="muted">{label}</Txt>
      <Txt variant="heading" numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Txt>
      {badge ? (
        <Txt variant="caption" color={badgeColor} style={{ fontWeight: "700" }}>
          {badge}
        </Txt>
      ) : null}
      {detail ? <Txt variant="caption">{detail}</Txt> : null}
    </Card>
  );
}
