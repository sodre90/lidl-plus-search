// Price history for one product: a unit-price line chart plus every purchase
// (tap one for its receipt).

import { useMemo } from "react";
import { FlatList, Pressable, View } from "react-native";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Card } from "../../src/ui/Card";
import { Txt } from "../../src/ui/Text";
import { LineChart } from "../../src/ui/LineChart";
import { EmptyState } from "../../src/ui/States";
import { SkeletonRows } from "../../src/ui/Skeleton";
import { radius, spacing, useTheme } from "../../src/ui/theme";
import { formatDate, formatMoney } from "../../src/format";
import { useI18n } from "../../src/i18n/I18nContext";
import { usePriceHistory } from "../../src/hooks/queries";

export default function ItemHistoryScreen() {
  const { name } = useLocalSearchParams<{ name: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const { t, lang } = useI18n();
  const insets = useSafeAreaInsets();
  const { data, loading } = usePriceHistory(name);

  const points = data ?? [];
  const currency = points[0]?.currency ?? "";

  const summary = useMemo(() => {
    const prices = points.map((p) => p.unitPrice).filter((p) => p > 0);
    if (prices.length === 0) return null;
    const mean = prices.reduce((s, p) => s + p, 0) / prices.length;
    return {
      min: Math.min(...prices),
      max: Math.max(...prices),
      avg: prices.every(Number.isInteger) ? Math.round(mean) : mean,
      latest: points[points.length - 1].unitPrice,
    };
  }, [points]);

  const chartData = useMemo(
    () => points.map((p) => ({ value: p.unitPrice, label: formatDate(p.date, lang) })),
    [points, lang],
  );
  const newestFirst = useMemo(() => [...points].reverse(), [points]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen options={{ title: t.item.title }} />
      <FlatList
        data={newestFirst}
        keyExtractor={(p, i) => `${p.receiptId}-${i}`}
        contentContainerStyle={{
          padding: spacing.lg,
          gap: spacing.sm,
          paddingBottom: insets.bottom + spacing.xl,
        }}
        ListHeaderComponent={
          points.length > 0 ? (
            <View style={{ gap: spacing.md, marginBottom: spacing.md }}>
              <Card style={{ gap: spacing.sm }}>
                <Txt variant="heading" numberOfLines={2}>
                  {name}
                </Txt>
                <Txt variant="muted">
                  {t.item.purchases(points.length)}
                  {summary ? ` · ${t.item.latest(formatMoney(summary.latest, currency))}` : ""}
                </Txt>
                <View style={{ marginTop: spacing.sm }}>
                  <LineChart data={chartData} currency={currency} />
                </View>
                {summary ? (
                  <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: spacing.sm }}>
                    <Stat label={t.item.min} value={formatMoney(summary.min, currency)} />
                    <Stat label={t.item.avg} value={formatMoney(summary.avg, currency)} />
                    <Stat label={t.item.max} value={formatMoney(summary.max, currency)} />
                  </View>
                ) : null}
              </Card>
              <Txt variant="heading">{t.item.purchasesHeading}</Txt>
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push({ pathname: "/receipt/[id]", params: { id: item.receiptId } })}
            accessibilityRole="button"
            style={({ pressed }) => ({
              flexDirection: "row",
              alignItems: "center",
              gap: spacing.md,
              backgroundColor: colors.card,
              borderRadius: radius.md,
              borderWidth: 1,
              borderColor: colors.border,
              padding: spacing.md,
              opacity: pressed ? 0.85 : 1,
            })}
          >
            <View style={{ flex: 1, gap: 2 }}>
              <Txt style={{ fontWeight: "600" }}>{formatDate(item.date, lang)}</Txt>
              {item.store ? (
                <Txt variant="caption" numberOfLines={1}>
                  {item.store}
                </Txt>
              ) : null}
            </View>
            <Txt style={{ fontWeight: "700" }}>{formatMoney(item.unitPrice, currency)}</Txt>
            <Ionicons name="chevron-forward" size={16} color={colors.subtext} />
          </Pressable>
        )}
        ListEmptyComponent={
          loading ? <SkeletonRows /> : <EmptyState icon="trending-up-outline" title={t.item.noHistory} />
        }
      />
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ alignItems: "center" }}>
      <Txt variant="caption">{label}</Txt>
      <Txt style={{ fontWeight: "700" }}>{value}</Txt>
    </View>
  );
}
