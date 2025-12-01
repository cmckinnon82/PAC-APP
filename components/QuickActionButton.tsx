import React, { ReactNode } from "react";
import { StyleSheet, Pressable, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Shadows } from "@/constants/theme";

interface QuickActionButtonProps {
  icon?: keyof typeof Feather.glyphMap;
  customIcon?: ReactNode;
  label: string;
  onPress: () => void;
  variant?: "default" | "compact" | "pill";
}

export function QuickActionButton({ 
  icon, 
  customIcon,
  label, 
  onPress,
  variant = "default" 
}: QuickActionButtonProps) {
  const { theme, isDark } = useTheme();

  const renderIcon = (size: number) => {
    if (customIcon) {
      return customIcon;
    }
    if (icon) {
      return <Feather name={icon} size={size} color="#FFFFFF" />;
    }
    return null;
  };

  if (variant === "pill") {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.pillButton,
          {
            backgroundColor: theme.backgroundDefault,
            opacity: pressed ? 0.8 : 1,
            transform: [{ scale: pressed ? 0.97 : 1 }],
          },
          !isDark && Shadows.card,
          isDark && styles.darkBorder,
        ]}
        accessibilityLabel={label}
        accessibilityRole="button"
      >
        <View style={[styles.pillIconContainer, { backgroundColor: theme.primary }]}>
          {renderIcon(16)}
        </View>
        <ThemedText style={styles.pillLabel} numberOfLines={1}>
          {label}
        </ThemedText>
      </Pressable>
    );
  }

  if (variant === "compact") {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.compactButton,
          {
            backgroundColor: theme.backgroundDefault,
            opacity: pressed ? 0.8 : 1,
            transform: [{ scale: pressed ? 0.97 : 1 }],
          },
          !isDark && Shadows.card,
          isDark && styles.darkBorder,
        ]}
        accessibilityLabel={label}
        accessibilityRole="button"
      >
        <View style={[styles.compactIconContainer, { backgroundColor: theme.primary }]}>
          {renderIcon(18)}
        </View>
        <ThemedText style={styles.compactLabel} numberOfLines={2}>
          {label}
        </ThemedText>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: theme.backgroundDefault,
          opacity: pressed ? 0.8 : 1,
          transform: [{ scale: pressed ? 0.97 : 1 }],
        },
        !isDark && Shadows.card,
        isDark && styles.darkBorder,
      ]}
      accessibilityLabel={label}
      accessibilityRole="button"
    >
      <View style={[styles.iconContainer, { backgroundColor: theme.primary }]}>
        {renderIcon(22)}
      </View>
      <ThemedText style={styles.label} numberOfLines={2}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
    minHeight: 100,
    gap: Spacing.sm,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontSize: 13,
    fontWeight: "500",
    textAlign: "center",
  },
  compactButton: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.md,
    width: 72,
    gap: Spacing.xs,
  },
  compactIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  compactLabel: {
    fontSize: 11,
    fontWeight: "500",
    textAlign: "center",
    lineHeight: 14,
  },
  pillButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.full,
    gap: Spacing.sm,
  },
  pillIconContainer: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  pillLabel: {
    fontSize: 13,
    fontWeight: "600",
  },
  darkBorder: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
});
