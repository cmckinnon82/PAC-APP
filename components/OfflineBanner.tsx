import React from "react";
import { View, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { useNetworkStatus } from "@/hooks/useNetworkStatus";
import { Spacing } from "@/constants/theme";

export function OfflineBanner() {
  const { theme } = useTheme();
  const { isOnline, isChecking } = useNetworkStatus();
  const insets = useSafeAreaInsets();

  if (isChecking || isOnline) {
    return null;
  }

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.warning,
          paddingTop: insets.top + Spacing.xs,
        },
      ]}
    >
      <Feather name="wifi-off" size={14} color="#FFFFFF" />
      <ThemedText style={styles.text}>
        You are offline. Showing cached content.
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.md,
  },
  text: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "500",
  },
});
