// All receipts, newest first, under sticky month headers with each month's
// total. Opened from the Overview's chart, it shows just that month.

import { useMemo } from "react";
import { Pressable, RefreshControl, SectionList, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Txt } from "../../src/ui/Text";
import { ReceiptListRow } from "../../src/ui/rows";
import { EmptyState, ErrorView } from "../../src/ui/States";
import { SkeletonRows } from "../../src/ui/Skeleton";
import { radius, spacing, useTheme } from "../../src/ui/theme";
import { formatMoney, formatMonth } from "../../src/format";
import { useI18n } from "../../src/i18n/I18nContext";
import { useReceipts } from "../../src/hooks/queries";
import type { ReceiptRow } from "../../src/lidl/types";

interface MonthSection {
  month: string;
  total: number;
  currency: string;
  data: ReceiptRow[];
}

function byMonth(rows: ReceiptRow[]): MonthSection[] {
  const sections: MonthSection[] = [];
  for (const r of rows) {
    const month = r.date.slice(0, 7);
    const last = sections[sections.length - 1];
    if (last?.month === month) {
      last.data.push(r);
      last.total += r.totalAmount;
    } else {
      sections.push({ month, total: r.totalAmount, currency: r.currency, data: [r] });
    }
  }
  return sections;
}

export default function ReceiptsScreen() {
  const { colors } = useTheme();
  const { t, lang } = useI18n();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { month } = useLocalSearchParams<{ month?: string }>();
  const { data, loading, error, reload } = useReceipts({ month });

  const sections = useMemo(() => byMonth(data ?? []), [data]);

  const header = (
    <View style={{ gap: spacing.md, marginBottom: spacing.md }}>
      <Txt variant="title">{t.receipts.title}</Txt>
      {month ? (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: spacing.sm,
            backgroundColor: colors.card,
            borderColor: colors.primary,
            borderWidth: 1,
            borderRadius: radius.pill,
            paddingVertical: 6,
            paddingHorizontal: spacing.md,
            alignSelf: "flex-start",
          }}
        >
          <Ionicons name="funnel-outline" size={14} color={colors.primary} />
          <Txt style={{ fontWeight: "600", fontSize: 14 }}>{t.receipts.showingMonth(formatMonth(month, lang))}</Txt>
          <Pressable
            onPress={() => router.setParams({ month: undefined })}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={t.receipts.showAll}
          >
            <Ionicons name="close-circle" size={18} color={colors.subtext} />
          </Pressable>
        </View>
      ) : null}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <SectionList
        sections={sections}
        keyExtractor={(r) => r.id}
        stickySectionHeadersEnabled
        contentContainerStyle={{
          paddingHorizontal: spacing.lg,
          paddingTop: insets.top + spacing.lg,
          paddingBottom: insets.bottom + spacing.xl,
        }}
        ListHeaderComponent={header}
        renderSectionHeader={({ section }) => (
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "baseline",
              backgroundColor: colors.bg,
              paddingTop: spacing.md,
              paddingBottom: spacing.sm,
            }}
          >
            <Txt variant="heading">{formatMonth(section.month, lang)}</Txt>
            <Txt variant="muted">
              {t.common.receipts(section.data.length)} ·{" "}
              <Txt style={{ fontWeight: "700" }}>{formatMoney(section.total, section.currency)}</Txt>
            </Txt>
          </View>
        )}
        renderItem={({ item }) => (
          <View style={{ paddingBottom: spacing.sm }}>
            <ReceiptListRow
              receipt={item}
              onPress={() => router.push({ pathname: "/receipt/[id]", params: { id: item.id } })}
            />
          </View>
        )}
        ListEmptyComponent={
          loading ? (
            <SkeletonRows />
          ) : error ? (
            <ErrorView message={error} onRetry={reload} />
          ) : (
            <EmptyState icon="receipt-outline" title={t.dashboard.emptyTitle} subtitle={t.receipts.emptySubtitle} />
          )
        }
        refreshControl={<RefreshControl refreshing={false} onRefresh={reload} tintColor={colors.primary} />}
      />
    </View>
  );
}
