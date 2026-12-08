// Light haptic feedback. Failures (e.g. no haptics hardware) are ignored.

import * as Haptics from "expo-haptics";

export function tapFeedback(): void {
  Haptics.selectionAsync().catch(() => {});
}

export function successFeedback(): void {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}
