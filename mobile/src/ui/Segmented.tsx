// A two-or-three-way switch, e.g. Products | Purchases.

import { Pressable, View } from "react-native";
import { Txt } from "./Text";
import { radius, spacing, useTheme } from "./theme";
import { tapFeedback } from "../haptics";

export function Segmented<K extends string>({
  options,
  value,
  onChange,
}: {
  options: { key: K; label: string }[];
  value: K;
  onChange: (key: K) => void;
}) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityRole="tablist"
      style={{ flexDirection: "row", backgroundColor: colors.chartTrack, borderRadius: radius.md, padding: 3 }}
    >
      {options.map((o) => {
        const selected = o.key === value;
        return (
          <Pressable
            key={o.key}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => {
              if (selected) return;
              tapFeedback();
              onChange(o.key);
            }}
            style={{
              flex: 1,
              alignItems: "center",
              paddingVertical: spacing.sm,
              borderRadius: radius.sm,
              backgroundColor: selected ? colors.card : "transparent",
            }}
          >
            <Txt style={{ fontWeight: selected ? "700" : "500", fontSize: 14 }} color={selected ? colors.text : colors.subtext}>
              {o.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}
