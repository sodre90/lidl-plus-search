// A bottom-sheet-style modal for search filters: a date range with native date
// pickers, and an item price range.

import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, TextInput, View } from "react-native";
import { Txt } from "./Text";
import { Button } from "./Button";
import { DateField } from "./DateField";
import { radius, spacing, useTheme } from "./theme";
import { useI18n } from "../i18n/I18nContext";

export interface Filters {
  from?: string;
  to?: string;
  min?: number;
  max?: number;
}

/** Parse a price field, ignoring blanks and anything that is not a number. */
function positiveNumber(input: string): number | undefined {
  const n = Number(input.trim().replace(",", "."));
  return input.trim() && Number.isFinite(n) && n > 0 ? n : undefined;
}

export function activeFilterCount(f: Filters): number {
  return [f.from, f.to, f.min, f.max].filter((v) => v !== undefined && v !== "" && v !== null).length;
}

export function FilterSheet({
  visible,
  initial,
  onApply,
  onClose,
}: {
  visible: boolean;
  initial: Filters;
  onApply: (f: Filters) => void;
  onClose: () => void;
}) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const [from, setFrom] = useState(initial.from);
  const [to, setTo] = useState(initial.to);
  const [min, setMin] = useState(initial.min != null ? String(initial.min) : "");
  const [max, setMax] = useState(initial.max != null ? String(initial.max) : "");

  useEffect(() => {
    if (!visible) return;
    setFrom(initial.from);
    setTo(initial.to);
    setMin(initial.min != null ? String(initial.min) : "");
    setMax(initial.max != null ? String(initial.max) : "");
  }, [visible, initial.from, initial.to, initial.min, initial.max]);

  const field = {
    flex: 1,
    backgroundColor: colors.bg,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    color: colors.text,
    fontSize: 15,
  } as const;

  const apply = () => {
    const [start, end] = from && to && from > to ? [to, from] : [from, to];
    onApply({ from: start, to: end, min: positiveNumber(min), max: positiveNumber(max) });
    onClose();
  };

  const clear = () => {
    onApply({});
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <Pressable style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.4)" }} onPress={onClose} />
        <View
          style={{
            backgroundColor: colors.card,
            borderTopLeftRadius: radius.lg,
            borderTopRightRadius: radius.lg,
            maxHeight: "85%",
          }}
        >
          <ScrollView
            contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md }}
            keyboardShouldPersistTaps="handled"
          >
            <Txt variant="heading">{t.filters.title}</Txt>

            <Txt variant="muted">{t.filters.dateRange}</Txt>
            <View style={{ flexDirection: "row", gap: spacing.md, alignItems: "flex-start" }}>
              <DateField label={t.filters.from} value={from} onChange={setFrom} placeholder={t.filters.anyDate} />
              <DateField label={t.filters.to} value={to} onChange={setTo} placeholder={t.filters.anyDate} />
            </View>

            <Txt variant="muted">{t.filters.itemPrice}</Txt>
            <View style={{ flexDirection: "row", gap: spacing.md }}>
              <TextInput
                style={field}
                placeholder={t.filters.min}
                placeholderTextColor={colors.subtext}
                value={min}
                onChangeText={setMin}
                keyboardType="decimal-pad"
              />
              <TextInput
                style={field}
                placeholder={t.filters.max}
                placeholderTextColor={colors.subtext}
                value={max}
                onChangeText={setMax}
                keyboardType="decimal-pad"
              />
            </View>

            <View style={{ flexDirection: "row", gap: spacing.md, marginTop: spacing.sm }}>
              <View style={{ flex: 1 }}>
                <Button title={t.filters.clearAll} variant="outline" onPress={clear} />
              </View>
              <View style={{ flex: 1 }}>
                <Button title={t.filters.apply} onPress={apply} />
              </View>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
