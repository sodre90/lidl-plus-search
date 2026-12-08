// Sync control + live progress for the app-wide sync. Idle, it shows when the
// last sync ran and a Sync button; while running, a progress bar and Cancel.
// It reads the shared controller directly, so every instance reflects the same
// run. `compact` is the slim one-row version used at the top of the Overview.

import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Card } from "./Card";
import { Txt } from "./Text";
import { Button } from "./Button";
import { radius, spacing, useTheme } from "./theme";
import { formatSyncTime } from "../format";
import { useI18n } from "../i18n/I18nContext";
import { useSync } from "../sync/SyncContext";

function ProgressTrack({ fraction }: { fraction: number }) {
  const { colors } = useTheme();
  return (
    <View style={{ height: 6, borderRadius: radius.pill, backgroundColor: colors.chartTrack, overflow: "hidden" }}>
      <View
        style={{
          height: "100%",
          width: `${Math.max(4, fraction * 100)}%`,
          backgroundColor: colors.primary,
          borderRadius: radius.pill,
        }}
      />
    </View>
  );
}

export function SyncBar({ compact = false }: { compact?: boolean }) {
  const { colors } = useTheme();
  const { t, lang } = useI18n();
  const { running, progress, note, error, lastSynced, start, cancel } = useSync();

  const processed = progress ? progress.fetched + progress.skipped : 0;
  const fraction = progress && progress.total > 0 ? Math.min(1, processed / progress.total) : 0;
  const counter = `${processed}${progress && progress.total > 0 ? ` / ${progress.total}` : ""}`;
  const detail = progress ? t.sync.progress(progress.fetched, progress.skipped, progress.page) : t.sync.starting;

  if (compact) {
    return (
      <Card style={{ paddingVertical: spacing.md, gap: spacing.sm }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
          <Ionicons
            name={error ? "alert-circle-outline" : running ? "sync" : "cloud-done-outline"}
            size={20}
            color={error ? colors.danger : colors.primary}
          />
          <View style={{ flex: 1 }}>
            <Txt style={{ fontWeight: "600", fontSize: 14 }} numberOfLines={2}>
              {running ? `${t.sync.running} ${counter}` : t.sync.lastSynced(formatSyncTime(lastSynced, lang))}
            </Txt>
            {error && !running ? (
              <Txt variant="caption" color={colors.danger} numberOfLines={2}>
                {error}
              </Txt>
            ) : null}
          </View>
          <Pressable
            onPress={running ? cancel : () => start()}
            accessibilityRole="button"
            hitSlop={8}
            style={({ pressed }) => ({
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              paddingVertical: 6,
              paddingHorizontal: spacing.md,
              borderRadius: radius.pill,
              backgroundColor: running ? "transparent" : colors.primary,
              borderWidth: running ? 1 : 0,
              borderColor: colors.border,
              opacity: pressed ? 0.85 : 1,
            })}
          >
            <Ionicons name={running ? "close" : "sync"} size={16} color={running ? colors.text : colors.primaryText} />
            <Txt style={{ fontWeight: "700", fontSize: 13 }} color={running ? colors.text : colors.primaryText}>
              {running ? t.sync.cancel : t.sync.now}
            </Txt>
          </Pressable>
        </View>
        {running ? <ProgressTrack fraction={fraction} /> : null}
      </Card>
    );
  }

  return (
    <Card style={{ gap: spacing.md }}>
      {running ? (
        <>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Txt style={{ fontWeight: "700" }}>{t.sync.running}</Txt>
            <Txt variant="caption">{counter}</Txt>
          </View>
          <ProgressTrack fraction={fraction} />
          <Txt variant="caption">{detail}</Txt>
          {note ? <Txt variant="caption" color={colors.danger}>{note}</Txt> : null}
          <Button title={t.sync.cancel} variant="outline" icon="close" onPress={cancel} />
        </>
      ) : (
        <>
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
            <Ionicons name="cloud-download-outline" size={20} color={colors.primary} />
            <Txt variant="caption" style={{ flex: 1 }}>
              {t.sync.lastSynced(formatSyncTime(lastSynced, lang))}
            </Txt>
          </View>
          {error ? <Txt variant="caption" color={colors.danger}>{error}</Txt> : null}
          <Button title={t.sync.now} icon="sync" onPress={() => start()} />
        </>
      )}
    </Card>
  );
}
