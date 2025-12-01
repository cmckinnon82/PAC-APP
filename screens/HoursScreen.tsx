import React, { useMemo } from "react";
import { View, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";

import { ScreenScrollView } from "@/components/ScreenScrollView";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { CardSkeleton } from "@/components/SkeletonLoader";
import { useTheme } from "@/hooks/useTheme";
import { useFooterSettings, useEvents } from "@/hooks/useApi";
import { Spacing } from "@/constants/theme";

export default function HoursScreen() {
  const { theme } = useTheme();
  const { data: footerSettings, isLoading: hoursLoading } = useFooterSettings();
  const { data: events, isLoading: eventsLoading } = useEvents();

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

  const closureEvents = useMemo(() => {
    if (!events) return [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    return events.filter((event) => {
      const eventCategory = event.category?.toLowerCase() || "";
      const eventTitle = event.title?.toLowerCase() || "";
      const isClosure = eventCategory.includes("closure") || 
                        eventTitle.includes("closed") || 
                        eventTitle.includes("closure");
      
      if (!isClosure) return false;
      
      const startDate = new Date(event.startDate);
      startDate.setHours(0, 0, 0, 0);
      
      if (event.endDate) {
        const endDate = new Date(event.endDate);
        endDate.setHours(23, 59, 59, 999);
        return today >= startDate && today <= endDate;
      }
      
      return today.getTime() === startDate.getTime();
    });
  }, [events]);

  const isTodayClosed = closureEvents.length > 0;

  const formatHours = (hoursArray: string[], day: string) => {
    if (!hoursArray || hoursArray.length === 0) {
      return "Closed";
    }
    
    if (isToday(day) && isTodayClosed) {
      return "Closed";
    }
    
    const firstEntry = hoursArray[0]?.toUpperCase() || "";
    if (firstEntry === "CLOSED" || firstEntry === "EVENTS ONLY") {
      return firstEntry === "EVENTS ONLY" ? "Events Only" : "Closed";
    }
    
    return hoursArray.join(", ");
  };

  const isLoading = hoursLoading || eventsLoading;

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
        { key: "monday", hours: hours.monday || [] },
        { key: "tuesday", hours: hours.tuesday || [] },
        { key: "wednesday", hours: hours.wednesday || [] },
        { key: "thursday", hours: hours.thursday || [] },
        { key: "friday", hours: hours.friday || [] },
        { key: "saturday", hours: hours.saturday || [] },
        { key: "sunday", hours: hours.sunday || [] },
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

      {isTodayClosed && closureEvents[0] ? (
        <Card style={[styles.closureCard, { borderColor: theme.error }]}>
          <View style={styles.closureRow}>
            <Feather name="alert-circle" size={20} color={theme.error} />
            <View style={styles.closureContent}>
              <ThemedText style={[styles.closureTitle, { color: theme.error }]}>
                Closed Today
              </ThemedText>
              <ThemedText secondary style={styles.closureReason}>
                {closureEvents[0].title}
              </ThemedText>
            </View>
          </View>
        </Card>
      ) : null}

      <Card style={styles.hoursCard}>
        {days.map((day, index) => {
          const displayHours = formatHours(day.hours, day.key);
          const isClosed = displayHours === "Closed" || displayHours === "Events Only";
          const isHighlighted = isToday(day.key);
          
          return (
            <View key={day.key}>
              <View
                style={[
                  styles.hourRow,
                  isHighlighted && { backgroundColor: theme.primary + "15" },
                ]}
              >
                <View style={styles.dayContainer}>
                  <ThemedText
                    style={[
                      styles.dayText,
                      isHighlighted && { color: theme.primary, fontWeight: "600" },
                    ]}
                  >
                    {getDayName(day.key)}
                  </ThemedText>
                  {isHighlighted ? (
                    <View style={[styles.todayBadge, { backgroundColor: theme.primary }]}>
                      <ThemedText style={styles.todayText}>Today</ThemedText>
                    </View>
                  ) : null}
                </View>
                <View style={styles.hoursContainer}>
                  {day.hours.length > 1 && !isClosed ? (
                    day.hours.map((timeSlot, i) => (
                      <ThemedText key={i} style={styles.hoursText}>
                        {timeSlot}
                      </ThemedText>
                    ))
                  ) : (
                    <ThemedText
                      style={[
                        styles.hoursText,
                        isClosed && { color: theme.textSecondary },
                      ]}
                    >
                      {displayHours}
                    </ThemedText>
                  )}
                </View>
              </View>
              {index < days.length - 1 ? (
                <View style={[styles.divider, { backgroundColor: theme.border }]} />
              ) : null}
            </View>
          );
        })}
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
  closureCard: {
    marginBottom: Spacing.lg,
    borderWidth: 1,
  },
  closureRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.md,
  },
  closureContent: {
    flex: 1,
  },
  closureTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: Spacing.xs,
  },
  closureReason: {
    fontSize: 14,
  },
  hoursCard: {
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  hourRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  dayContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    minWidth: 120,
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
  hoursContainer: {
    alignItems: "flex-end",
    flex: 1,
  },
  hoursText: {
    fontSize: 15,
    textAlign: "right",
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
