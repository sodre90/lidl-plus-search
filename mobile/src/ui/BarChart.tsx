// A simple, dependency-free bar chart (horizontally scrollable, opening at the
// most recent bar). Tapping a bar selects it and shows its value above the
// chart, with an optional link to drill into it.

import { useRef, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Txt } from "./Text";
import { radius, spacing, useTheme } from "./theme";
import { formatMoney } from "../format";
import { tapFeedback } from "../haptics";

export interface BarDatum {
  label: string; // axis label (e.g. "May")
  value: number;
  caption?: string; // optional secondary line for the selected readout
}

export function BarChart({
  data,
  currency,
  height = 150,
  openLabel,
  onOpen,
}: {
  data: BarDatum[];
  currency: string;
  height?: number;
  openLabel?: string;
  onOpen?: (index: number) => void;
}) {
  const { colors } = useTheme();
  const [sel, setSel] = useState<number | null>(null);
  const scroller = useRef<ScrollView>(null);

  if (data.length === 0) return null;
  const max = Math.max(1, ...data.map((d) => d.value));
  const activeIndex = sel ?? data.length - 1;
  const active = data[activeIndex];

  return (
    <View>
      <View style={{ flexDirection: "row", alignItems: "flex-end", gap: spacing.sm }}>
        <View style={{ flex: 1 }}>
          <Txt variant="title" style={{ fontSize: 24 }}>
            {formatMoney(active.value, currency)}
          </Txt>
          <Txt variant="muted">{active.caption ?? active.label}</Txt>
        </View>
        {onOpen && openLabel && active.value > 0 ? (
          <Pressable
            onPress={() => onOpen(activeIndex)}
            accessibilityRole="link"
            hitSlop={8}
            style={{ flexDirection: "row", alignItems: "center", gap: 2, paddingVertical: spacing.xs }}
          >
            <Txt style={{ fontWeight: "700", fontSize: 14 }} color={colors.primary}>
              {openLabel}
            </Txt>
            <Ionicons name="chevron-forward" size={16} color={colors.primary} />
          </Pressable>
        ) : null}
      </View>

      <ScrollView
        ref={scroller}
        horizontal
        showsHorizontalScrollIndicator={false}
        onContentSizeChange={() => {
          if (sel === null) scroller.current?.scrollToEnd({ animated: false });
        }}
        contentContainerStyle={{ gap: spacing.sm, paddingTop: spacing.md, alignItems: "flex-end" }}
      >
        {data.map((d, i) => {
          const h = Math.max(4, (d.value / max) * height);
          const isActive = activeIndex === i;
          return (
            <Pressable
              key={`${d.label}-${i}`}
              onPress={() => {
                tapFeedback();
                setSel(i);
              }}
              accessibilityRole="button"
              accessibilityLabel={`${d.caption ?? d.label}: ${formatMoney(d.value, currency)}`}
              style={{ alignItems: "center", width: 36 }}
            >
              <View
                style={{
                  width: 22,
                  height: h,
                  borderRadius: radius.sm,
                  backgroundColor: isActive ? colors.primary : colors.chartTrack,
                }}
              />
              <Txt variant="caption" style={{ marginTop: spacing.xs }} numberOfLines={1}>
                {d.label}
              </Txt>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
