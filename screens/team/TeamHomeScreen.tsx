import React, { useState } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Pressable,
  ActivityIndicator,
  Alert,
  Image,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation, DrawerActions } from "@react-navigation/native";
import type { DrawerNavigationProp } from "@react-navigation/drawer";

import { useTheme } from "@/hooks/useTheme";
import { useScreenInsets } from "@/hooks/useScreenInsets";
import { useTeamAuthStore } from "@/stores/teamAuthStore";
import { useTeamEvents, useTeamAnnouncements } from "@/hooks/useTeamApi";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { teamApiClient } from "@/services/teamApi";
import { useNetworkStatus } from "@/hooks/useNetworkStatus";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { OfflineBanner } from "@/components/OfflineBanner";
import { Spacing, BorderRadius } from "@/constants/theme";
import { formatDate, getDayOfMonth, getMonthAbbrev, parseLocalDate, getTodayMidnight, isSameDay } from "@/utils/date";
import type { TeamEvent, TeamAthlete, AthleteRsvp, RsvpStatus } from "@/types/teamApi";

export default function TeamHomeScreen() {
  const { theme, isDark } = useTheme();
  const { paddingTop, paddingBottom } = useScreenInsets();
  const navigation = useNavigation<DrawerNavigationProp<any>>();
  const { member, athletes } = useTeamAuthStore();
  const { isOnline } = useNetworkStatus();
  const queryClient = useQueryClient();

  const [pendingRsvps, setPendingRsvps] = useState<Record<string, boolean>>({});

  const { data: events, isLoading: eventsLoading, refetch: refetchEvents, isRefetching: eventsRefetching } = useTeamEvents({ upcoming: true });
  const { data: announcements, refetch: refetchAnnouncements, isRefetching: announcementsRefetching } = useTeamAnnouncements();

  const rsvpMutation = useMutation({
    mutationFn: ({ eventId, athleteId, status }: { eventId: number; athleteId: number; status: RsvpStatus }) =>
      teamApiClient.rsvpToEvent(eventId, { athleteId, status }),
    onMutate: ({ eventId, athleteId }) => {
      setPendingRsvps(prev => ({ ...prev, [`${eventId}-${athleteId}`]: true }));
    },
    onSettled: (_, __, { eventId, athleteId }) => {
      setPendingRsvps(prev => ({ ...prev, [`${eventId}-${athleteId}`]: false }));
    },
    onSuccess: (_, { eventId }) => {
      queryClient.invalidateQueries({ queryKey: ["teamEvent", eventId] });
      queryClient.invalidateQueries({ queryKey: ["teamEvents"] });
      queryClient.invalidateQueries({ queryKey: ["teamUpcomingEvents"] });
    },
    onError: (error) => {
      Alert.alert("RSVP Failed", error instanceof Error ? error.message : "Please try again.");
    },
  });

  const handleRsvp = (eventId: number, athleteId: number, status: RsvpStatus) => {
    if (!isOnline) {
      Alert.alert("Offline", "You need to be online to submit your RSVP.");
      return;
    }
    rsvpMutation.mutate({ eventId, athleteId, status });
  };

  const isRsvpPending = (eventId: number, athleteId: number) => {
    return pendingRsvps[`${eventId}-${athleteId}`] || false;
  };

  const isRefetching = eventsRefetching || announcementsRefetching;

  const handleRefresh = () => {
    if (isOnline) {
      refetchEvents();
      refetchAnnouncements();
    }
  };

  const openDrawer = () => {
    const parent = navigation.getParent();
    if (parent) {
      parent.dispatch(DrawerActions.openDrawer());
    } else {
      navigation.dispatch(DrawerActions.openDrawer());
    }
  };

  const competitions = events?.filter(e => e.eventType === "competition") || [];
  const nextCompetition = competitions[0];

  const getDaysUntilScratch = (scratchDate: string): number => {
    const today = getTodayMidnight();
    const scratch = parseLocalDate(scratchDate);
    scratch.setHours(0, 0, 0, 0);
    const diffTime = scratch.getTime() - today.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  const getScratchUrgencyText = (scratchDate: string): string => {
    const daysUntil = getDaysUntilScratch(scratchDate);
    if (daysUntil === 0) return "RSVP Due Today!";
    if (daysUntil === 1) return "RSVP Due Tomorrow!";
    if (daysUntil <= 3) return `RSVP Due in ${daysUntil} days`;
    return `RSVP Due ${formatDate(scratchDate, "short")}`;
  };

  const eventsWithScratchDates = (events?.filter(e => {
    if (!e.scratchDate || !e.rsvpEnabled) return false;
    const daysUntil = getDaysUntilScratch(e.scratchDate);
    return daysUntil >= 0;
  }) || []).sort((a, b) => {
    const daysA = getDaysUntilScratch(a.scratchDate!);
    const daysB = getDaysUntilScratch(b.scratchDate!);
    return daysA - daysB;
  });

  const upcomingEvents = events?.slice(0, 5) || [];

  const navigateToMeetDetail = (eventId: number) => {
    const stackNav = navigation.getParent()?.getParent();
    if (stackNav) {
      stackNav.navigate("TeamMeetDetail" as any, { eventId });
    }
  };

  const navigateToEventDetail = (eventId: number) => {
    const stackNav = navigation.getParent()?.getParent();
    if (stackNav) {
      stackNav.navigate("TeamEventDetail" as any, { eventId });
    }
  };

  const navigateToAnnouncement = (announcementId: number) => {
    const stackNav = navigation.getParent()?.getParent();
    if (stackNav) {
      stackNav.navigate("TeamAnnouncementDetail" as any, { announcementId });
    }
  };

  const navigateToEvents = () => {
    navigation.navigate("TeamTabs", { screen: "TeamEventsTab" });
  };

  const navigateToUpdates = () => {
    navigation.navigate("TeamTabs", { screen: "TeamUpdatesTab" });
  };

  return (
    <View style={[styles.container, { backgroundColor: "#000000" }]}>
      <View style={[styles.header, { paddingTop: paddingTop + Spacing.sm }]}>
        <View style={styles.headerContent}>
          <View style={styles.headerTitleRow}>
            <Image
              source={require("@/assets/images/pac-logo.png")}
              style={styles.headerLogo}
              resizeMode="contain"
            />
            <ThemedText style={styles.headerTitle} lightColor="#FFFFFF" darkColor="#FFFFFF">
              Team Portal
            </ThemedText>
          </View>
          <Pressable onPress={openDrawer} style={styles.menuButton}>
            <Feather name="menu" size={24} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      <ScrollView
        style={[styles.content, { backgroundColor: theme.backgroundRoot }]}
        contentContainerStyle={[styles.scrollContent, { paddingBottom }]}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching && isOnline}
            onRefresh={handleRefresh}
            tintColor={theme.primary}
          />
        }
      >
        {!isOnline ? <OfflineBanner /> : null}

        {nextCompetition ? (
          <Pressable onPress={() => navigateToMeetDetail(nextCompetition.id)}>
            <Card style={styles.nextCompetitionCard}>
              <View style={styles.nextCompetitionHeader}>
                <View style={[styles.dateBadge, { backgroundColor: theme.primary }]}>
                  <ThemedText style={styles.dateMonth} lightColor="#FFFFFF" darkColor="#FFFFFF">
                    {getMonthAbbrev(nextCompetition.startDate)}
                  </ThemedText>
                  <ThemedText style={styles.dateDay} lightColor="#FFFFFF" darkColor="#FFFFFF">
                    {getDayOfMonth(nextCompetition.startDate)}
                    {!isSameDay(nextCompetition.startDate, nextCompetition.endDate) ? `-${getDayOfMonth(nextCompetition.endDate)}` : ""}
                  </ThemedText>
                </View>
                <View style={styles.competitionInfo}>
                  <View style={styles.nextCompetitionLabel}>
                    <Feather name="award" size={14} color="#F59E0B" />
                    <ThemedText style={[styles.nextLabel, { color: "#F59E0B" }]}>
                      NEXT COMPETITION
                    </ThemedText>
                  </View>
                  <ThemedText style={styles.competitionTitle} numberOfLines={1}>
                    {nextCompetition.title}
                  </ThemedText>
                  <View style={styles.locationRow}>
                    <Feather name="map-pin" size={14} color={theme.textSecondary} />
                    <ThemedText secondary style={styles.locationText} numberOfLines={1}>
                      {nextCompetition.location || "Location TBD"}
                    </ThemedText>
                  </View>
                </View>
                <Feather name="chevron-right" size={24} color={theme.textSecondary} />
              </View>
            </Card>
          </Pressable>
        ) : null}

        {eventsWithScratchDates.length > 0 ? (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Feather name="alert-circle" size={18} color={theme.text} />
              <ThemedText type="h3" style={styles.sectionTitle}>
                Scratch Date Reminders
              </ThemedText>
            </View>

            {eventsWithScratchDates.map((event) => (
              <Card key={event.id} style={styles.scratchCard}>
                <View style={styles.scratchHeader}>
                  <View style={[styles.scratchIcon, { backgroundColor: "#FEE2E2" }]}>
                    <Feather name="clock" size={16} color="#DC2626" />
                  </View>
                  <View style={styles.scratchInfo}>
                    <ThemedText style={styles.scratchTitle}>{event.title}</ThemedText>
                    <ThemedText style={[styles.scratchDeadline, { color: "#DC2626" }]}>
                      {getScratchUrgencyText(event.scratchDate!)}
                    </ThemedText>
                  </View>
                </View>

                {athletes.map((athlete) => {
                  const rsvp = event.athleteRsvps?.find(r => r.athleteId === athlete.id);
                  const isPending = isRsvpPending(event.id, athlete.id);
                  return (
                    <View key={athlete.id} style={styles.athleteRsvpRow}>
                      <View style={styles.athleteInfo}>
                        <View style={[styles.athleteAvatar, { backgroundColor: theme.backgroundSecondary }]}>
                          <Feather name="user" size={16} color={theme.textSecondary} />
                        </View>
                        <ThemedText style={styles.athleteName}>{athlete.firstName}</ThemedText>
                        {athlete.levelName ? (
                          <View style={[styles.levelBadge, { backgroundColor: `${theme.primary}15` }]}>
                            <ThemedText style={[styles.levelText, { color: theme.primary }]}>
                              {athlete.levelName}
                            </ThemedText>
                          </View>
                        ) : null}
                      </View>
                      {isPending ? (
                        <ActivityIndicator size="small" color={theme.primary} />
                      ) : (
                        <View style={styles.rsvpButtons}>
                          <Pressable
                            onPress={() => handleRsvp(event.id, athlete.id, "yes")}
                            disabled={rsvp?.status === "yes"}
                            style={[
                              styles.rsvpButton,
                              rsvp?.status === "yes" && styles.rsvpButtonYesActive,
                              rsvp?.status !== "yes" && styles.rsvpButtonInactive,
                            ]}
                          >
                            <Feather name="check" size={14} color={rsvp?.status === "yes" ? "#FFFFFF" : theme.textSecondary} />
                            <ThemedText style={[styles.rsvpButtonText, rsvp?.status === "yes" && styles.rsvpButtonTextActive]}>
                              Yes
                            </ThemedText>
                          </Pressable>
                          <Pressable
                            onPress={() => handleRsvp(event.id, athlete.id, "no")}
                            disabled={rsvp?.status === "no"}
                            style={[
                              styles.rsvpButton,
                              rsvp?.status === "no" && styles.rsvpButtonNoActive,
                              rsvp?.status !== "no" && styles.rsvpButtonInactive,
                            ]}
                          >
                            <Feather name="x" size={14} color={rsvp?.status === "no" ? "#FFFFFF" : theme.textSecondary} />
                            <ThemedText style={[styles.rsvpButtonText, rsvp?.status === "no" && styles.rsvpButtonTextActive]}>
                              No
                            </ThemedText>
                          </Pressable>
                        </View>
                      )}
                    </View>
                  );
                })}
              </Card>
            ))}
          </View>
        ) : null}

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Feather name="calendar" size={18} color={theme.text} />
            <ThemedText type="h3" style={styles.sectionTitle}>
              Upcoming Events
            </ThemedText>
            <Pressable onPress={navigateToEvents}>
              <ThemedText style={[styles.viewAllText, { color: theme.primary }]}>
                View All
              </ThemedText>
            </Pressable>
          </View>

          {upcomingEvents.map((event) => (
            <Pressable
              key={event.id}
              onPress={() => event.eventType === "competition" ? navigateToMeetDetail(event.id) : navigateToEventDetail(event.id)}
            >
              <Card style={styles.eventCard}>
                <View style={styles.eventRow}>
                  <View style={[styles.eventDateBox, { backgroundColor: theme.primary }]}>
                    <ThemedText style={styles.eventMonth} lightColor="#FFFFFF" darkColor="#FFFFFF">
                      {getMonthAbbrev(event.startDate)}
                    </ThemedText>
                    <ThemedText style={styles.eventDay} lightColor="#FFFFFF" darkColor="#FFFFFF">
                      {getDayOfMonth(event.startDate)}
                      {!isSameDay(event.startDate, event.endDate) ? `-${getDayOfMonth(event.endDate)}` : ""}
                    </ThemedText>
                  </View>
                  <View style={styles.eventInfo}>
                    <ThemedText style={styles.eventTitle} numberOfLines={1}>
                      {event.title}
                    </ThemedText>
                    {event.startDate ? (
                      <View style={styles.eventDetailRow}>
                        <Feather name="calendar" size={12} color={theme.textSecondary} />
                        <ThemedText secondary style={styles.eventDetailText}>
                          {formatDate(event.startDate, "medium")}
                          {!isSameDay(event.startDate, event.endDate) ? ` - ${formatDate(event.endDate, "short")}` : ""}
                        </ThemedText>
                      </View>
                    ) : null}
                    {event.location ? (
                      <View style={styles.eventDetailRow}>
                        <Feather name="map-pin" size={12} color={theme.textSecondary} />
                        <ThemedText secondary style={styles.eventDetailText} numberOfLines={1}>
                          {event.location}
                        </ThemedText>
                      </View>
                    ) : null}
                  </View>
                </View>
              </Card>
            </Pressable>
          ))}

          {upcomingEvents.length === 0 ? (
            <Card style={styles.emptyCard}>
              <ThemedText secondary style={styles.emptyText}>
                No upcoming events
              </ThemedText>
            </Card>
          ) : null}
        </View>

        {announcements && announcements.length > 0 ? (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Feather name="bell" size={18} color={theme.text} />
              <ThemedText type="h3" style={styles.sectionTitle}>
                Recent Updates
              </ThemedText>
              <Pressable onPress={navigateToUpdates}>
                <ThemedText style={[styles.viewAllText, { color: theme.primary }]}>
                  View All
                </ThemedText>
              </Pressable>
            </View>

            {announcements.slice(0, 2).map((announcement) => (
              <Pressable
                key={announcement.id}
                onPress={() => navigateToAnnouncement(announcement.id)}
              >
                <Card style={styles.announcementCard}>
                  <View style={styles.announcementRow}>
                    <View style={[
                      styles.announcementIcon,
                      { backgroundColor: announcement.isUrgent ? "#FEE2E2" : `${theme.primary}15` }
                    ]}>
                      <Feather
                        name={announcement.isUrgent ? "alert-circle" : "bell"}
                        size={18}
                        color={announcement.isUrgent ? "#DC2626" : theme.primary}
                      />
                    </View>
                    <View style={styles.announcementContent}>
                      <ThemedText style={styles.announcementTitle} numberOfLines={2}>
                        {announcement.title}
                      </ThemedText>
                      <ThemedText secondary style={styles.announcementMeta}>
                        {formatDate(announcement.createdAt, "medium")}
                        {announcement.author ? ` by ${announcement.author.firstName}` : ""}
                      </ThemedText>
                    </View>
                    <Feather name="chevron-right" size={20} color={theme.textSecondary} />
                  </View>
                </Card>
              </Pressable>
            ))}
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
  header: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  headerContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerTitleRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  headerLogo: {
    width: 32,
    height: 32,
    marginRight: Spacing.sm,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "600",
  },
  menuButton: {
    padding: Spacing.xs,
  },
  content: {
    flex: 1,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
  },
  scrollContent: {
    padding: Spacing.lg,
  },
  nextCompetitionCard: {
    marginBottom: Spacing.lg,
  },
  nextCompetitionHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  dateBadge: {
    width: 56,
    height: 56,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  dateMonth: {
    fontSize: 11,
    fontWeight: "600",
    textTransform: "uppercase",
  },
  dateDay: {
    fontSize: 18,
    fontWeight: "700",
  },
  competitionInfo: {
    flex: 1,
  },
  nextCompetitionLabel: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.xs,
  },
  nextLabel: {
    fontSize: 11,
    fontWeight: "600",
    marginLeft: Spacing.xs,
  },
  competitionTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: Spacing.xs,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  locationText: {
    fontSize: 13,
    marginLeft: Spacing.xs,
    flex: 1,
  },
  section: {
    marginBottom: Spacing.lg,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    marginLeft: Spacing.sm,
    flex: 1,
  },
  viewAllText: {
    fontSize: 14,
    fontWeight: "500",
  },
  scratchCard: {
    marginBottom: Spacing.md,
  },
  scratchHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  scratchIcon: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.full,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  scratchInfo: {
    flex: 1,
  },
  scratchTitle: {
    fontSize: 16,
    fontWeight: "600",
  },
  scratchDeadline: {
    fontSize: 13,
    fontWeight: "500",
  },
  athleteRsvpRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.05)",
  },
  athleteInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  athleteAvatar: {
    width: 32,
    height: 32,
    borderRadius: BorderRadius.full,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.sm,
  },
  athleteName: {
    fontSize: 14,
    fontWeight: "500",
  },
  levelBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.sm,
    marginLeft: Spacing.sm,
  },
  levelText: {
    fontSize: 11,
    fontWeight: "600",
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
  eventCard: {
    marginBottom: Spacing.sm,
  },
  eventRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  eventDateBox: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  eventMonth: {
    fontSize: 10,
    fontWeight: "600",
    textTransform: "uppercase",
  },
  eventDay: {
    fontSize: 16,
    fontWeight: "700",
  },
  eventInfo: {
    flex: 1,
  },
  eventTitle: {
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 2,
  },
  eventDetailRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 2,
  },
  eventDetailText: {
    fontSize: 12,
    marginLeft: Spacing.xs,
    flex: 1,
  },
  emptyCard: {
    padding: Spacing.xl,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 14,
  },
  announcementCard: {
    marginBottom: Spacing.sm,
  },
  announcementRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  announcementIcon: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.full,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  announcementContent: {
    flex: 1,
  },
  announcementTitle: {
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 2,
  },
  announcementMeta: {
    fontSize: 12,
  },
});
