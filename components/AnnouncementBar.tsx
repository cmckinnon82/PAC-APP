import React from "react";
import { StyleSheet, View, Pressable } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { useAppStore } from "@/stores/appStore";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { Announcement } from "@/types/api";

interface AnnouncementBarProps {
  announcement: Announcement;
}

export function AnnouncementBar({ announcement }: AnnouncementBarProps) {
  const dismissAnnouncement = useAppStore((state) => state.dismissAnnouncement);

  const getColors = () => {
    switch (announcement.type) {
      case "urgent":
        return ["#EF4444", "#DC2626"];
      case "warning":
        return ["#F59E0B", "#D97706"];
      default:
        return ["#0297db", "#0284c7"];
    }
  };

  const getIcon = () => {
    switch (announcement.type) {
      case "urgent":
        return "alert-triangle";
      case "warning":
        return "alert-circle";
      default:
        return "info";
    }
  };

  return (
    <LinearGradient
      colors={getColors()}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={styles.container}
    >
      <View style={styles.content}>
        <Feather name={getIcon() as any} size={18} color="#FFFFFF" />
        <View style={styles.textContainer}>
          <ThemedText style={styles.title}>{announcement.title}</ThemedText>
          <ThemedText style={styles.message}>{announcement.message}</ThemedText>
        </View>
      </View>
      <Pressable
        onPress={() => dismissAnnouncement(announcement.id)}
        style={({ pressed }) => [
          styles.closeButton,
          { opacity: pressed ? 0.6 : 1 },
        ]}
        hitSlop={8}
        accessibilityLabel="Dismiss announcement"
        accessibilityRole="button"
      >
        <Feather name="x" size={18} color="#FFFFFF" />
      </Pressable>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    gap: Spacing.md,
  },
  content: {
    flex: 1,
    flexDirection: "row",
    gap: Spacing.md,
  },
  textContainer: {
    flex: 1,
    gap: Spacing.xs,
  },
  title: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 14,
  },
  message: {
    color: "rgba(255,255,255,0.9)",
    fontSize: 13,
  },
  closeButton: {
    padding: Spacing.xs,
  },
});
