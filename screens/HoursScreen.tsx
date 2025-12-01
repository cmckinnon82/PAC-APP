import React from "react";
import { View, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";

import { ScreenScrollView } from "@/components/ScreenScrollView";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { CardSkeleton } from "@/components/SkeletonLoader";
import { useTheme } from "@/hooks/useTheme";
import { useFooterSettings } from "@/hooks/useApi";
import { Spacing } from "@/constants/theme";

export default function HoursScreen() {
  const { theme } = useTheme();
  const { data: footerSettings, isLoading } = useFooterSettings();

  const getDayName = (shortDay: string) => {
    const dayNames: Record<string, string> = {
      monday: "Monday",
      tuesday: "Tuesday",
      wednesday: "Wednesday",
      thursday: "Thursday",
      friday: "Friday",
      saturday: "Saturday",
      sunday: "Sunday",
    };
    return dayNames[shortDay] || shortDay;
  };

  const isToday = (day: string) => {
    const dayNames = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
    return dayNames[new Date().getDay()] === day;
  };

  if (isLoading) {
    return (
      <ScreenScrollView>
        <CardSkeleton />
        <CardSkeleton />
      </ScreenScrollView>
    );
  }

  const hours = footerSettings?.businessHours;
  const days = hours
    ? [
        { key: "monday", ...hours.monday },
        { key: "tuesday", ...hours.tuesday },
        { key: "wednesday", ...hours.wednesday },
        { key: "thursday", ...hours.thursday },
        { key: "friday", ...hours.friday },
        { key: "saturday", ...hours.saturday },
        { key: "sunday", ...hours.sunday },
      ]
    : [];

  return (
    <ScreenScrollView>
      <View style={styles.header}>
        <Feather name="clock" size={24} color={theme.primary} />
        <ThemedText type="h3" style={styles.headerTitle}>
          Business Hours
        </ThemedText>
      </View>

      <Card style={styles.hoursCard}>
        {days.map((day, index) => (
          <View key={day.key}>
            <View
              style={[
                styles.hourRow,
                isToday(day.key) && { backgroundColor: theme.primary + "15" },
              ]}
            >
              <View style={styles.dayContainer}>
                <ThemedText
                  style={[
                    styles.dayText,
                    isToday(day.key) && { color: theme.primary, fontWeight: "600" },
                  ]}
                >
                  {getDayName(day.key)}
                </ThemedText>
                {isToday(day.key) && (
                  <View style={[styles.todayBadge, { backgroundColor: theme.primary }]}>
                    <ThemedText style={styles.todayText}>Today</ThemedText>
                  </View>
                )}
              </View>
              <ThemedText
                style={[
                  styles.hoursText,
                  day.open === "Closed" && { color: theme.textSecondary },
                ]}
              >
                {day.open === "Closed" ? "Closed" : `${day.open} - ${day.close}`}
              </ThemedText>
            </View>
            {index < days.length - 1 && (
              <View style={[styles.divider, { backgroundColor: theme.border }]} />
            )}
          </View>
        ))}
      </Card>

      <Card style={styles.noteCard}>
        <View style={styles.noteRow}>
          <Feather name="info" size={18} color={theme.primary} />
          <ThemedText secondary style={styles.noteText}>
            Hours may vary during holidays and special events. Please call ahead to confirm.
          </ThemedText>
        </View>
      </Card>
    </ScreenScrollView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  headerTitle: {
    marginBottom: 0,
  },
  hoursCard: {
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  hourRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  dayContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  dayText: {
    fontSize: 16,
  },
  todayBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: 4,
  },
  todayText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "600",
  },
  hoursText: {
    fontSize: 16,
  },
  divider: {
    height: 1,
    marginLeft: Spacing.lg,
  },
  noteCard: {
    marginBottom: Spacing.xl,
  },
  noteRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.md,
    padding: Spacing.md,
  },
  noteText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
});
