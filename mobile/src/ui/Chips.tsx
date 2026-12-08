// A horizontally scrolling row of single-select chips (e.g. quick date ranges).

import { Pressable, ScrollView } from "react-native";
import { Txt } from "./Text";
import { radius, spacing, useTheme } from "./theme";
import { tapFeedback } from "../haptics";

export function Chips<K extends string>({
  options,
  value,
  onChange,
}: {
  options: { key: K; label: string }[];
  value: K | null;
  onChange: (key: K) => void;
}) {
  const { colors } = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ gap: spacing.sm }}
    >
      {options.map((o) => {
        const selected = o.key === value;
        return (
          <Pressable
            key={o.key}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => {
              tapFeedback();
              onChange(o.key);
            }}
            style={{
              paddingVertical: 6,
              paddingHorizontal: spacing.md,
              borderRadius: radius.pill,
              borderWidth: 1,
              borderColor: selected ? colors.primary : colors.border,
              backgroundColor: selected ? colors.primary : colors.card,
            }}
          >
            <Txt style={{ fontSize: 13, fontWeight: "600" }} color={selected ? colors.primaryText : colors.text}>
              {o.label}
            </Txt>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
