import React, { useState } from "react";
import { View, StyleSheet, Pressable, ActivityIndicator, Linking, Alert } from "react-native";
import { Feather } from "@expo/vector-icons";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RouteProp } from "@react-navigation/native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ScreenScrollView } from "@/components/ScreenScrollView";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { teamApiClient } from "@/services/teamApi";
import { useTeamAuthStore } from "@/stores/teamAuthStore";
import { formatDate, parseLocalDate } from "@/utils/date";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { TeamStackParamList } from "@/navigation/TeamNavigator";
import type { RsvpStatus } from "@/types/teamApi";

type Props = {
  navigation: NativeStackNavigationProp<TeamStackParamList, "TeamEventDetail">;
  route: RouteProp<TeamStackParamList, "TeamEventDetail">;
};

export default function TeamEventDetailScreen({ navigation, route }: Props) {
  const { eventId } = route.params;
  const { theme, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { athletes } = useTeamAuthStore();
  const queryClient = useQueryClient();

  const { data: event, isLoading } = useQuery({
    queryKey: ["team-event", eventId],
    queryFn: () => teamApiClient.getEvent(eventId),
  });

  const rsvpMutation = useMutation({
    mutationFn: ({ athleteId, status }: { athleteId: number; status: RsvpStatus }) =>
      teamApiClient.rsvpToEvent(eventId, { athleteId, status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["team-event", eventId] });
      queryClient.invalidateQueries({ queryKey: ["team-events"] });
    },
    onError: (error) => {
      Alert.alert("RSVP Failed", error instanceof Error ? error.message : "Please try again.");
    },
  });

  const handleRsvp = (athleteId: number, status: RsvpStatus) => {
    rsvpMutation.mutate({ athleteId, status });
  };

  const handleOpenMaps = () => {
    if (event?.address) {
      const url = `https://maps.google.com/?q=${encodeURIComponent(event.address)}`;
      Linking.openURL(url);
    }
  };

  if (isLoading || !event) {
    return (
      <View style={[
        styles.loadingContainer, 
        { 
          backgroundColor: theme.backgroundRoot,
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
        }
      ]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  const hasStartDate = !!event.startDate;
  const hasEndDate = !!event.endDate;
  const startDate = hasStartDate ? parseLocalDate(event.startDate) : null;
  const endDate = hasEndDate ? parseLocalDate(event.endDate) : null;
  const isValidStartDate = startDate && !isNaN(startDate.getTime());
  const isValidEndDate = endDate && !isNaN(endDate.getTime());

  const getAthleteRsvpStatus = (athleteId: number): RsvpStatus | null => {
    const rsvp = event.athleteRsvps?.find((r) => r.athleteId === athleteId);
    return rsvp?.status || null;
  };

  return (
    <ScreenScrollView>
      <View style={styles.container}>
        {isValidStartDate ? (
          <View style={[styles.dateHeader, { backgroundColor: `${theme.primary}15` }]}>
            <ThemedText style={[styles.dateMonth, { color: theme.primary }]}>
              {startDate.toLocaleDateString("en-US", { month: "short" }).toUpperCase()}
            </ThemedText>
            <ThemedText style={[styles.dateDay, { color: theme.primary }]}>
              {startDate.getDate()}
            </ThemedText>
            <ThemedText style={[styles.dateYear, { color: theme.primary }]}>
              {startDate.getFullYear()}
            </ThemedText>
          </View>
        ) : (
          <View style={[styles.dateHeader, { backgroundColor: `${theme.primary}15` }]}>
            <Feather name="calendar" size={32} color={theme.primary} />
          </View>
        )}

        <ThemedText style={styles.title}>
          {event.title}
        </ThemedText>

        {event.eventType ? (
          <View style={[styles.typeBadge, { backgroundColor: theme.backgroundDefault }]}>
            <ThemedText secondary style={styles.typeText}>
              {event.eventType.charAt(0).toUpperCase() + event.eventType.slice(1)}
            </ThemedText>
          </View>
        ) : null}

        <View style={styles.infoSection}>
          {isValidStartDate ? (
            <View style={styles.infoRow}>
              <Feather name="clock" size={18} color={theme.textSecondary} />
              <View style={styles.infoContent}>
                <ThemedText style={styles.infoLabel}>Date & Time</ThemedText>
                <ThemedText secondary style={styles.infoValue}>
                  {formatDate(event.startDate, "long")}
                </ThemedText>
                {event.isAllDay ? (
                  <ThemedText secondary style={styles.infoValue}>All Day</ThemedText>
                ) : null}
              </View>
            </View>
          ) : null}

          {event.location ? (
            <Pressable onPress={handleOpenMaps} style={styles.infoRow}>
              <Feather name="map-pin" size={18} color={theme.textSecondary} />
              <View style={styles.infoContent}>
                <ThemedText style={styles.infoLabel}>Location</ThemedText>
                <ThemedText secondary style={styles.infoValue}>
                  {event.location}
                </ThemedText>
                {event.address ? (
                  <ThemedText style={[styles.mapLink, { color: theme.primary }]}>
                    Open in Maps
                  </ThemedText>
                ) : null}
              </View>
            </Pressable>
          ) : null}

          {event.distanceMiles ? (
            <View style={styles.infoRow}>
              <Feather name="navigation" size={18} color={theme.textSecondary} />
              <View style={styles.infoContent}>
                <ThemedText style={styles.infoLabel}>Travel Info</ThemedText>
                <ThemedText secondary style={styles.infoValue}>
                  {event.distanceMiles.toFixed(1)} miles
                  {event.durationMinutes ? ` (~${event.durationMinutes} min drive)` : ""}
                </ThemedText>
              </View>
            </View>
          ) : null}
        </View>

        {event.description ? (
          <View style={styles.descriptionSection}>
            <ThemedText style={styles.sectionTitle}>
              Description
            </ThemedText>
            <ThemedText style={styles.description}>{event.description}</ThemedText>
          </View>
        ) : null}

        {event.rsvpEnabled && athletes.length > 0 ? (
          <View style={styles.rsvpSection}>
            <ThemedText style={styles.sectionTitle}>
              RSVP for Athletes
            </ThemedText>
            {event.rsvpDeadline ? (
              <ThemedText secondary style={styles.rsvpDeadline}>
                RSVP by {formatDate(event.rsvpDeadline, "medium")}
              </ThemedText>
            ) : null}
            
            {athletes.map((athlete) => {
              const currentStatus = getAthleteRsvpStatus(athlete.id);

              return (
                <Card key={athlete.id} style={styles.athleteRsvpCard}>
                  <View style={styles.athleteHeader}>
                    <View style={[styles.athleteAvatar, { backgroundColor: `${theme.primary}15` }]}>
                      <ThemedText style={[styles.athleteInitial, { color: theme.primary }]}>
                        {athlete.firstName?.[0]?.toUpperCase() || "A"}
                      </ThemedText>
                    </View>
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
                  </View>

                  <View style={styles.rsvpButtons}>
                    {(["yes", "maybe", "no"] as RsvpStatus[]).map((status) => (
                      <Pressable
                        key={status}
                        onPress={() => handleRsvp(athlete.id, status)}
                        disabled={rsvpMutation.isPending}
                        style={[
                          styles.rsvpButton,
                          currentStatus === status && styles.rsvpButtonActive,
                          currentStatus === status && {
                            backgroundColor:
                              status === "yes"
                                ? "#10B98120"
                                : status === "maybe"
                                ? "#F59E0B20"
                                : "#EF444420",
                            borderColor:
                              status === "yes"
                                ? "#10B981"
                                : status === "maybe"
                                ? "#F59E0B"
                                : "#EF4444",
                          },
                          { borderColor: isDark ? theme.border : "#E5E7EB" },
                        ]}
                      >
                        <ThemedText
                          style={[
                            styles.rsvpButtonText,
                            currentStatus === status && {
                              color:
                                status === "yes"
                                  ? "#10B981"
                                  : status === "maybe"
                                  ? "#F59E0B"
                                  : "#EF4444",
                            },
                          ]}
                        >
                          {status === "yes" ? "Going" : status === "maybe" ? "Maybe" : "Not Going"}
                        </ThemedText>
                      </Pressable>
                    ))}
                  </View>
                </Card>
              );
            })}
          </View>
        ) : null}

        {event.groups && event.groups.length > 0 ? (
          <View style={styles.groupsSection}>
            <ThemedText style={styles.sectionTitle}>
              Groups
            </ThemedText>
            <View style={styles.groupsList}>
              {event.groups.map((group) => (
                <View
                  key={group.id}
                  style={[styles.groupBadge, { backgroundColor: theme.backgroundDefault }]}
                >
                  <ThemedText secondary style={styles.groupText}>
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
  container: {
    flex: 1,
    paddingVertical: Spacing.lg,
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  dateHeader: {
    alignSelf: "flex-start",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.lg,
  },
  dateMonth: {
    fontSize: 12,
    fontWeight: "600",
  },
  dateDay: {
    fontSize: 28,
    fontWeight: "700",
  },
  dateYear: {
    fontSize: 12,
  },
  title: {
    marginBottom: Spacing.sm,
  },
  typeBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.xs,
    marginBottom: Spacing.lg,
  },
  typeText: {
    fontSize: 12,
  },
  infoSection: {
    gap: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  infoRow: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 14,
    lineHeight: 20,
  },
  mapLink: {
    fontSize: 13,
    fontWeight: "600",
    marginTop: 4,
  },
  descriptionSection: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    marginBottom: Spacing.sm,
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
  },
  rsvpSection: {
    marginBottom: Spacing.xl,
  },
  rsvpDeadline: {
    fontSize: 13,
    marginBottom: Spacing.md,
  },
  athleteRsvpCard: {
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  athleteHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  athleteAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  athleteInitial: {
    fontSize: 16,
    fontWeight: "600",
  },
  athleteInfo: {
    flex: 1,
  },
  athleteName: {
    fontSize: 15,
    fontWeight: "600",
  },
  athleteLevel: {
    fontSize: 12,
  },
  rsvpButtons: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  rsvpButton: {
    flex: 1,
    paddingVertical: Spacing.sm,
    borderWidth: 1,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
  },
  rsvpButtonActive: {
    borderWidth: 2,
  },
  rsvpButtonText: {
    fontSize: 13,
    fontWeight: "600",
  },
  groupsSection: {
    marginBottom: Spacing.xl,
  },
  groupsList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.xs,
  },
  groupBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.xs,
  },
  groupText: {
    fontSize: 12,
  },
});
