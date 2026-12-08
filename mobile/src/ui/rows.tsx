// List-row components for items, products and receipts.

import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Txt } from "./Text";
import { radius, spacing, useTheme } from "./theme";
import { formatChange, formatDate, formatDayTime, formatMoney } from "../format";
import { useI18n } from "../i18n/I18nContext";
import type { Item, Product, ReceiptRow as ReceiptRowType } from "../lidl/types";

function RowShell({ onPress, children }: { onPress?: () => void; children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? "button" : undefined}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: colors.card,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        padding: spacing.md,
        gap: spacing.md,
        opacity: pressed ? 0.85 : 1,
      })}
    >
      {children}
      {onPress ? <Ionicons name="chevron-forward" size={16} color={colors.subtext} /> : null}
    </Pressable>
  );
}

/**
 * One purchased line item. Inside a receipt the date and store are implied, so
 * `inReceipt` shows the quantity breakdown instead.
 */
export function ItemRow({ item, onPress, inReceipt = false }: { item: Item; onPress?: () => void; inReceipt?: boolean }) {
  const { lang } = useI18n();
  const qtyLine =
    item.quantity && item.unitPrice && item.quantity !== 1
      ? `${trimNum(item.quantity)} × ${formatMoney(item.unitPrice, item.currency)}`
      : "";
  const where = [formatDate(item.date, lang), item.store].filter(Boolean).join(" · ");
  const caption = inReceipt ? qtyLine : [where, qtyLine].filter(Boolean).join(" · ");
  return (
    <RowShell onPress={onPress}>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt style={{ fontWeight: "600" }} numberOfLines={2}>
          {item.name}
        </Txt>
        {caption ? <Txt variant="caption">{caption}</Txt> : null}
      </View>
      <Txt style={{ fontWeight: "700" }}>{formatMoney(item.totalPrice, item.currency)}</Txt>
    </RowShell>
  );
}

/** A product with its purchase count, latest price and price trend. */
export function ProductRow({ product, onPress }: { product: Product; onPress: () => void }) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const change = product.purchases > 1 ? formatChange(product.lastPrice, product.firstPrice) : null;
  const rising = product.lastPrice > product.firstPrice;
  return (
    <RowShell onPress={onPress}>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt style={{ fontWeight: "600" }} numberOfLines={2}>
          {product.name}
        </Txt>
        <Txt variant="caption">
          {t.search.productLine(product.purchases, formatMoney(product.lastPrice, product.currency))}
        </Txt>
      </View>
      <View style={{ alignItems: "flex-end", gap: 2 }}>
        <Txt style={{ fontWeight: "700" }}>{formatMoney(product.spent, product.currency)}</Txt>
        {change && change !== "±0%" ? (
          <Txt variant="caption" color={rising ? colors.danger : colors.success} style={{ fontWeight: "700" }}>
            {rising ? "▲" : "▼"} {change}
          </Txt>
        ) : null}
      </View>
    </RowShell>
  );
}

export function ReceiptListRow({ receipt, onPress }: { receipt: ReceiptRowType; onPress: () => void }) {
  const { colors } = useTheme();
  const { t, lang } = useI18n();
  return (
    <RowShell onPress={onPress}>
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: radius.sm,
          backgroundColor: colors.bg,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Ionicons name="receipt-outline" size={20} color={colors.primary} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt style={{ fontWeight: "600" }} numberOfLines={1}>
          {receipt.store || formatDate(receipt.date, lang)}
        </Txt>
        <Txt variant="caption" numberOfLines={1}>
          {formatDayTime(receipt.date, lang)} · {t.common.items(receipt.itemCount)}
        </Txt>
      </View>
      <Txt style={{ fontWeight: "700" }}>{formatMoney(receipt.totalAmount, receipt.currency)}</Txt>
    </RowShell>
  );
}

/** Drop trailing ".00" / unnecessary decimals from a quantity. */
function trimNum(n: number): string {
  return Number.isInteger(n) ? String(n) : String(parseFloat(n.toFixed(3))).replace(".", ",");
}
