// Search across all receipts: grouped by product (tap for its price history)
// or as individual purchases (tap for the receipt), narrowed by quick date
// ranges or the filter sheet. With nothing to search, shows recent searches.

import { useState } from "react";
import { FlatList, Pressable, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Txt } from "../../src/ui/Text";
import { ItemRow, ProductRow } from "../../src/ui/rows";
import { EmptyState, ErrorView } from "../../src/ui/States";
import { SkeletonRows } from "../../src/ui/Skeleton";
import { Segmented } from "../../src/ui/Segmented";
import { Chips } from "../../src/ui/Chips";
import { FilterSheet, activeFilterCount, type Filters } from "../../src/ui/FilterSheet";
import { radius, spacing, useTheme } from "../../src/ui/theme";
import { formatMoney } from "../../src/format";
import { RANGE_PRESETS, presetOf, rangeFor, type RangePreset } from "../../src/dates";
import { useI18n } from "../../src/i18n/I18nContext";
import { useSearch, type SearchView } from "../../src/hooks/useSearch";
import { useRecentSearches } from "../../src/recentSearches";
import type { Item, Product } from "../../src/lidl/types";

export default function SearchScreen() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [q, setQ] = useState("");
  const [filters, setFilters] = useState<Filters>({});
  const [view, setView] = useState<SearchView>("products");
  const [sheet, setSheet] = useState(false);
  const recents = useRecentSearches();

  const result = useSearch({ q, ...filters }, view);
  const nFilters = activeFilterCount(filters);
  const preset = presetOf(filters);

  const choosePreset = (key: RangePreset | "custom") => {
    if (key === "custom") setSheet(true);
    else setFilters({ ...filters, ...{ from: undefined, to: undefined }, ...rangeFor(key) });
  };

  const presetOptions = [
    ...RANGE_PRESETS.map((key) => ({ key: key as RangePreset | "custom", label: t.ranges[key] })),
    { key: "custom" as const, label: `${t.ranges.custom}…` },
  ];

  const openProduct = (p: Product) => {
    recents.remember(q);
    router.push({ pathname: "/item/[name]", params: { name: p.name } });
  };
  const openPurchase = (it: Item) => {
    recents.remember(q);
    router.push({ pathname: "/receipt/[id]", params: { id: it.receiptId } });
  };

  const summary = result.summary;
  const rows: (Product | Item)[] = view === "products" ? result.products : result.items;
  const firstLoad = result.loading && summary === null;

  const header = (
    <View style={{ gap: spacing.md, marginBottom: spacing.sm }}>
      {result.idle ? null : (
        <>
          <Segmented
            options={[
              { key: "products", label: t.search.products },
              { key: "purchases", label: t.search.purchases },
            ]}
            value={view}
            onChange={setView}
          />
          {summary ? (
            <View style={{ flexDirection: "row", justifyContent: "space-between", gap: spacing.sm }}>
              <Txt variant="muted" style={{ flexShrink: 1 }}>
                {t.search.summary(summary.purchases, summary.products)}
              </Txt>
              <Txt variant="muted" style={{ fontWeight: "700" }}>
                {formatMoney(summary.total, summary.currency)}
              </Txt>
            </View>
          ) : null}
        </>
      )}
    </View>
  );

  const idleView = (
    <View style={{ gap: spacing.md }}>
      {recents.recent.length > 0 ? (
        <View style={{ gap: spacing.sm }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Txt variant="heading">{t.search.recent}</Txt>
            <Txt color={colors.primary} style={{ fontWeight: "600" }} onPress={recents.clear} accessibilityRole="button">
              {t.common.clear}
            </Txt>
          </View>
          {recents.recent.map((term) => (
            <Pressable
              key={term}
              onPress={() => setQ(term)}
              accessibilityRole="button"
              style={({ pressed }) => ({
                flexDirection: "row",
                alignItems: "center",
                gap: spacing.md,
                paddingVertical: spacing.sm,
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <Ionicons name="time-outline" size={18} color={colors.subtext} />
              <Txt style={{ flex: 1 }}>{term}</Txt>
              <Ionicons name="arrow-up-outline" size={16} color={colors.subtext} style={{ transform: [{ rotate: "-45deg" }] }} />
            </Pressable>
          ))}
        </View>
      ) : (
        <EmptyState icon="search-outline" title={t.search.startTitle} subtitle={t.search.startSubtitle} />
      )}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ paddingTop: insets.top + spacing.lg, paddingHorizontal: spacing.lg, gap: spacing.md }}>
        <Txt variant="title">{t.search.title}</Txt>

        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          <View
            style={{
              flex: 1,
              flexDirection: "row",
              alignItems: "center",
              gap: spacing.sm,
              backgroundColor: colors.card,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: radius.md,
              paddingHorizontal: spacing.md,
            }}
          >
            <Ionicons name="search" size={18} color={colors.subtext} />
            <TextInput
              style={{ flex: 1, color: colors.text, paddingVertical: spacing.md, fontSize: 15 }}
              placeholder={t.search.placeholder}
              placeholderTextColor={colors.subtext}
              value={q}
              onChangeText={setQ}
              onSubmitEditing={() => recents.remember(q)}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              accessibilityLabel={t.search.title}
            />
            {q ? (
              <Pressable onPress={() => setQ("")} hitSlop={10} accessibilityLabel={t.common.clear}>
                <Ionicons name="close-circle" size={18} color={colors.subtext} />
              </Pressable>
            ) : null}
          </View>

          <Pressable
            onPress={() => setSheet(true)}
            accessibilityRole="button"
            accessibilityLabel={t.search.filters}
            style={{
              width: 48,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: nFilters ? colors.primary : colors.card,
              borderWidth: 1,
              borderColor: nFilters ? colors.primary : colors.border,
              borderRadius: radius.md,
            }}
          >
            <Ionicons name="options-outline" size={20} color={nFilters ? colors.primaryText : colors.text} />
          </Pressable>
        </View>

        <Chips options={presetOptions} value={preset} onChange={choosePreset} />
      </View>

      <FlatList<Product | Item>
        data={result.idle || firstLoad ? [] : rows}
        keyExtractor={(row, i) => ("receiptId" in row ? `${row.receiptId}-${i}` : row.name)}
        contentContainerStyle={{
          padding: spacing.lg,
          paddingTop: spacing.md,
          gap: spacing.sm,
          paddingBottom: insets.bottom + spacing.xl,
        }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListHeaderComponent={header}
        renderItem={({ item: row }) =>
          "receiptId" in row ? (
            <ItemRow item={row} onPress={() => openPurchase(row)} />
          ) : (
            <ProductRow product={row} onPress={() => openProduct(row)} />
          )
        }
        ListFooterComponent={
          result.truncated && !result.idle ? (
            <Txt variant="caption" style={{ textAlign: "center", paddingTop: spacing.sm }}>
              {t.search.showingFirst(result.limit)}
            </Txt>
          ) : null
        }
        ListEmptyComponent={
          result.idle ? (
            idleView
          ) : result.error ? (
            <ErrorView message={result.error} />
          ) : firstLoad ? (
            <SkeletonRows />
          ) : result.loading ? null : (
            <EmptyState icon="search-outline" title={t.search.noMatches} subtitle={t.search.noMatchesSubtitle} />
          )
        }
      />

      <FilterSheet visible={sheet} initial={filters} onApply={setFilters} onClose={() => setSheet(false)} />
    </View>
  );
}
