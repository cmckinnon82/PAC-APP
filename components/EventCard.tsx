import React from "react";
import { StyleSheet, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import { Card } from "@/components/Card";
import { ThemedText } from "@/components/ThemedText";
import { Badge } from "@/components/Badge";
import { useTheme } from "@/hooks/useTheme";
import { Spacing } from "@/constants/theme";
import { getMonthAbbrev, getDayOfMonth, formatTimeRange, isMultiDayEvent } from "@/utils/date";
import type { Event } from "@/types/api";

interface EventCardProps {
  event: Event;
  onPress: () => void;
}

export function EventCard({ event, onPress }: EventCardProps) {
  const { theme } = useTheme();

  const isMultiDay = isMultiDayEvent(event.startDate, event.endDate);

  return (
    <Card onPress={onPress} style={styles.card}>
      <View style={styles.dateContainer}>
        <View style={[styles.dateBadge, { backgroundColor: theme.primary }]}>
          <ThemedText style={styles.dateMonth}>
            {getMonthAbbrev(event.startDate)}
          </ThemedText>
          <ThemedText style={styles.dateDay}>
            {getDayOfMonth(event.startDate)}
          </ThemedText>
        </View>
      </View>
      <View style={styles.content}>
        <View style={styles.header}>
          <Badge label={event.category} variant="default" />
          {isMultiDay ? <Badge label="Multi-day" variant="info" /> : null}
        </View>
        <ThemedText type="h4" numberOfLines={2}>
          {event.title}
        </ThemedText>
        <View style={styles.details}>
          {event.isAllDay || isMultiDay ? null : event.startTime ? (
            <View style={styles.detailRow}>
              <Feather name="clock" size={14} color={theme.textSecondary} />
              <ThemedText secondary style={styles.detailText}>
                {formatTimeRange(event.startTime, event.endTime)}
              </ThemedText>
            </View>
          ) : null}
          {event.location ? (
            <View style={styles.detailRow}>
              <Feather name="map-pin" size={14} color={theme.textSecondary} />
              <ThemedText secondary style={styles.detailText} numberOfLines={1}>
                {event.location}
              </ThemedText>
            </View>
          ) : null}
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    gap: Spacing.lg,
    alignItems: "flex-start",
  },
  dateContainer: {
    alignItems: "center",
  },
  dateBadge: {
    width: 52,
    height: 56,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.sm,
  },
  dateMonth: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "600",
  },
  dateDay: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "700",
  },
  content: {
    flex: 1,
    gap: Spacing.sm,
  },
  header: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  details: {
    gap: Spacing.xs,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  detailText: {
    fontSize: 13,
  },
});
