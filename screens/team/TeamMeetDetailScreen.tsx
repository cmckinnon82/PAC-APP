import React, { useState } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  Pressable,
  Linking,
  ActivityIndicator,
  Alert,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import { useTheme } from "@/hooks/useTheme";
import { useScreenInsets } from "@/hooks/useScreenInsets";
import { useTeamAuthStore } from "@/stores/teamAuthStore";
import { useTeamEvent, useTeamEventRsvp } from "@/hooks/useTeamApi";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { Spacing, BorderRadius } from "@/constants/theme";
import { formatDate, getDayOfMonth, getMonthAbbrev } from "@/utils/date";
import type { TeamStackParamList } from "@/navigation/TeamNavigator";
import type { RsvpStatus } from "@/types/teamApi";

type RouteParams = RouteProp<TeamStackParamList, "TeamMeetDetail">;

export default function TeamMeetDetailScreen() {
  const { theme, isDark } = useTheme();
  const { paddingTop, paddingBottom } = useScreenInsets();
  const navigation = useNavigation<NativeStackNavigationProp<TeamStackParamList>>();
  const route = useRoute<RouteParams>();
  const { athletes } = useTeamAuthStore();

  const eventId = route.params?.eventId;
  const { data: event, isLoading, error } = useTeamEvent(eventId);
  const rsvpMutation = useTeamEventRsvp(eventId);

  const [pendingRsvps, setPendingRsvps] = useState<Record<number, boolean>>({});

  const isMultiDay = event?.startDate && event?.endDate && event.startDate !== event.endDate;

  const yesCount = event?.athleteRsvps?.filter(r => r.status === "yes").length || 0;

  const normalizeLevel = (levelStr: string): string => {
    const normalized = levelStr.toLowerCase().trim().replace(/\s+/g, " ");
    const match = normalized.match(/(?:level\s*)?(\d+)/);
    if (match) {
      return match[1];
    }
    return normalized;
  };

  const meetLevelNumbers = (event?.levelSchedules || [])
    .map(s => normalizeLevel(s.levelName))
    .filter(l => l !== "");
  
  const eligibleAthletes = (athletes || []).filter((athlete) => {
    const athleteLevel = normalizeLevel(athlete.level || athlete.levelName || "");
    if (!athleteLevel) return false;
    return meetLevelNumbers.includes(athleteLevel);
  });

  const ineligibleAthletes = (athletes || []).filter((athlete) => {
    const athleteLevel = normalizeLevel(athlete.level || athlete.levelName || "");
    if (!athleteLevel) return true;
    return !meetLevelNumbers.includes(athleteLevel);
  });

  const handleRsvp = async (athleteId: number, status: RsvpStatus) => {
    if (pendingRsvps[athleteId]) return;
    
    setPendingRsvps(prev => ({ ...prev, [athleteId]: true }));
    try {
      await rsvpMutation.mutateAsync({ athleteId, status });
    } catch (err) {
      Alert.alert("Error", "Failed to update RSVP. Please try again.");
    } finally {
      setPendingRsvps(prev => ({ ...prev, [athleteId]: false }));
    }
  };

  const handleGetDirections = () => {
    if (event?.address) {
      const url = `https://maps.google.com/?q=${encodeURIComponent(event.address)}`;
      Linking.openURL(url);
    }
  };

  const handleEnterScores = () => {
    if (event) {
      navigation.navigate("TeamMeetScores" as any, { eventId: event.id });
    }
  };

  const formatTimeDisplay = (time: string | undefined | null): string => {
    if (!time) return "--";
    const timeLower = time.toLowerCase().trim();
    if (timeLower.endsWith("am") || timeLower.endsWith("pm")) {
      return time;
    }
    const parts = timeLower.split(":");
    if (parts.length < 2) return time;
    const h = parseInt(parts[0]);
    const m = parts[1].replace(/[^\d]/g, "");
    if (isNaN(h)) return time;
    const ampm = h >= 12 ? "pm" : "am";
    const h12 = h % 12 || 12;
    return `${h12}:${m.padStart(2, "0")}${ampm}`;
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.primary }]}>
        <View style={[styles.header, { paddingTop: paddingTop + Spacing.sm }]}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
            <Feather name="arrow-left" size={24} color="#FFFFFF" />
            <ThemedText style={styles.backText} lightColor="#FFFFFF" darkColor="#FFFFFF">
              Back
            </ThemedText>
          </Pressable>
        </View>
        <View style={[styles.loadingContainer, { backgroundColor: theme.backgroundRoot }]}>
          <ActivityIndicator size="large" color={theme.primary} />
          <ThemedText style={styles.loadingText}>Loading event details...</ThemedText>
        </View>
      </View>
    );
  }

  if (error || !event) {
    return (
      <View style={[styles.container, { backgroundColor: theme.primary }]}>
        <View style={[styles.header, { paddingTop: paddingTop + Spacing.sm }]}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
            <Feather name="arrow-left" size={24} color="#FFFFFF" />
            <ThemedText style={styles.backText} lightColor="#FFFFFF" darkColor="#FFFFFF">
              Back
            </ThemedText>
          </Pressable>
        </View>
        <View style={[styles.loadingContainer, { backgroundColor: theme.backgroundRoot }]}>
          <Feather name="alert-circle" size={48} color={theme.textSecondary} />
          <ThemedText style={styles.errorText}>Unable to load event details</ThemedText>
          <Pressable onPress={() => navigation.goBack()} style={[styles.retryButton, { backgroundColor: theme.primary }]}>
            <ThemedText style={styles.retryButtonText} lightColor="#FFFFFF" darkColor="#FFFFFF">Go Back</ThemedText>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.primary }]}>
      <View style={[styles.header, { paddingTop: paddingTop + Spacing.sm }]}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
          <Feather name="arrow-left" size={24} color="#FFFFFF" />
          <ThemedText style={styles.backText} lightColor="#FFFFFF" darkColor="#FFFFFF">
            Back to Competitions
          </ThemedText>
        </Pressable>
      </View>

      <ScrollView
        style={[styles.content, { backgroundColor: theme.backgroundRoot }]}
        contentContainerStyle={[styles.scrollContent, { paddingBottom }]}
      >
        <View style={[styles.heroCard, { backgroundColor: theme.primary }]}>
          {event.startDate ? (
            <View style={styles.heroDateBadge}>
              <ThemedText style={styles.heroMonth} lightColor="#FFFFFF" darkColor="#FFFFFF">
                {getMonthAbbrev(event.startDate)}
              </ThemedText>
              <ThemedText style={styles.heroDay} lightColor="#FFFFFF" darkColor="#FFFFFF">
                {getDayOfMonth(event.startDate)}
              </ThemedText>
              {isMultiDay && event.endDate ? (
                <ThemedText style={styles.heroEndDate} lightColor="rgba(255,255,255,0.8)" darkColor="rgba(255,255,255,0.8)">
                  - {getMonthAbbrev(event.endDate)} {getDayOfMonth(event.endDate)}
                </ThemedText>
              ) : null}
            </View>
          ) : null}

          <View style={[styles.heroContent, !event.startDate && styles.heroContentFull]}>
            <View style={styles.heroTitleRow}>
              <Feather name="award" size={20} color="#FFFFFF" />
              <ThemedText style={styles.heroTitle} lightColor="#FFFFFF" darkColor="#FFFFFF">
                {event.title}
              </ThemedText>
            </View>

            <View style={styles.heroBadges}>
              {event.rsvpEnabled ? (
                <View style={[styles.badge, { backgroundColor: "#F59E0B" }]}>
                  <ThemedText style={styles.badgeText}>RSVP Required</ThemedText>
                </View>
              ) : null}
              <View style={styles.attendeeCount}>
                <Feather name="users" size={14} color="rgba(255,255,255,0.9)" />
                <ThemedText style={styles.attendeeText} lightColor="rgba(255,255,255,0.9)" darkColor="rgba(255,255,255,0.9)">
                  {yesCount} attending
                </ThemedText>
              </View>
            </View>
          </View>
        </View>

        <Pressable
          onPress={handleEnterScores}
          style={[styles.scoresButton, { backgroundColor: "#F59E0B" }]}
        >
          <Feather name="award" size={20} color="#FFFFFF" />
          <ThemedText style={styles.scoresButtonText}>Enter Meet Scores</ThemedText>
        </Pressable>

        {event.description ? (
          <ThemedText style={styles.description}>{event.description}</ThemedText>
        ) : null}

        <Card style={styles.infoCard}>
          <View style={styles.infoRow}>
            <View style={[styles.infoIcon, { backgroundColor: `${theme.primary}15` }]}>
              <Feather name="clock" size={20} color={theme.primary} />
            </View>
            <View style={styles.infoContent}>
              <ThemedText style={styles.infoLabel}>Date & Time</ThemedText>
              <ThemedText style={styles.infoValue}>
                {(() => {
                  const startFormatted = formatDate(event.startDate, "long");
                  const endFormatted = isMultiDay && event.endDate ? formatDate(event.endDate, "long") : "";
                  if (startFormatted && endFormatted) {
                    return `${startFormatted} -\n${endFormatted}`;
                  } else if (startFormatted) {
                    return startFormatted;
                  } else if (event.startDate) {
                    return event.startDate;
                  }
                  return "Date TBD";
                })()}
              </ThemedText>
              {event.isAllDay ? (
                <View style={[styles.allDayBadge, { backgroundColor: theme.backgroundSecondary }]}>
                  <ThemedText secondary style={styles.allDayText}>All Day Event</ThemedText>
                </View>
              ) : null}
            </View>
          </View>
        </Card>

        {event.scratchDate ? (
          <Card style={styles.infoCard}>
            <View style={styles.infoRow}>
              <View style={[styles.infoIcon, { backgroundColor: "#EF444415" }]}>
                <Feather name="alert-circle" size={20} color="#EF4444" />
              </View>
              <View style={styles.infoContent}>
                <ThemedText style={styles.infoLabel}>Scratch Deadline</ThemedText>
                <ThemedText style={[styles.infoValue, { color: "#EF4444" }]}>
                  {formatDate(event.scratchDate, "long")}
                </ThemedText>
                <ThemedText secondary style={styles.scratchNote}>
                  Submit scratches before this date to avoid penalties
                </ThemedText>
              </View>
            </View>
          </Card>
        ) : null}

        <Card style={styles.infoCard}>
          <View style={styles.infoRow}>
            <View style={[styles.infoIcon, { backgroundColor: `${theme.primary}15` }]}>
              <Feather name="map-pin" size={20} color={theme.primary} />
            </View>
            <View style={styles.infoContent}>
              <ThemedText style={styles.infoLabel}>Location</ThemedText>
              <ThemedText style={styles.infoValue}>{event.location}</ThemedText>
              {event.address ? (
                <ThemedText secondary style={styles.addressText}>{event.address}</ThemedText>
              ) : null}
              {event.address ? (
                <Pressable
                  onPress={handleGetDirections}
                  style={[styles.directionsButton, { backgroundColor: theme.primary }]}
                >
                  <Feather name="navigation" size={14} color="#FFFFFF" />
                  <ThemedText style={styles.directionsText}>Get Directions</ThemedText>
                </Pressable>
              ) : null}
            </View>
          </View>
        </Card>

        {athletes && athletes.length > 0 && meetLevels.length > 0 ? (
          <Card style={styles.eligibleCard}>
            <View style={styles.eligibleHeader}>
              <Feather name="check-circle" size={18} color="#10B981" />
              <ThemedText style={styles.eligibleTitle}>Your Athletes at This Meet</ThemedText>
            </View>
            
            {eligibleAthletes.length > 0 ? (
              <View style={styles.eligibleSection}>
                <ThemedText secondary style={styles.eligibleSectionLabel}>
                  Eligible to Compete
                </ThemedText>
                {eligibleAthletes.map((athlete) => (
                  <View key={athlete.id} style={styles.eligibleAthleteRow}>
                    <View style={[styles.eligibleBadge, { backgroundColor: "#10B98115" }]}>
                      <Feather name="check" size={12} color="#10B981" />
                    </View>
                    <ThemedText style={styles.eligibleAthleteName}>
                      {athlete.firstName} {athlete.lastName}
                    </ThemedText>
                    <ThemedText secondary style={styles.eligibleAthleteLevel}>
                      {athlete.level || athlete.levelName}
                    </ThemedText>
                  </View>
                ))}
              </View>
            ) : null}

            {ineligibleAthletes.length > 0 ? (
              <View style={[styles.eligibleSection, eligibleAthletes.length > 0 && { marginTop: Spacing.md }]}>
                <ThemedText secondary style={styles.eligibleSectionLabel}>
                  Not in This Meet's Levels
                </ThemedText>
                {ineligibleAthletes.map((athlete) => (
                  <View key={athlete.id} style={styles.eligibleAthleteRow}>
                    <View style={[styles.eligibleBadge, { backgroundColor: "rgba(0,0,0,0.05)" }]}>
                      <Feather name="minus" size={12} color={theme.textSecondary} />
                    </View>
                    <ThemedText secondary style={styles.eligibleAthleteName}>
                      {athlete.firstName} {athlete.lastName}
                    </ThemedText>
                    <ThemedText secondary style={styles.eligibleAthleteLevel}>
                      {athlete.level || athlete.levelName || "No level"}
                    </ThemedText>
                  </View>
                ))}
              </View>
            ) : null}
          </Card>
        ) : null}

        <Card style={styles.rsvpCard}>
          <View style={styles.rsvpHeader}>
            <Feather name="users" size={18} color={theme.text} />
            <ThemedText style={styles.rsvpTitle}>Athlete RSVPs</ThemedText>
          </View>
          <ThemedText secondary style={styles.rsvpSubtitle}>
            RSVP for each of your eligible athletes
          </ThemedText>

          {(event.athleteRsvps || []).map((rsvp) => {
            const isPending = pendingRsvps[rsvp.athleteId];
            return (
              <View key={rsvp.athleteId} style={styles.athleteRsvpRow}>
                <View style={styles.athleteInfo}>
                  <View style={[styles.athleteAvatar, { backgroundColor: theme.backgroundSecondary }]}>
                    <Feather name="user" size={16} color={theme.textSecondary} />
                  </View>
                  <ThemedText style={styles.athleteName}>{rsvp.athleteName}</ThemedText>
                </View>
                <View style={styles.rsvpButtons}>
                  <Pressable
                    onPress={() => handleRsvp(rsvp.athleteId, "yes")}
                    disabled={isPending}
                    style={({ pressed }) => [
                      styles.rsvpButton,
                      rsvp.status === "yes" && styles.rsvpButtonYesActive,
                      rsvp.status !== "yes" && styles.rsvpButtonInactive,
                      (pressed || isPending) && { opacity: 0.7 },
                    ]}
                  >
                    {isPending ? (
                      <ActivityIndicator size={14} color={rsvp.status === "yes" ? "#FFFFFF" : theme.textSecondary} />
                    ) : (
                      <Feather name="check" size={14} color={rsvp.status === "yes" ? "#FFFFFF" : theme.textSecondary} />
                    )}
                    <ThemedText style={[styles.rsvpButtonText, rsvp.status === "yes" && styles.rsvpButtonTextActive]}>
                      Yes
                    </ThemedText>
                  </Pressable>
                  <Pressable
                    onPress={() => handleRsvp(rsvp.athleteId, "no")}
                    disabled={isPending}
                    style={({ pressed }) => [
                      styles.rsvpButton,
                      rsvp.status === "no" && styles.rsvpButtonNoActive,
                      rsvp.status !== "no" && styles.rsvpButtonInactive,
                      (pressed || isPending) && { opacity: 0.7 },
                    ]}
                  >
                    {isPending ? (
                      <ActivityIndicator size={14} color={rsvp.status === "no" ? "#FFFFFF" : theme.textSecondary} />
                    ) : (
                      <Feather name="x" size={14} color={rsvp.status === "no" ? "#FFFFFF" : theme.textSecondary} />
                    )}
                    <ThemedText style={[styles.rsvpButtonText, rsvp.status === "no" && styles.rsvpButtonTextActive]}>
                      No
                    </ThemedText>
                  </Pressable>
                </View>
              </View>
            );
          })}
        </Card>

        {event.levelSchedules && event.levelSchedules.length > 0 ? (
          <Card style={styles.scheduleCard}>
            <View style={styles.scheduleHeader}>
              <Feather name="clock" size={18} color={theme.text} />
              <ThemedText style={styles.scheduleTitle}>Schedule by Level</ThemedText>
            </View>
            <ThemedText secondary style={styles.scheduleSubtitle}>
              Check-in, warm-up, and competition times for each level
            </ThemedText>

            <View style={styles.scheduleTable}>
              <View style={[styles.scheduleRow, styles.scheduleHeaderRow]}>
                <ThemedText style={[styles.scheduleCell, styles.scheduleLevelCell]}>Level</ThemedText>
                <ThemedText style={[styles.scheduleCell, styles.scheduleTimeCell]}>Check-in</ThemedText>
                <ThemedText style={[styles.scheduleCell, styles.scheduleTimeCell]}>Warm-up</ThemedText>
                <ThemedText style={[styles.scheduleCell, styles.scheduleTimeCell, { color: theme.primary }]}>Compete</ThemedText>
              </View>

              {event.levelSchedules.map((schedule, index) => {
                const isHighlighted = schedule.levelName === "Level 8";
                return (
                  <View
                    key={schedule.levelId}
                    style={[
                      styles.scheduleRow,
                      isHighlighted && { backgroundColor: `${theme.primary}08` },
                    ]}
                  >
                    <ThemedText
                      style={[
                        styles.scheduleCell,
                        styles.scheduleLevelCell,
                        isHighlighted && { color: theme.primary, fontWeight: "600" },
                      ]}
                    >
                      {schedule.levelName}
                    </ThemedText>
                    <ThemedText style={[styles.scheduleCell, styles.scheduleTimeCell]}>
                      {formatTimeDisplay((schedule as any).checkInTime)}
                    </ThemedText>
                    <ThemedText style={[styles.scheduleCell, styles.scheduleTimeCell]}>
                      {formatTimeDisplay(schedule.warmUpTime)}
                    </ThemedText>
                    <ThemedText
                      style={[
                        styles.scheduleCell,
                        styles.scheduleTimeCell,
                        { color: theme.primary, fontWeight: "500" },
                      ]}
                    >
                      {formatTimeDisplay(schedule.competeTime)}
                    </ThemedText>
                  </View>
                );
              })}
            </View>
          </Card>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
  },
  backText: {
    fontSize: 16,
    marginLeft: Spacing.sm,
  },
  content: {
    flex: 1,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
  },
  scrollContent: {
    padding: Spacing.lg,
  },
  heroCard: {
    flexDirection: "row",
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.lg,
  },
  heroDateBadge: {
    alignItems: "center",
    marginRight: Spacing.lg,
  },
  heroMonth: {
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
  },
  heroDay: {
    fontSize: 32,
    fontWeight: "700",
  },
  heroEndDate: {
    fontSize: 12,
  },
  heroContent: {
    flex: 1,
  },
  heroContentFull: {
    flex: 1,
    marginLeft: 0,
  },
  heroTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: "700",
    marginLeft: Spacing.sm,
  },
  heroBadges: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  badge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
  },
  badgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "600",
  },
  attendeeCount: {
    flexDirection: "row",
    alignItems: "center",
  },
  attendeeText: {
    fontSize: 13,
    marginLeft: Spacing.xs,
  },
  scoresButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.lg,
  },
  scoresButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: Spacing.sm,
  },
  description: {
    fontSize: 15,
    marginBottom: Spacing.lg,
    lineHeight: 22,
  },
  infoCard: {
    marginBottom: Spacing.md,
  },
  infoRow: {
    flexDirection: "row",
  },
  infoIcon: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.full,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: Spacing.xs,
  },
  infoValue: {
    fontSize: 15,
    lineHeight: 22,
  },
  allDayBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
    marginTop: Spacing.sm,
  },
  allDayText: {
    fontSize: 12,
  },
  addressText: {
    fontSize: 14,
    marginTop: Spacing.xs,
  },
  scratchNote: {
    fontSize: 12,
    marginTop: Spacing.xs,
  },
  directionsButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    marginTop: Spacing.md,
  },
  directionsText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "500",
    marginLeft: Spacing.xs,
  },
  eligibleCard: {
    marginBottom: Spacing.md,
  },
  eligibleHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  eligibleTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginLeft: Spacing.sm,
  },
  eligibleSection: {
    
  },
  eligibleSectionLabel: {
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    marginBottom: Spacing.sm,
  },
  eligibleAthleteRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.sm,
  },
  eligibleBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.sm,
  },
  eligibleAthleteName: {
    fontSize: 14,
    fontWeight: "500",
    flex: 1,
  },
  eligibleAthleteLevel: {
    fontSize: 13,
  },
  rsvpCard: {
    marginBottom: Spacing.md,
  },
  rsvpHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.xs,
  },
  rsvpTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginLeft: Spacing.sm,
  },
  rsvpSubtitle: {
    fontSize: 13,
    marginBottom: Spacing.md,
  },
  athleteRsvpRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.05)",
  },
  athleteInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  athleteAvatar: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.full,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.sm,
  },
  athleteName: {
    fontSize: 15,
    fontWeight: "500",
  },
  rsvpButtons: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  rsvpButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
  },
  rsvpButtonInactive: {
    borderColor: "rgba(0,0,0,0.1)",
    backgroundColor: "transparent",
  },
  rsvpButtonYesActive: {
    backgroundColor: "#10B981",
    borderColor: "#10B981",
  },
  rsvpButtonNoActive: {
    backgroundColor: "#EF4444",
    borderColor: "#EF4444",
  },
  rsvpButtonText: {
    fontSize: 13,
    marginLeft: Spacing.xs,
  },
  rsvpButtonTextActive: {
    color: "#FFFFFF",
  },
  scheduleCard: {
    marginBottom: Spacing.md,
  },
  scheduleHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.xs,
  },
  scheduleTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginLeft: Spacing.sm,
  },
  scheduleSubtitle: {
    fontSize: 13,
    marginBottom: Spacing.md,
  },
  scheduleTable: {
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.1)",
  },
  scheduleRow: {
    flexDirection: "row",
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.05)",
  },
  scheduleHeaderRow: {
    backgroundColor: "rgba(0,0,0,0.02)",
  },
  scheduleCell: {
    fontSize: 13,
  },
  scheduleLevelCell: {
    flex: 1,
    fontWeight: "500",
  },
  scheduleTimeCell: {
    width: 70,
    textAlign: "center",
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
  },
  loadingText: {
    fontSize: 16,
    marginTop: Spacing.md,
  },
  errorText: {
    fontSize: 16,
    marginTop: Spacing.md,
    marginBottom: Spacing.lg,
    textAlign: "center",
  },
  retryButton: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  retryButtonText: {
    fontSize: 15,
    fontWeight: "600",
  },
});
