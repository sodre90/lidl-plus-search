// A date input backed by the platform picker: Android's dialog, or an inline
// calendar that expands under the field on iOS. Values are local "YYYY-MM-DD".

import { useState } from "react";
import { Platform, Pressable, View } from "react-native";
import DateTimePicker, { DateTimePickerAndroid, type DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { Ionicons } from "@expo/vector-icons";
import { Txt } from "./Text";
import { radius, spacing, useTheme } from "./theme";
import { formatDate, localYmd } from "../format";
import { useI18n } from "../i18n/I18nContext";

function parseYmd(ymd: string): Date {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function DateField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value?: string;
  onChange: (value: string | undefined) => void;
  placeholder: string;
}) {
  const { colors, dark } = useTheme();
  const { lang } = useI18n();
  const [iosOpen, setIosOpen] = useState(false);
  const date = value ? parseYmd(value) : new Date();

  const pick = (event: DateTimePickerEvent, picked?: Date) => {
    setIosOpen(false);
    if (event.type === "set" && picked) onChange(localYmd(picked));
  };

  const open = () => {
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({ value: date, mode: "date", maximumDate: new Date(), onChange: pick });
    } else {
      setIosOpen((o) => !o);
    }
  };

  return (
    <View style={{ flex: 1, gap: spacing.xs }}>
      <Txt variant="caption">{label}</Txt>
      <Pressable
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value ? formatDate(value, lang) : placeholder}`}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: spacing.sm,
          backgroundColor: colors.bg,
          borderColor: iosOpen ? colors.primary : colors.border,
          borderWidth: 1,
          borderRadius: radius.md,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.sm + 2,
        }}
      >
        <Ionicons name="calendar-outline" size={16} color={colors.subtext} />
        <Txt style={{ flex: 1 }} color={value ? colors.text : colors.subtext} numberOfLines={1}>
          {value ? formatDate(value, lang) : placeholder}
        </Txt>
        {value ? (
          <Pressable onPress={() => onChange(undefined)} hitSlop={10} accessibilityLabel="Clear">
            <Ionicons name="close-circle" size={16} color={colors.subtext} />
          </Pressable>
        ) : null}
      </Pressable>
      {iosOpen ? (
        <DateTimePicker
          value={date}
          mode="date"
          display="inline"
          maximumDate={new Date()}
          themeVariant={dark ? "dark" : "light"}
          accentColor={colors.primary}
          locale={lang === "hu" ? "hu-HU" : "en-GB"}
          onChange={pick}
        />
      ) : null}
    </View>
  );
}
