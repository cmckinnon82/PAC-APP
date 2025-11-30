import React, { ReactNode } from "react";
import { StyleSheet, Pressable, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing } from "@/constants/theme";

interface MenuListItemProps {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  subtitle?: string;
  onPress: () => void;
  showChevron?: boolean;
  iconColor?: string;
  rightContent?: ReactNode;
}

export function MenuListItem({
  icon,
  label,
  subtitle,
  onPress,
  showChevron = true,
  iconColor,
  rightContent,
}: MenuListItemProps) {
  const { theme } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.container,
        { opacity: pressed ? 0.6 : 1 },
      ]}
      accessibilityLabel={label}
      accessibilityRole="button"
    >
      <View style={[styles.iconContainer, { backgroundColor: theme.backgroundSecondary }]}>
        <Feather
          name={icon}
          size={20}
          color={iconColor || theme.primary}
        />
      </View>
      <View style={styles.content}>
        <ThemedText type="body" style={styles.label}>
          {label}
        </ThemedText>
        {subtitle ? (
          <ThemedText secondary style={styles.subtitle}>
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      {rightContent ? (
        <View style={styles.rightContent}>{rightContent}</View>
      ) : null}
      {showChevron ? (
        <Feather name="chevron-right" size={20} color={theme.textSecondary} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.md,
    gap: Spacing.lg,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
    gap: 2,
  },
  label: {
    fontWeight: "500",
  },
  subtitle: {
    fontSize: 13,
  },
  rightContent: {
    marginRight: Spacing.xs,
  },
});
