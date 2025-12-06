import React, { useState } from "react";
import {
  View,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  Linking,
  Alert,
  ScrollView,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RouteProp } from "@react-navigation/native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";

import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { useTheme } from "@/hooks/useTheme";
import { teamApiClient } from "@/services/teamApi";
import { useTeamAuthStore } from "@/stores/teamAuthStore";
import { formatDate, parseLocalDate, isSameDay } from "@/utils/date";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { TeamStackParamList } from "@/navigation/TeamNavigator";
import type { RsvpStatus, EventType } from "@/types/teamApi";

type Props = {
  navigation: NativeStackNavigationProp<TeamStackParamList, "TeamEventDetail">;
  route: RouteProp<TeamStackParamList, "TeamEventDetail">;
};

const EVENT_TYPE_CONFIG: Record<EventType, { label: string; bgColor: string; textColor: string }> = {
  competition: { label: "Team Competition", bgColor: "#FEF3C7", textColor: "#92400E" },
  practice: { label: "Practice", bgColor: "#DBEAFE", textColor: "#1E40AF" },
  meeting: { label: "Meeting", bgColor: "#E0E7FF", textColor: "#3730A3" },
  social: { label: "Social", bgColor: "#D1FAE5", textColor: "#065F46" },
  fundraiser: { label: "Fundraiser", bgColor: "#FCE7F3", textColor: "#9D174D" },
  other: { label: "Event", bgColor: "#F3F4F6", textColor: "#374151" },
};

export default function TeamEventDetailScreen({ navigation, route }: Props) {
  const { eventId } = route.params;
  const { theme, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { member, athletes } = useTeamAuthStore();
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

  const memberRsvpMutation = useMutation({
    mutationFn: (status: RsvpStatus) =>
      teamApiClient.memberRsvpToEvent(eventId, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["team-event", eventId] });
      queryClient.invalidateQueries({ queryKey: ["team-events"] });
    },
    onError: (error) => {
      Alert.alert("RSVP Failed", error instanceof Error ? error.message : "Please try again.");
    },
  });

  const handleAthleteRsvp = (athleteId: number, status: RsvpStatus) => {
    rsvpMutation.mutate({ athleteId, status });
  };

  const handleMemberRsvp = (status: RsvpStatus) => {
    memberRsvpMutation.mutate(status);
  };

  const handleOpenMaps = () => {
    const addressParts = [event?.location, event?.address].filter(Boolean);
    const query = addressParts.join(", ");
    if (query) {
      const url = `https://maps.google.com/?q=${encodeURIComponent(query)}`;
      Linking.openURL(url);
    }
  };

  if (isLoading || !event) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.backgroundRoot }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  const hasStartDate = !!event.startDate;
  const startDate = hasStartDate ? parseLocalDate(event.startDate) : null;
  const isValidStartDate = startDate && !isNaN(startDate.getTime());
  const isMultiDay = event.startDate && event.endDate && !isSameDay(event.startDate, event.endDate);
  const typeConfig = EVENT_TYPE_CONFIG[event.eventType] || EVENT_TYPE_CONFIG.other;

  const getAthleteRsvpStatus = (athleteId: number): RsvpStatus | null => {
    const rsvp = event.athleteRsvps?.find((r) => r.athleteId === athleteId);
    return rsvp?.status || null;
  };

  const getMemberRsvpStatus = (): RsvpStatus | null => {
    return event.userRsvp?.status || null;
  };

  const formatEventTime = () => {
    if (event.isAllDay) return "All Day";
    const parts: string[] = [];
    if (event.startTime) {
      const [h, m] = event.startTime.split(":").map(Number);
      const d = new Date();
      d.setHours(h, m);
      parts.push(d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }));
    }
    if (event.endTime) {
      const [h, m] = event.endTime.split(":").map(Number);
      const d = new Date();
      d.setHours(h, m);
      parts.push(d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }));
    }
    return parts.length === 2 ? `${parts[0]} - ${parts[1]}` : parts[0] || "";
  };

  const rsvpDeadlinePassed = event.rsvpDeadline ? new Date(event.rsvpDeadline) < new Date() : false;

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
      <LinearGradient
        colors={["#0297db", "#0277b0"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.heroHeader, { paddingTop: insets.top + Spacing.md }]}
      >
        <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
          <Feather name="arrow-left" size={24} color="#FFFFFF" />
        </Pressable>

        <View style={styles.heroContent}>
          {isValidStartDate ? (
            <View style={styles.heroDateBadge}>
              <ThemedText style={styles.heroDateMonth} lightColor="#FFFFFF" darkColor="#FFFFFF">
                {startDate.toLocaleDateString("en-US", { month: "short" }).toUpperCase()}
              </ThemedText>
              <ThemedText style={styles.heroDateDay} lightColor="#FFFFFF" darkColor="#FFFFFF">
                {startDate.getDate()}
                {isMultiDay ? `-${parseLocalDate(event.endDate!).getDate()}` : ""}
              </ThemedText>
            </View>
          ) : null}

          <View style={styles.heroTitleContainer}>
            <ThemedText style={styles.heroTitle} lightColor="#FFFFFF" darkColor="#FFFFFF">
              {event.title}
            </ThemedText>
            <View style={styles.heroBadges}>
              {event.rsvpEnabled ? (
                <View style={styles.rsvpRequiredBadge}>
                  <ThemedText style={styles.rsvpRequiredText}>RSVP Required</ThemedText>
                </View>
              ) : null}
              <View style={[styles.typeBadge, { backgroundColor: typeConfig.bgColor }]}>
                <ThemedText style={[styles.typeText, { color: typeConfig.textColor }]}>
                  {typeConfig.label}
                </ThemedText>
              </View>
            </View>
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scrollContent}
        contentContainerStyle={[styles.scrollContentContainer, { paddingBottom: insets.bottom + Spacing.xl }]}
        showsVerticalScrollIndicator={false}
      >
        {event.description ? (
          <ThemedText style={styles.description}>{event.description}</ThemedText>
        ) : null}

        <Card style={styles.infoCard}>
          <View style={styles.infoRow}>
            <View style={[styles.infoIconContainer, { backgroundColor: `${theme.primary}15` }]}>
              <Feather name="clock" size={20} color={theme.primary} />
            </View>
            <View style={styles.infoTextContainer}>
              <ThemedText style={styles.infoLabel}>Date & Time</ThemedText>
              <ThemedText style={styles.infoValue}>
                {isValidStartDate ? formatDate(event.startDate, "long") : "Date TBD"}
                {isMultiDay ? ` - ${formatDate(event.endDate, "long")}` : ""}
              </ThemedText>
              {formatEventTime() ? (
                <ThemedText secondary style={styles.infoSubvalue}>
                  {formatEventTime()}
                </ThemedText>
              ) : null}
            </View>
          </View>
        </Card>

        {event.location || event.address ? (
          <Card style={styles.infoCard}>
            <View style={styles.infoRow}>
              <View style={[styles.infoIconContainer, { backgroundColor: `${theme.primary}15` }]}>
                <Feather name="map-pin" size={20} color={theme.primary} />
              </View>
              <View style={styles.infoTextContainer}>
                <ThemedText style={styles.infoLabel}>Location</ThemedText>
                {event.location ? (
                  <ThemedText style={styles.infoValue}>{event.location}</ThemedText>
                ) : null}
                {event.address ? (
                  <ThemedText secondary style={styles.infoSubvalue}>{event.address}</ThemedText>
                ) : null}
              </View>
            </View>
            {(event.location || event.address) ? (
              <Pressable
                onPress={handleOpenMaps}
                style={[styles.directionsButton, { backgroundColor: theme.primary }]}
              >
                <Feather name="navigation" size={16} color="#FFFFFF" />
                <ThemedText style={styles.directionsButtonText} lightColor="#FFFFFF" darkColor="#FFFFFF">
                  Get Directions
                </ThemedText>
              </Pressable>
            ) : null}
          </Card>
        ) : null}

        {event.distanceMiles ? (
          <Card style={styles.infoCard}>
            <View style={styles.infoRow}>
              <View style={[styles.infoIconContainer, { backgroundColor: `${theme.primary}15` }]}>
                <Feather name="truck" size={20} color={theme.primary} />
              </View>
              <View style={styles.infoTextContainer}>
                <ThemedText style={styles.infoLabel}>Travel Distance</ThemedText>
                <ThemedText style={styles.infoValue}>
                  {event.distanceMiles.toFixed(1)} miles
                  {event.durationMinutes ? ` (approx. ${event.durationMinutes} min drive)` : ""}
                </ThemedText>
              </View>
            </View>
          </Card>
        ) : null}

        {event.rsvpEnabled ? (
          <Card style={styles.rsvpCard}>
            <ThemedText style={styles.rsvpCardTitle}>Your RSVP</ThemedText>
            {event.rsvpDeadline ? (
              <ThemedText secondary style={styles.rsvpDeadlineText}>
                {rsvpDeadlinePassed ? "RSVP deadline has passed" : `RSVP by ${formatDate(event.rsvpDeadline, "medium")}`}
              </ThemedText>
            ) : null}

            <View style={styles.memberRsvpButtons}>
              {(["yes", "maybe", "no"] as const).map((status) => {
                const currentStatus = getMemberRsvpStatus();
                const isActive = currentStatus === status;
                const isPending = memberRsvpMutation.isPending;

                return (
                  <Pressable
                    key={status}
                    onPress={() => handleMemberRsvp(status)}
                    disabled={isPending || rsvpDeadlinePassed}
                    style={({ pressed }) => [
                      styles.memberRsvpButton,
                      isActive && styles.memberRsvpButtonActive,
                      isActive && status === "yes" && { backgroundColor: "#10B98115", borderColor: "#10B981" },
                      isActive && status === "no" && { backgroundColor: "#EF444415", borderColor: "#EF4444" },
                      isActive && status === "maybe" && { backgroundColor: "#F59E0B15", borderColor: "#F59E0B" },
                      !isActive && { borderColor: isDark ? theme.border : "#E5E7EB" },
                      (pressed || isPending) && { opacity: 0.7 },
                      rsvpDeadlinePassed && { opacity: 0.5 },
                    ]}
                  >
                    <Feather
                      name={status === "yes" ? "check-circle" : status === "no" ? "x-circle" : "help-circle"}
                      size={18}
                      color={
                        isActive
                          ? status === "yes"
                            ? "#10B981"
                            : status === "no"
                            ? "#EF4444"
                            : "#F59E0B"
                          : theme.textSecondary
                      }
                    />
                    <ThemedText
                      style={[
                        styles.memberRsvpButtonText,
                        isActive && status === "yes" && { color: "#10B981" },
                        isActive && status === "no" && { color: "#EF4444" },
                        isActive && status === "maybe" && { color: "#F59E0B" },
                      ]}
                    >
                      {status === "yes" ? "Yes, I'll attend" : status === "no" ? "No, I can't" : "Maybe"}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>
          </Card>
        ) : null}

        {event.rsvpEnabled && athletes.length > 0 ? (
          <View style={styles.athleteRsvpSection}>
            <ThemedText style={styles.sectionTitle}>Athlete RSVPs</ThemedText>

            {athletes.map((athlete) => {
              const currentStatus = getAthleteRsvpStatus(athlete.id);
              const isPending = rsvpMutation.isPending;

              return (
                <Card key={athlete.id} style={styles.athleteCard}>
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

                  <View style={styles.athleteRsvpButtons}>
                    {(["yes", "maybe", "no"] as const).map((status) => {
                      const isActive = currentStatus === status;

                      return (
                        <Pressable
                          key={status}
                          onPress={() => handleAthleteRsvp(athlete.id, status)}
                          disabled={isPending || rsvpDeadlinePassed}
                          style={({ pressed }) => [
                            styles.athleteRsvpButton,
                            isActive && status === "yes" && { backgroundColor: "#10B981", borderColor: "#10B981" },
                            isActive && status === "no" && { backgroundColor: "#EF4444", borderColor: "#EF4444" },
                            isActive && status === "maybe" && { backgroundColor: "#F59E0B", borderColor: "#F59E0B" },
                            !isActive && { borderColor: isDark ? theme.border : "#E5E7EB" },
                            (pressed || isPending) && { opacity: 0.7 },
                            rsvpDeadlinePassed && { opacity: 0.5 },
                          ]}
                        >
                          <ThemedText
                            style={[
                              styles.athleteRsvpButtonText,
                              isActive && { color: "#FFFFFF" },
                            ]}
                          >
                            {status === "yes" ? "Going" : status === "no" ? "Not Going" : "Maybe"}
                          </ThemedText>
                        </Pressable>
                      );
                    })}
                  </View>
                </Card>
              );
            })}
          </View>
        ) : null}

        {event.groups && event.groups.length > 0 ? (
          <View style={styles.groupsSection}>
            <ThemedText style={styles.sectionTitle}>Invited Groups</ThemedText>
            <View style={styles.groupsList}>
              {event.groups.map((group) => (
                <View
                  key={group.id}
                  style={[styles.groupBadge, { backgroundColor: theme.backgroundDefault }]}
                >
                  <ThemedText secondary style={styles.groupText}>{group.name}</ThemedText>
                </View>
              ))}
            </View>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  heroHeader: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  backButton: {
    marginBottom: Spacing.lg,
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: -Spacing.sm,
  },
  heroContent: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.lg,
  },
  heroDateBadge: {
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    alignItems: "center",
    minWidth: 70,
  },
  heroDateMonth: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1,
  },
  heroDateDay: {
    fontSize: 32,
    fontWeight: "700",
    lineHeight: 38,
  },
  heroTitleContainer: {
    flex: 1,
    gap: Spacing.sm,
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: "700",
    lineHeight: 30,
  },
  heroBadges: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.xs,
  },
  rsvpRequiredBadge: {
    backgroundColor: "rgba(255, 255, 255, 0.25)",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.xs,
  },
  rsvpRequiredText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#FFFFFF",
    letterSpacing: 0.5,
  },
  typeBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.xs,
  },
  typeText: {
    fontSize: 11,
    fontWeight: "600",
  },
  scrollContent: {
    flex: 1,
  },
  scrollContentContainer: {
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: Spacing.sm,
  },
  infoCard: {
    padding: Spacing.lg,
  },
  infoRow: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  infoIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  infoTextContainer: {
    flex: 1,
    justifyContent: "center",
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 15,
    lineHeight: 21,
  },
  infoSubvalue: {
    fontSize: 14,
    marginTop: 2,
  },
  directionsButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    marginTop: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    borderRadius: BorderRadius.sm,
  },
  directionsButtonText: {
    fontSize: 14,
    fontWeight: "600",
  },
  rsvpCard: {
    padding: Spacing.lg,
  },
  rsvpCardTitle: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: Spacing.xs,
  },
  rsvpDeadlineText: {
    fontSize: 13,
    marginBottom: Spacing.md,
  },
  memberRsvpButtons: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  memberRsvpButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.xs,
    paddingVertical: Spacing.sm + 2,
    borderWidth: 1.5,
    borderRadius: BorderRadius.sm,
  },
  memberRsvpButtonActive: {
    borderWidth: 2,
  },
  memberRsvpButtonText: {
    fontSize: 12,
    fontWeight: "600",
  },
  athleteRsvpSection: {
    marginTop: Spacing.md,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: Spacing.md,
  },
  athleteCard: {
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
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  athleteInitial: {
    fontSize: 18,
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
    fontSize: 13,
    marginTop: 2,
  },
  athleteRsvpButtons: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  athleteRsvpButton: {
    flex: 1,
    paddingVertical: Spacing.sm,
    borderWidth: 1.5,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
  },
  athleteRsvpButtonText: {
    fontSize: 13,
    fontWeight: "600",
  },
  groupsSection: {
    marginTop: Spacing.md,
  },
  groupsList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.xs,
  },
  groupBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    borderRadius: BorderRadius.sm,
  },
  groupText: {
    fontSize: 13,
  },
});
