import React, { useState } from "react";
import { View, StyleSheet, Pressable, RefreshControl } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";

import { ScreenFlatList } from "@/components/ScreenFlatList";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { teamEventsApi } from "@/services/teamApi";
import { Spacing, BorderRadius, Colors, Shadows } from "@/constants/theme";
import { getDayOfMonth, getMonthAbbrev } from "@/utils/date";
import type { TeamStackParamList } from "@/navigation/TeamStackNavigator";
import type { TeamEvent } from "@/types/team";

type Props = {
  navigation: NativeStackNavigationProp<TeamStackParamList, "TeamEvents">;
};

type FilterType = "upcoming" | "past" | "all";

export default function TeamEventsScreen({ navigation }: Props) {
  const { theme, isDark } = useTheme();
  const [filter, setFilter] = useState<FilterType>("upcoming");
  const [refreshing, setRefreshing] = useState(false);

  const { data: events, refetch } = useQuery({
    queryKey: ["team-events", filter],
    queryFn: () =>
      teamEventsApi.list(
        filter === "upcoming"
          ? { upcoming: true }
          : filter === "past"
          ? { past: true }
          : undefined
      ),
    staleTime: 1000 * 60 * 5,
  });

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const getEventTypeIcon = (type: string): keyof typeof Feather.glyphMap => {
    switch (type) {
      case "practice":
        return "activity";
      case "meeting":
        return "users";
      case "social":
        return "heart";
      case "fundraiser":
        return "dollar-sign";
      case "competition":
        return "award";
      default:
        return "calendar";
    }
  };

  const renderItem = ({ item }: { item: TeamEvent }) => {
    const dateStr = item.startDate.split("T")[0];
    const rsvpStatus = item.userRsvp?.status;

    return (
      <Pressable
        onPress={() => navigation.navigate("TeamEventDetail", { eventId: item.id })}
        style={({ pressed }) => [
          styles.card,
          {
            backgroundColor: theme.backgroundDefault,
            opacity: pressed ? 0.8 : 1,
          },
          !isDark && Shadows.card,
          isDark && { borderWidth: 1, borderColor: theme.border },
        ]}
      >
        <View style={[styles.dateBox, { backgroundColor: `${theme.primary}15` }]}>
          <ThemedText style={[styles.dateDay, { color: theme.primary }]}>
            {getDayOfMonth(dateStr)}
          </ThemedText>
          <ThemedText style={[styles.dateMonth, { color: theme.primary }]}>
            {getMonthAbbrev(dateStr)}
          </ThemedText>
        </View>

        <View style={styles.eventInfo}>
          <View style={styles.eventHeader}>
            <View style={[styles.typeIcon, { backgroundColor: `${theme.primary}10` }]}>
              <Feather name={getEventTypeIcon(item.eventType)} size={14} color={theme.primary} />
            </View>
            <ThemedText style={styles.eventTitle} numberOfLines={1}>
              {item.title}
            </ThemedText>
          </View>

          {item.location ? (
            <View style={styles.locationRow}>
              <Feather name="map-pin" size={12} color={theme.textSecondary} />
              <ThemedText secondary style={styles.locationText} numberOfLines={1}>
                {item.location}
              </ThemedText>
            </View>
          ) : null}

          <View style={styles.eventMeta}>
            {item.isAllDay ? (
              <ThemedText secondary style={styles.timeText}>All Day</ThemedText>
            ) : (
              <ThemedText secondary style={styles.timeText}>
                {eventDate.toLocaleTimeString("en-US", {
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </ThemedText>
            )}

            {item.distanceMiles ? (
              <View style={styles.distanceInfo}>
                <Feather name="navigation" size={12} color={theme.textSecondary} />
                <ThemedText secondary style={styles.distanceText}>
                  {item.distanceMiles.toFixed(1)} mi
                </ThemedText>
              </View>
            ) : null}
          </View>

          <View style={styles.bottomRow}>
            {item.rsvpEnabled ? (
              <View style={styles.rsvpInfo}>
                <Feather name="users" size={12} color={Colors.success} />
                <ThemedText style={[styles.rsvpText, { color: Colors.success }]}>
                  {item.currentRsvpCount} attending
                </ThemedText>
              </View>
            ) : null}

            {rsvpStatus ? (
              <View
                style={[
                  styles.rsvpBadge,
                  {
                    backgroundColor:
                      rsvpStatus === "yes"
                        ? Colors.success
                        : rsvpStatus === "no"
                        ? Colors.error
                        : Colors.warning,
                  },
                ]}
              >
                <ThemedText style={styles.rsvpBadgeText}>
                  {rsvpStatus === "yes" ? "Going" : rsvpStatus === "no" ? "Not Going" : "Maybe"}
                </ThemedText>
              </View>
            ) : null}
          </View>
        </View>

        <Feather name="chevron-right" size={18} color={theme.textSecondary} />
      </Pressable>
    );
  };

  return (
    <ScreenFlatList
      data={events || []}
      renderItem={renderItem}
      keyExtractor={(item) => String(item.id)}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
      }
      ListHeaderComponent={
        <View style={styles.filterRow}>
          {(["upcoming", "past", "all"] as FilterType[]).map((f) => (
            <Pressable
              key={f}
              onPress={() => setFilter(f)}
              style={[
                styles.filterButton,
                {
                  backgroundColor: filter === f ? theme.primary : theme.backgroundDefault,
                  borderColor: filter === f ? theme.primary : theme.border,
                },
              ]}
            >
              <ThemedText
                style={[
                  styles.filterText,
                  { color: filter === f ? "#fff" : theme.text },
                ]}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </ThemedText>
            </Pressable>
          ))}
        </View>
      }
      ListEmptyComponent={
        <View style={styles.emptyState}>
          <Feather name="calendar" size={48} color={theme.textSecondary} />
          <ThemedText secondary style={styles.emptyText}>
            No events found
          </ThemedText>
        </View>
      }
      contentContainerStyle={styles.container}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.lg,
  },
  filterRow: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  filterButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  filterText: {
    fontSize: 14,
    fontWeight: "500",
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.md,
    gap: Spacing.md,
  },
  dateBox: {
    width: 54,
    height: 54,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  dateDay: {
    fontSize: 22,
    fontWeight: "700",
  },
  dateMonth: {
    fontSize: 11,
    fontWeight: "600",
  },
  eventInfo: {
    flex: 1,
  },
  eventHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  typeIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  eventTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: "600",
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 4,
  },
  locationText: {
    fontSize: 13,
    flex: 1,
  },
  eventMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    marginTop: 4,
  },
  timeText: {
    fontSize: 13,
  },
  distanceInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  distanceText: {
    fontSize: 12,
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: Spacing.sm,
  },
  rsvpInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  rsvpText: {
    fontSize: 12,
    fontWeight: "500",
  },
  rsvpBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.sm,
  },
  rsvpBadgeText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "600",
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.xl * 2,
  },
  emptyText: {
    marginTop: Spacing.md,
    fontSize: 16,
  },
});
