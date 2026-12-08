// Settings: UI language, sync options, account region, stored-data summary,
// sign out.

import { useEffect, useState } from "react";
import { Alert, TextInput, View } from "react-native";
import Constants from "expo-constants";
import { Screen } from "../../src/ui/Screen";
import { Txt } from "../../src/ui/Text";
import { Card } from "../../src/ui/Card";
import { Button } from "../../src/ui/Button";
import { SyncBar } from "../../src/ui/SyncBar";
import { Segmented } from "../../src/ui/Segmented";
import { DateField } from "../../src/ui/DateField";
import { useI18n, type LangPreference } from "../../src/i18n/I18nContext";
import { radius, spacing, useTheme } from "../../src/ui/theme";
import { useAuth } from "../../src/auth/AuthContext";
import { useStats } from "../../src/hooks/queries";
import { useSync } from "../../src/sync/SyncContext";

export default function SettingsScreen() {
  const { colors } = useTheme();
  const { t, preference, setPreference } = useI18n();
  const { country, language, updateCountry, updateLanguage, signOut } = useAuth();
  const stats = useStats();
  const sync = useSync();

  const [countryInput, setCountryInput] = useState(country);
  const [languageInput, setLanguageInput] = useState(language);
  const [since, setSince] = useState<string | undefined>();

  useEffect(() => setCountryInput(country), [country]);
  useEffect(() => setLanguageInput(language), [language]);

  const field = {
    backgroundColor: colors.bg,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    color: colors.text,
    fontSize: 15,
  } as const;

  const saveRegion = async () => {
    const c = countryInput.trim().toUpperCase();
    const l = languageInput.trim();
    if (!/^[A-Z]{2}$/.test(c)) {
      Alert.alert(t.settings.invalidCountry, t.settings.invalidCountryMessage);
      return;
    }
    if (l === "") {
      Alert.alert(t.settings.invalidLanguage, t.settings.invalidLanguageMessage);
      return;
    }
    setCountryInput(c);
    await updateCountry(c);
    await updateLanguage(l);
    Alert.alert(t.settings.saved, t.settings.savedMessage);
  };

  const confirmSignOut = () => {
    Alert.alert(t.settings.signOut, t.settings.signOutQuestion, [
      { text: t.common.cancel, style: "cancel" },
      { text: t.settings.signOut, onPress: () => signOut() },
      { text: t.settings.signOutAndWipe, style: "destructive", onPress: () => signOut({ wipe: true }) },
    ]);
  };

  return (
    <Screen scroll>
      <Txt variant="title">{t.settings.title}</Txt>

      <Card style={{ gap: spacing.md }}>
        <Txt variant="heading">{t.settings.language}</Txt>
        <Segmented<LangPreference>
          options={[
            { key: "auto", label: t.settings.languageAuto },
            { key: "hu", label: "Magyar" },
            { key: "en", label: "English" },
          ]}
          value={preference}
          onChange={setPreference}
        />
      </Card>

      <SyncBar />

      <Card style={{ gap: spacing.md }}>
        <Txt variant="heading">{t.settings.moreSync}</Txt>
        <Txt variant="muted">{t.settings.moreSyncSubtitle}</Txt>
        <Button
          title={t.settings.fullResync}
          variant="outline"
          icon="refresh"
          disabled={sync.running}
          onPress={() =>
            Alert.alert(t.settings.fullResync, t.settings.fullResyncConfirm, [
              { text: t.common.cancel, style: "cancel" },
              { text: t.settings.resync, onPress: () => void sync.start({ full: true }) },
            ])
          }
        />
        <View style={{ flexDirection: "row", gap: spacing.md, alignItems: "flex-end" }}>
          <DateField label={t.settings.syncSince} value={since} onChange={setSince} placeholder="–" />
          <View style={{ width: 140 }}>
            <Button
              title={t.settings.syncSince}
              icon="calendar"
              disabled={sync.running || !since}
              onPress={() => since && void sync.start({ since })}
            />
          </View>
        </View>
      </Card>

      <Card style={{ gap: spacing.md }}>
        <Txt variant="heading">{t.settings.region}</Txt>
        <Txt variant="muted">{t.settings.regionSubtitle}</Txt>
        <View style={{ flexDirection: "row", gap: spacing.md }}>
          <TextInput
            style={[field, { flex: 1 }]}
            placeholder={t.settings.country}
            placeholderTextColor={colors.subtext}
            value={countryInput}
            onChangeText={setCountryInput}
            autoCapitalize="characters"
            maxLength={2}
          />
          <TextInput
            style={[field, { flex: 2 }]}
            placeholder={t.settings.languageCode}
            placeholderTextColor={colors.subtext}
            value={languageInput}
            onChangeText={setLanguageInput}
            autoCapitalize="none"
          />
        </View>
        <Button title={t.settings.saveRegion} onPress={saveRegion} />
      </Card>

      <Card style={{ gap: spacing.sm }}>
        <Txt variant="heading">{t.settings.storedData}</Txt>
        <Txt variant="muted">{t.settings.storedDataLine(stats.data?.receipts ?? 0, stats.data?.items ?? 0)}</Txt>
      </Card>

      <Button title={t.settings.signOut} variant="danger" icon="log-out-outline" onPress={confirmSignOut} />

      <Txt variant="caption" style={{ textAlign: "center" }}>
        {t.settings.footer(Constants.expoConfig?.version ?? "?")}
      </Txt>
    </Screen>
  );
}
