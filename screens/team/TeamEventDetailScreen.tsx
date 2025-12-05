import React, { useState } from "react";
import { View, StyleSheet, Pressable, ActivityIndicator, Linking } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RouteProp } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import { ScreenScrollView } from "@/components/ScreenScrollView";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { teamEventsApi, teamAthletesApi } from "@/services/teamApi";
import { Spacing, BorderRadius, Colors, Shadows } from "@/constants/theme";
import { getDayOfMonth, getMonthAbbrev, formatDate, formatTime } from "@/utils/date";
import type { TeamStackParamList } from "@/navigation/TeamStackNavigator";
import type { Athlete } from "@/types/team";

type Props = {
  navigation: NativeStackNavigationProp<TeamStackParamList, "TeamEventDetail">;
  route: RouteProp<TeamStackParamList, "TeamEventDetail">;
};

export default function TeamEventDetailScreen({ navigation, route }: Props) {
  const { theme, isDark } = useTheme();
  const { eventId } = route.params;
  const queryClient = useQueryClient();

  const { data: event, isLoading } = useQuery({
    queryKey: ["team-event", eventId],
    queryFn: () => teamEventsApi.get(eventId),
  });

  const { data: athletes } = useQuery({
    queryKey: ["team-my-athletes"],
    queryFn: () => teamAthletesApi.getMyAthletes(),
  });

  const rsvpMutation = useMutation({
    mutationFn: ({ athleteId, status }: { athleteId: number; status: "yes" | "no" | "maybe" }) =>
      teamEventsApi.rsvp(eventId, athleteId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["team-event", eventId] });
      queryClient.invalidateQueries({ queryKey: ["team-events"] });
    },
  });

  const handleOpenMap = () => {
    if (event?.address) {
      const url = `https://maps.google.com/?q=${encodeURIComponent(event.address)}`;
      Linking.openURL(url);
    }
  };

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.backgroundRoot }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  if (!event) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.backgroundRoot }]}>
        <ThemedText>Event not found</ThemedText>
      </View>
    );
  }

  const startDateStr = event.startDate.split("T")[0];
  const startTimeStr = event.startTime || event.startDate.split("T")[1]?.substring(0, 5);
  const endTimeStr = event.endTime || event.endDate.split("T")[1]?.substring(0, 5);

  return (
    <ScreenScrollView contentContainerStyle={styles.container}>
      <View style={[styles.header, { backgroundColor: theme.primary }]}>
        <View style={styles.dateBox}>
          <ThemedText style={styles.dateDay}>{getDayOfMonth(startDateStr)}</ThemedText>
          <ThemedText style={styles.dateMonth}>
            {getMonthAbbrev(startDateStr)}
          </ThemedText>
        </View>
        <View style={styles.headerInfo}>
          <ThemedText style={styles.title}>{event.title}</ThemedText>
          <ThemedText style={styles.eventType}>
            {event.eventType.charAt(0).toUpperCase() + event.eventType.slice(1)}
          </ThemedText>
        </View>
      </View>

      <View style={styles.content}>
        <Card style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Feather name="clock" size={18} color={theme.primary} />
            <View style={styles.infoContent}>
              <ThemedText style={styles.infoLabel}>Time</ThemedText>
              <ThemedText style={styles.infoValue}>
                {event.isAllDay
                  ? "All Day"
                  : startTimeStr && endTimeStr
                  ? `${formatTime(startTimeStr)} - ${formatTime(endTimeStr)}`
                  : formatDate(startDateStr, "medium")}
              </ThemedText>
            </View>
          </View>

          {event.location ? (
            <Pressable onPress={handleOpenMap} style={styles.infoRow}>
              <Feather name="map-pin" size={18} color={theme.primary} />
              <View style={styles.infoContent}>
                <ThemedText style={styles.infoLabel}>Location</ThemedText>
                <ThemedText style={[styles.infoValue, { color: theme.primary }]}>
                  {event.location}
                </ThemedText>
                {event.address ? (
                  <ThemedText secondary style={styles.addressText}>
                    {event.address}
                  </ThemedText>
                ) : null}
              </View>
              <Feather name="external-link" size={16} color={theme.textSecondary} />
            </Pressable>
          ) : null}

          {event.distanceMiles ? (
            <View style={styles.infoRow}>
              <Feather name="navigation" size={18} color={theme.primary} />
              <View style={styles.infoContent}>
                <ThemedText style={styles.infoLabel}>Distance</ThemedText>
                <ThemedText style={styles.infoValue}>
                  {event.distanceMiles.toFixed(1)} miles
                  {event.durationMinutes
                    ? ` (${Math.floor(event.durationMinutes / 60)}h ${event.durationMinutes % 60}m)`
                    : ""}
                </ThemedText>
              </View>
            </View>
          ) : null}
        </Card>

        {event.description ? (
          <Card style={styles.descriptionCard}>
            <ThemedText style={styles.sectionTitle}>Details</ThemedText>
            <ThemedText style={styles.description}>{event.description}</ThemedText>
          </Card>
        ) : null}

        {event.rsvpEnabled && athletes && athletes.length > 0 ? (
          <Card style={styles.rsvpCard}>
            <ThemedText style={styles.sectionTitle}>RSVP for Your Athletes</ThemedText>
            {event.rsvpDeadline ? (
              <ThemedText secondary style={styles.deadline}>
                RSVP by {formatDate(event.rsvpDeadline.split("T")[0], "short")}
              </ThemedText>
            ) : null}

            {athletes.map((athlete) => {
              const rsvp = event.athleteRsvps?.find((r) => r.athleteId === athlete.id);
              return (
                <View key={athlete.id} style={styles.athleteRsvp}>
                  <View style={styles.athleteInfo}>
                    <ThemedText style={styles.athleteName}>
                      {athlete.firstName} {athlete.lastName}
                    </ThemedText>
                    {athlete.levelName ? (
                      <ThemedText secondary style={styles.athleteLevel}>
                        {athlete.levelName}
                      </ThemedText>
                    ) : null}
                  </View>
                  <View style={styles.rsvpButtons}>
                    {(["yes", "no", "maybe"] as const).map((status) => (
                      <Pressable
                        key={status}
                        onPress={() => rsvpMutation.mutate({ athleteId: athlete.id, status })}
                        disabled={rsvpMutation.isPending}
                        style={[
                          styles.rsvpButton,
                          {
                            backgroundColor:
                              rsvp?.status === status
                                ? status === "yes"
                                  ? Colors.success
                                  : status === "no"
                                  ? Colors.error
                                  : Colors.warning
                                : theme.backgroundAlt,
                            borderColor:
                              status === "yes"
                                ? Colors.success
                                : status === "no"
                                ? Colors.error
                                : Colors.warning,
                          },
                        ]}
                      >
                        <ThemedText
                          style={[
                            styles.rsvpButtonText,
                            {
                              color: rsvp?.status === status ? "#fff" : theme.text,
                            },
                          ]}
                        >
                          {status === "yes" ? "Yes" : status === "no" ? "No" : "Maybe"}
                        </ThemedText>
                      </Pressable>
                    ))}
                  </View>
                </View>
              );
            })}
          </Card>
        ) : null}

        {event.groups.length > 0 ? (
          <View style={styles.groupsSection}>
            <ThemedText secondary style={styles.groupsLabel}>Groups:</ThemedText>
            <View style={styles.groups}>
              {event.groups.map((group) => (
                <View
                  key={group.id}
                  style={[styles.groupBadge, { backgroundColor: `${theme.primary}15` }]}
                >
                  <ThemedText style={[styles.groupText, { color: theme.primary }]}>
                    {group.name}
                  </ThemedText>
                </View>
              ))}
            </View>
          </View>
        ) : null}
      </View>
    </ScreenScrollView>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  container: {
    paddingBottom: Spacing.xl,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    gap: Spacing.lg,
  },
  dateBox: {
    width: 70,
    height: 70,
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  dateDay: {
    color: "#fff",
    fontSize: 28,
    fontWeight: "700",
  },
  dateMonth: {
    color: "rgba(255,255,255,0.9)",
    fontSize: 13,
    fontWeight: "600",
  },
  headerInfo: {
    flex: 1,
  },
  title: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "700",
  },
  eventType: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 14,
    marginTop: 4,
  },
  content: {
    padding: Spacing.lg,
  },
  infoCard: {
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    fontWeight: "500",
    opacity: 0.7,
  },
  infoValue: {
    fontSize: 15,
    fontWeight: "500",
    marginTop: 2,
  },
  addressText: {
    fontSize: 13,
    marginTop: 2,
  },
  descriptionCard: {
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: Spacing.md,
  },
  description: {
    fontSize: 15,
    lineHeight: 24,
  },
  rsvpCard: {
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  deadline: {
    fontSize: 13,
    marginBottom: Spacing.md,
  },
  athleteRsvp: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.05)",
  },
  athleteInfo: {
    flex: 1,
  },
  athleteName: {
    fontSize: 15,
    fontWeight: "500",
  },
  athleteLevel: {
    fontSize: 12,
    marginTop: 2,
  },
  rsvpButtons: {
    flexDirection: "row",
    gap: Spacing.xs,
  },
  rsvpButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
  },
  rsvpButtonText: {
    fontSize: 13,
    fontWeight: "500",
  },
  groupsSection: {
    marginTop: Spacing.md,
  },
  groupsLabel: {
    fontSize: 13,
    marginBottom: Spacing.xs,
  },
  groups: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.xs,
  },
  groupBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.sm,
  },
  groupText: {
    fontSize: 12,
    fontWeight: "500",
  },
});
