// One receipt: where and when, what was paid, and either its line items or the
// receipt exactly as Lidl printed it, which can be shared or printed / saved
// as PDF (e.g. as proof of purchase for a warranty claim).

import { useState } from "react";
import { FlatList, Platform, Pressable, ScrollView, Share, View } from "react-native";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as Print from "expo-print";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Card } from "../../src/ui/Card";
import { Txt } from "../../src/ui/Text";
import { ItemRow } from "../../src/ui/rows";
import { Segmented } from "../../src/ui/Segmented";
import { EmptyState, ErrorView } from "../../src/ui/States";
import { SkeletonRows } from "../../src/ui/Skeleton";
import { spacing, useTheme } from "../../src/ui/theme";
import { formatDate, formatDayTime, formatMoney } from "../../src/format";
import { useI18n } from "../../src/i18n/I18nContext";
import { useReceiptInfo, useReceiptItems } from "../../src/hooks/queries";
import type { ReceiptInfo } from "../../src/lidl/types";

type View_ = "items" | "original";

const MONO_FONT = Platform.select({ ios: "Menlo", default: "monospace" });

function escapeHTML(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function printableHTML(info: ReceiptInfo): string {
  return `<html><head><meta charset="utf-8"></head><body style="margin:24px">
<pre style="font:11pt Menlo,Consolas,monospace;line-height:1.35">${escapeHTML(info.printedText)}</pre>
</body></html>`;
}

export default function ReceiptDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const { t, lang } = useI18n();
  const insets = useSafeAreaInsets();
  const info = useReceiptInfo(id);
  const items = useReceiptItems(id);
  const [view, setView] = useState<View_>("items");

  const receipt = info.data;
  const rows = items.data ?? [];
  const itemSum = rows.reduce((s, it) => s + it.totalPrice, 0);
  const discount = receipt ? itemSum - receipt.totalAmount : 0;
  const hasOriginal = !!receipt?.printedText;

  const share = () => {
    if (!receipt) return;
    const title = t.receipt.shareTitle(formatDate(receipt.date, lang));
    void Share.share({ title, message: hasOriginal ? receipt.printedText : title });
  };
  const print = () => {
    if (receipt && hasOriginal) Print.printAsync({ html: printableHTML(receipt) }).catch(() => {});
  };

  const headerActions = () =>
    receipt ? (
      <View style={{ flexDirection: "row", gap: spacing.lg }}>
        {hasOriginal ? (
          <Pressable onPress={print} hitSlop={10} accessibilityRole="button" accessibilityLabel={t.receipt.print}>
            <Ionicons name="print-outline" size={22} color={colors.primary} />
          </Pressable>
        ) : null}
        <Pressable onPress={share} hitSlop={10} accessibilityRole="button" accessibilityLabel={t.receipt.share}>
          <Ionicons name={Platform.OS === "ios" ? "share-outline" : "share-social-outline"} size={22} color={colors.primary} />
        </Pressable>
      </View>
    ) : null;

  const header = receipt ? (
    <View style={{ gap: spacing.md, marginBottom: spacing.md }}>
      <Card style={{ gap: spacing.xs }}>
        {receipt.store ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.xs }}>
            <Ionicons name="storefront-outline" size={16} color={colors.primary} />
            <Txt style={{ fontWeight: "700" }} numberOfLines={1}>
              {receipt.store}
            </Txt>
          </View>
        ) : null}
        <Txt variant="muted">{formatDayTime(receipt.date, lang)}</Txt>
        <Txt variant="caption" style={{ marginTop: spacing.sm }}>
          {t.receipt.paid}
        </Txt>
        <Txt variant="title">{formatMoney(receipt.totalAmount, receipt.currency)}</Txt>
        <Txt variant="muted">
          {t.common.items(rows.length)}
          {discount >= 1 ? ` · ${t.receipt.discounts(formatMoney(-discount, receipt.currency))}` : ""}
        </Txt>
      </Card>
      <Segmented
        options={[
          { key: "items", label: t.receipt.itemsTab },
          { key: "original", label: t.receipt.originalTab },
        ]}
        value={view}
        onChange={setView}
      />
    </View>
  ) : null;

  const original = hasOriginal ? (
    <Card style={{ paddingHorizontal: 0 }}>
      <ScrollView horizontal contentContainerStyle={{ paddingHorizontal: spacing.lg }}>
        <Txt
          selectable
          maxFontSizeMultiplier={1.3}
          style={{ fontFamily: MONO_FONT, fontSize: 12, lineHeight: 17 }}
          accessibilityLabel={t.receipt.originalTab}
        >
          {receipt?.printedText}
        </Txt>
      </ScrollView>
    </Card>
  ) : (
    <EmptyState icon="document-outline" title={t.receipt.originalTab} subtitle={t.receipt.noOriginal} />
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen
        options={{ title: receipt ? formatDate(receipt.date, lang) : t.receipt.title, headerRight: headerActions }}
      />
      <FlatList
        data={view === "items" ? rows : []}
        keyExtractor={(_it, i) => String(i)}
        contentContainerStyle={{
          padding: spacing.lg,
          gap: spacing.sm,
          paddingBottom: insets.bottom + spacing.xl,
        }}
        ListHeaderComponent={header}
        renderItem={({ item }) => (
          <ItemRow
            item={item}
            inReceipt
            onPress={() => router.push({ pathname: "/item/[name]", params: { name: item.name } })}
          />
        )}
        ListEmptyComponent={
          (info.loading && !info.data) || (items.loading && !items.data) ? (
            <SkeletonRows />
          ) : info.error || items.error ? (
            <ErrorView message={(info.error ?? items.error) as string} onRetry={info.reload} />
          ) : view === "original" ? (
            original
          ) : (
            <EmptyState icon="document-outline" title={t.receipt.noItems} subtitle={t.receipt.noItemsSubtitle} />
          )
        }
      />
    </View>
  );
}
