// Pulsing placeholder rows shown while a list loads for the first time.

import { useEffect, useRef } from "react";
import { Animated, View } from "react-native";
import { radius, spacing, useTheme } from "./theme";

export function SkeletonRows({ count = 6, height = 64 }: { count?: number; height?: number }) {
  const { colors } = useTheme();
  const opacity = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.5, duration: 700, useNativeDriver: true }),
      ]),
    );
    pulse.start();
    return () => pulse.stop();
  }, [opacity]);

  return (
    <View style={{ gap: spacing.sm }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Array.from({ length: count }, (_, i) => (
        <Animated.View
          key={i}
          style={{ height, borderRadius: radius.md, backgroundColor: colors.chartTrack, opacity }}
        />
      ))}
    </View>
  );
}
