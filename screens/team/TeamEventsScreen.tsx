import React from "react";
import { View, StyleSheet, Pressable, RefreshControl, FlatList } from "react-native";
import { Feather } from "@expo/vector-icons";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQuery } from "@tanstack/react-query";

import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { useTheme } from "@/hooks/useTheme";
import { teamApiClient } from "@/services/teamApi";
import { useScreenInsets } from "@/hooks/useScreenInsets";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { TeamStackParamList } from "@/navigation/TeamNavigator";
import type { TeamEvent } from "@/types/teamApi";

type Props = {
  navigation: NativeStackNavigationProp<TeamStackParamList, "TeamEvents">;
};

export default function TeamEventsScreen({ navigation }: Props) {
  const { theme, isDark } = useTheme();
  const { paddingTop, paddingBottom } = useScreenInsets();

  const { data: events, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["team-events", { upcoming: true }],
    queryFn: () => teamApiClient.getEvents({ upcoming: true }),
    staleTime: 1000 * 60 * 5,
  });

  const renderEvent = ({ item }: { item: TeamEvent }) => {
    const startDate = new Date(item.startDate);

    return (
      <Pressable
        onPress={() => navigation.navigate("TeamEventDetail", { eventId: item.id })}
        style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
      >
        <Card style={styles.eventCard}>
          <View style={styles.eventRow}>
            <View style={[styles.eventDateBox, { backgroundColor: `${theme.primary}15` }]}>
              <ThemedText style={[styles.eventMonth, { color: theme.primary }]}>
                {startDate.toLocaleDateString("en-US", { month: "short" }).toUpperCase()}
              </ThemedText>
              <ThemedText style={[styles.eventDay, { color: theme.primary }]}>
                {startDate.getDate()}
              </ThemedText>
            </View>

            <View style={styles.eventDetails}>
              <ThemedText style={styles.eventTitle} numberOfLines={2}>
                {item.title}
              </ThemedText>

              {item.location ? (
                <View style={styles.locationRow}>
                  <Feather name="map-pin" size={12} color={theme.textSecondary} />
                  <ThemedText secondary style={styles.locationText} numberOfLines={1}>
                    {item.location}
                  </ThemedText>
                </View>
              ) : null}

              <View style={styles.eventMeta}>
                <View style={[styles.eventTypeBadge, { backgroundColor: theme.backgroundDefault }]}>
                  <ThemedText secondary style={styles.eventTypeText}>
                    {item.eventType.charAt(0).toUpperCase() + item.eventType.slice(1)}
                  </ThemedText>
                </View>

                {item.rsvpEnabled ? (
                  <View style={styles.rsvpInfo}>
                    <Feather name="users" size={12} color={theme.textSecondary} />
                    <ThemedText secondary style={styles.rsvpText}>
                      {item.currentRsvpCount} attending
                    </ThemedText>
                  </View>
                ) : null}
              </View>
            </View>

            <Feather name="chevron-right" size={20} color={theme.textSecondary} />
          </View>
        </Card>
      </Pressable>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Feather name="calendar" size={48} color={theme.textSecondary} />
      <ThemedText style={styles.emptyTitle}>No Upcoming Events</ThemedText>
      <ThemedText secondary style={styles.emptyText}>
        Check back later for team events
      </ThemedText>
    </View>
  );

  return (
    <FlatList
      data={events}
      renderItem={renderEvent}
      keyExtractor={(item) => String(item.id)}
      contentContainerStyle={[
        styles.listContent,
        { paddingTop, paddingBottom },
      ]}
      style={{ backgroundColor: theme.backgroundRoot }}
      refreshControl={
        <RefreshControl
          refreshing={isRefetching}
          onRefresh={refetch}
          tintColor={theme.primary}
        />
      }
      ListEmptyComponent={!isLoading ? renderEmptyState : null}
      ItemSeparatorComponent={() => <View style={styles.separator} />}
    />
  );
}

const styles = StyleSheet.create({
  listContent: {
    paddingHorizontal: Spacing.xl,
    flexGrow: 1,
  },
  eventCard: {
    padding: Spacing.md,
  },
  eventRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  eventDateBox: {
    width: 54,
    height: 54,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  eventMonth: {
    fontSize: 11,
    fontWeight: "600",
  },
  eventDay: {
    fontSize: 20,
    fontWeight: "700",
  },
  eventDetails: {
    flex: 1,
  },
  eventTitle: {
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 4,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginBottom: 6,
  },
  locationText: {
    fontSize: 12,
    flex: 1,
  },
  eventMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  eventTypeBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.xs,
  },
  eventTypeText: {
    fontSize: 11,
  },
  rsvpInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  rsvpText: {
    fontSize: 12,
  },
  separator: {
    height: Spacing.sm,
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.xxl * 2,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginTop: Spacing.lg,
    marginBottom: Spacing.xs,
  },
  emptyText: {
    textAlign: "center",
    fontSize: 14,
  },
});
