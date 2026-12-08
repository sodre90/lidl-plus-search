// Catches render-time crashes. Release builds have no red-box overlay, so
// without this an uncaught error leaves the user staring at a blank screen.

import React from "react";
import { ScrollView } from "react-native";
import { Txt } from "./Text";
import { Button } from "./Button";
import { Card } from "./Card";
import { spacing, useTheme } from "./theme";
import { useI18n } from "../i18n/I18nContext";

function Fallback({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const { colors } = useTheme();
  const { t } = useI18n();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: spacing.xl, gap: spacing.lg }}
    >
      <Txt variant="title">{t.errors.title}</Txt>
      <Txt variant="muted">{t.errors.subtitle}</Txt>
      <Card>
        <Txt variant="caption">{error.message}</Txt>
      </Card>
      <Button title={t.errors.tryAgain} icon="refresh" onPress={onRetry} />
    </ScrollView>
  );
}

interface State {
  error: Error | null;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return <Fallback error={error} onRetry={() => this.setState({ error: null })} />;
  }
}
