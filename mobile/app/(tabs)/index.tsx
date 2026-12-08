// Overview: sync status, this month against the same days of last month, the
// monthly average, spending by month (tap through to a month's receipts), the
// most bought products and the latest receipts.

import { useMemo } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import { Screen } from "../../src/ui/Screen";
import { Txt } from "../../src/ui/Text";
import { Card } from "../../src/ui/Card";
import { SummaryCard } from "../../src/ui/SummaryCard";
import { BarChart } from "../../src/ui/BarChart";
import { SyncBar } from "../../src/ui/SyncBar";
import { ProductRow, ReceiptListRow } from "../../src/ui/rows";
import { EmptyState } from "../../src/ui/States";
import { SkeletonRows } from "../../src/ui/Skeleton";
import { spacing, useTheme } from "../../src/ui/theme";
import { fillMonthGaps, formatChange, formatMoney, formatMonth, shortMonth } from "../../src/format";
import { monthToDate, monthlyAverage, rangeFor, sameDaysLastMonth } from "../../src/dates";
import { useI18n } from "../../src/i18n/I18nContext";
import { useMonthly, useReceipts, useSpend, useStats, useTopProducts } from "../../src/hooks/queries";

const TOP_PRODUCTS = 5;

export default function DashboardScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { t, lang } = useI18n();
  const stats = useStats();
  const monthly = useMonthly();
  const recent = useReceipts({ limit: 5 });
  const thisMonth = useSpend(monthToDate());
  const lastMonth = useSpend(sameDaysLastMonth());
  const top = useTopProducts(rangeFor("months3").from ?? "", TOP_PRODUCTS);

  const months = monthly.data?.months ?? [];
  const currency = monthly.data?.currency ?? "";

  const filledMonths = useMemo(() => fillMonthGaps(months, (month) => ({ month, total: 0, count: 0 })), [months]);
  const barData = useMemo(
    () =>
      filledMonths.map((m) => ({
        label: shortMonth(m.month, lang),
        value: m.total,
        caption: `${formatMonth(m.month, lang)} · ${t.common.receipts(m.count)}`,
      })),
    [filledMonths, lang, t],
  );
  const average = useMemo(() => monthlyAverage(months), [months]);

  const reloadAll = () => {
    stats.reload();
    monthly.reload();
    recent.reload();
    thisMonth.reload();
    lastMonth.reload();
    top.reload();
  };

  const openReceipt = (id: string) => router.push({ pathname: "/receipt/[id]", params: { id } });
  const empty = (stats.data?.receipts ?? 0) === 0 && !stats.loading;
  const mtd = thisMonth.data?.total ?? 0;
  const before = lastMonth.data?.total ?? 0;
  const change = formatChange(mtd, before);

  return (
    <Screen scroll refreshing={false} onRefresh={reloadAll}>
      <Txt variant="title">{t.dashboard.title}</Txt>

      <SyncBar compact />

      {empty ? (
        <Card>
          <EmptyState icon="cloud-download-outline" title={t.dashboard.emptyTitle} subtitle={t.dashboard.emptySubtitle} />
        </Card>
      ) : (
        <>
          <View style={{ flexDirection: "row", gap: spacing.md }}>
            <SummaryCard
              icon="calendar-outline"
              label={t.dashboard.thisMonth}
              value={formatMoney(mtd, currency)}
              badge={change ?? undefined}
              badgeColor={mtd > before ? colors.danger : colors.success}
              detail={t.dashboard.sameDaysLastMonth(formatMoney(before, currency))}
            />
            <SummaryCard
              icon="stats-chart-outline"
              label={t.dashboard.monthlyAverage}
              value={average ? formatMoney(Math.round(average.average), currency) : "–"}
              detail={average ? t.dashboard.lastMonths(average.months) : undefined}
            />
          </View>

          {barData.length > 0 ? (
            <Card style={{ gap: spacing.xs }}>
              <Txt variant="muted">{t.dashboard.monthlySpend}</Txt>
              <BarChart
                data={barData}
                currency={currency}
                openLabel={t.receipts.title}
                onOpen={(i) => router.navigate({ pathname: "/receipts", params: { month: filledMonths[i].month } })}
              />
            </Card>
          ) : null}

          {(top.data ?? []).length > 0 ? (
            <View style={{ gap: spacing.sm }}>
              <Txt variant="heading">{t.dashboard.topProducts}</Txt>
              {(top.data ?? []).map((p) => (
                <ProductRow
                  key={p.name}
                  product={p}
                  onPress={() => router.push({ pathname: "/item/[name]", params: { name: p.name } })}
                />
              ))}
            </View>
          ) : null}

          <View style={{ gap: spacing.sm }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Txt variant="heading">{t.dashboard.recentReceipts}</Txt>
              <Txt
                style={{ fontWeight: "600" }}
                color={colors.primary}
                onPress={() => router.navigate("/receipts")}
                accessibilityRole="link"
              >
                {t.common.seeAll}
              </Txt>
            </View>
            {recent.loading && !recent.data ? (
              <SkeletonRows count={3} />
            ) : (
              (recent.data ?? []).map((r) => <ReceiptListRow key={r.id} receipt={r} onPress={() => openReceipt(r.id)} />)
            )}
          </View>
        </>
      )}
    </Screen>
  );
}
