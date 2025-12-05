import React from "react";
import { View, StyleSheet, ScrollView, Pressable, RefreshControl } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";

import { ScreenScrollView } from "@/components/ScreenScrollView";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { SectionHeader } from "@/components/SectionHeader";
import { useTheme } from "@/hooks/useTheme";
import { useTeamAuthStore } from "@/stores/teamAuthStore";
import { teamAnnouncementsApi, teamEventsApi, teamCompetitionsApi } from "@/services/teamApi";
import { Spacing, BorderRadius, Colors, Shadows } from "@/constants/theme";
import { formatDate, getDayOfMonth, getMonthAbbrev } from "@/utils/date";
import type { TeamStackParamList } from "@/navigation/TeamStackNavigator";
import type { TeamAnnouncement } from "@/types/team";

type Props = {
  navigation: NativeStackNavigationProp<TeamStackParamList, "TeamHome">;
};

interface QuickActionProps {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  badge?: number;
  onPress: () => void;
  theme: any;
  isDark: boolean;
}

function QuickAction({ icon, label, badge, onPress, theme, isDark }: QuickActionProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.quickAction,
        {
          backgroundColor: theme.backgroundDefault,
          opacity: pressed ? 0.8 : 1,
        },
        !isDark && Shadows.card,
        isDark && { borderWidth: 1, borderColor: theme.border },
      ]}
    >
      <View style={[styles.quickActionIcon, { backgroundColor: `${theme.primary}15` }]}>
        <Feather name={icon} size={22} color={theme.primary} />
        {badge && badge > 0 ? (
          <View style={styles.badge}>
            <ThemedText style={styles.badgeText}>{badge > 99 ? "99+" : badge}</ThemedText>
          </View>
        ) : null}
      </View>
      <ThemedText style={styles.quickActionLabel}>{label}</ThemedText>
      <Feather name="chevron-right" size={18} color={theme.textSecondary} />
    </Pressable>
  );
}

export default function TeamHomeScreen({ navigation }: Props) {
  const { theme, isDark } = useTheme();
  const { member, groups } = useTeamAuthStore();
  const [refreshing, setRefreshing] = React.useState(false);

  const { data: announcements, refetch: refetchAnnouncements } = useQuery({
    queryKey: ["team-announcements"],
    queryFn: () => teamAnnouncementsApi.list(),
    staleTime: 1000 * 60 * 5,
  });

  const { data: upcomingEvents, refetch: refetchEvents } = useQuery({
    queryKey: ["team-events", { upcoming: true }],
    queryFn: () => teamEventsApi.list({ upcoming: true }),
    staleTime: 1000 * 60 * 5,
  });

  const { data: competitions, refetch: refetchCompetitions } = useQuery({
    queryKey: ["team-competitions"],
    queryFn: () => teamCompetitionsApi.list(),
    staleTime: 1000 * 60 * 5,
  });

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refetchAnnouncements(), refetchEvents(), refetchCompetitions()]);
    setRefreshing(false);
  };

  const pinnedAnnouncements = announcements?.filter((a) => a.isPinned || a.isUrgent) || [];
  const recentAnnouncements = announcements?.slice(0, 3) || [];
  const upcomingCompetitions = competitions?.slice(0, 2) || [];

  return (
    <ScreenScrollView
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
      }
      contentContainerStyle={styles.container}
    >
      <View style={styles.welcomeSection}>
        <ThemedText style={styles.welcomeText}>
          Welcome back, {member?.firstName || "Team Member"}
        </ThemedText>
        {groups.length > 0 ? (
          <ThemedText secondary style={styles.groupsText}>
            {groups.map((g) => g.name).join(", ")}
          </ThemedText>
        ) : null}
      </View>

      {pinnedAnnouncements.length > 0 ? (
        <View style={styles.section}>
          {pinnedAnnouncements.map((announcement) => (
            <Pressable
              key={announcement.id}
              onPress={() =>
                navigation.navigate("TeamAnnouncementDetail", { announcementId: announcement.id })
              }
              style={({ pressed }) => [
                styles.urgentCard,
                {
                  backgroundColor: announcement.isUrgent ? Colors.error : theme.primary,
                  opacity: pressed ? 0.9 : 1,
                },
              ]}
            >
              <View style={styles.urgentIcon}>
                <Feather
                  name={announcement.isUrgent ? "alert-triangle" : "pin"}
                  size={20}
                  color="#fff"
                />
              </View>
              <View style={styles.urgentContent}>
                <ThemedText style={styles.urgentTitle}>{announcement.title}</ThemedText>
                <ThemedText style={styles.urgentMeta} numberOfLines={1}>
                  {announcement.author?.firstName} {announcement.author?.lastName}
                </ThemedText>
              </View>
              <Feather name="chevron-right" size={20} color="rgba(255,255,255,0.7)" />
            </Pressable>
          ))}
        </View>
      ) : null}

      <View style={styles.quickActionsSection}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <QuickAction
            icon="bell"
            label="Announcements"
            badge={announcements?.length}
            onPress={() => navigation.navigate("TeamAnnouncements")}
            theme={theme}
            isDark={isDark}
          />
          <QuickAction
            icon="calendar"
            label="Events"
            badge={upcomingEvents?.length}
            onPress={() => navigation.navigate("TeamEvents")}
            theme={theme}
            isDark={isDark}
          />
          <QuickAction
            icon="award"
            label="Competitions"
            badge={upcomingCompetitions?.length}
            onPress={() => navigation.navigate("TeamCompetitions")}
            theme={theme}
            isDark={isDark}
          />
          <QuickAction
            icon="message-circle"
            label="Chat"
            onPress={() => navigation.navigate("TeamChatList")}
            theme={theme}
            isDark={isDark}
          />
          <QuickAction
            icon="file-text"
            label="Documents"
            onPress={() => navigation.navigate("TeamDocuments")}
            theme={theme}
            isDark={isDark}
          />
        </ScrollView>
      </View>

      {recentAnnouncements.length > 0 ? (
        <View style={styles.section}>
          <SectionHeader
            title="Recent Announcements"
            actionLabel="See All"
            onAction={() => navigation.navigate("TeamAnnouncements")}
          />
          {recentAnnouncements.map((announcement) => (
            <AnnouncementCard
              key={announcement.id}
              announcement={announcement}
              onPress={() =>
                navigation.navigate("TeamAnnouncementDetail", { announcementId: announcement.id })
              }
              theme={theme}
              isDark={isDark}
            />
          ))}
        </View>
      ) : null}

      {upcomingEvents && upcomingEvents.length > 0 ? (
        <View style={styles.section}>
          <SectionHeader
            title="Upcoming Events"
            actionLabel="See All"
            onAction={() => navigation.navigate("TeamEvents")}
          />
          {upcomingEvents.slice(0, 3).map((event) => (
            <EventCard
              key={event.id}
              event={event}
              onPress={() => navigation.navigate("TeamEventDetail", { eventId: event.id })}
              theme={theme}
              isDark={isDark}
            />
          ))}
        </View>
      ) : null}

      <View style={styles.bottomSpacer} />
    </ScreenScrollView>
  );
}

function AnnouncementCard({
  announcement,
  onPress,
  theme,
  isDark,
}: {
  announcement: TeamAnnouncement;
  onPress: () => void;
  theme: any;
  isDark: boolean;
}) {
  const priorityColor =
    announcement.priority === "urgent"
      ? Colors.error
      : announcement.priority === "high"
      ? Colors.warning
      : theme.textSecondary;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.announcementCard,
        {
          backgroundColor: theme.backgroundDefault,
          opacity: pressed ? 0.8 : 1,
        },
        !isDark && Shadows.card,
        isDark && { borderWidth: 1, borderColor: theme.border },
      ]}
    >
      <View style={styles.announcementHeader}>
        <View
          style={[
            styles.priorityIndicator,
            { backgroundColor: priorityColor },
          ]}
        />
        <ThemedText style={styles.announcementTitle} numberOfLines={1}>
          {announcement.title}
        </ThemedText>
      </View>
      <ThemedText secondary style={styles.announcementContent} numberOfLines={2}>
        {announcement.content.replace(/<[^>]*>/g, "")}
      </ThemedText>
      <View style={styles.announcementMeta}>
        <ThemedText secondary style={styles.announcementMetaText}>
          {announcement.author?.firstName} {announcement.author?.lastName}
        </ThemedText>
        {announcement.commentCount > 0 ? (
          <View style={styles.commentBadge}>
            <Feather name="message-circle" size={12} color={theme.textSecondary} />
            <ThemedText secondary style={styles.commentCount}>
              {announcement.commentCount}
            </ThemedText>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

function EventCard({
  event,
  onPress,
  theme,
  isDark,
}: {
  event: TeamEvent;
  onPress: () => void;
  theme: any;
  isDark: boolean;
}) {
  const eventDate = formatDate(event.startDate.split("T")[0], "medium");

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.eventCard,
        {
          backgroundColor: theme.backgroundDefault,
          opacity: pressed ? 0.8 : 1,
        },
        !isDark && Shadows.card,
        isDark && { borderWidth: 1, borderColor: theme.border },
      ]}
    >
      <View style={[styles.eventDateBox, { backgroundColor: `${theme.primary}15` }]}>
        <ThemedText style={[styles.eventDateDay, { color: theme.primary }]}>
          {getDayOfMonth(event.startDate.split("T")[0])}
        </ThemedText>
        <ThemedText style={[styles.eventDateMonth, { color: theme.primary }]}>
          {getMonthAbbrev(event.startDate.split("T")[0])}
        </ThemedText>
      </View>
      <View style={styles.eventInfo}>
        <ThemedText style={styles.eventTitle} numberOfLines={1}>
          {event.title}
        </ThemedText>
        <ThemedText secondary style={styles.eventLocation} numberOfLines={1}>
          {event.location || "TBD"}
        </ThemedText>
        {event.rsvpEnabled ? (
          <View style={styles.rsvpBadge}>
            <Feather name="users" size={12} color={Colors.success} />
            <ThemedText style={[styles.rsvpText, { color: Colors.success }]}>
              {event.currentRsvpCount} attending
            </ThemedText>
          </View>
        ) : null}
      </View>
      <Feather name="chevron-right" size={18} color={theme.textSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.lg,
  },
  welcomeSection: {
    marginBottom: Spacing.lg,
  },
  welcomeText: {
    fontSize: 24,
    fontWeight: "700",
  },
  groupsText: {
    fontSize: 14,
    marginTop: Spacing.xs,
  },
  section: {
    marginBottom: Spacing.xl,
  },
  urgentCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
    gap: Spacing.md,
  },
  urgentIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  urgentContent: {
    flex: 1,
  },
  urgentTitle: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  urgentMeta: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 13,
  },
  quickActionsSection: {
    marginBottom: Spacing.xl,
    marginHorizontal: -Spacing.lg,
    paddingHorizontal: Spacing.lg,
  },
  quickAction: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
    marginRight: Spacing.md,
    gap: Spacing.sm,
    minWidth: 150,
  },
  quickActionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  quickActionLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
  },
  badge: {
    position: "absolute",
    top: -4,
    right: -4,
    backgroundColor: Colors.error,
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  badgeText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "700",
  },
  announcementCard: {
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
  },
  announcementHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  priorityIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  announcementTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: "600",
  },
  announcementContent: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: Spacing.sm,
  },
  announcementMeta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  announcementMetaText: {
    fontSize: 12,
  },
  commentBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  commentCount: {
    fontSize: 12,
  },
  eventCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
    gap: Spacing.md,
  },
  eventDateBox: {
    width: 50,
    height: 50,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  eventDateDay: {
    fontSize: 20,
    fontWeight: "700",
  },
  eventDateMonth: {
    fontSize: 11,
    fontWeight: "600",
  },
  eventInfo: {
    flex: 1,
  },
  eventTitle: {
    fontSize: 15,
    fontWeight: "600",
  },
  eventLocation: {
    fontSize: 13,
    marginTop: 2,
  },
  rsvpBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 4,
  },
  rsvpText: {
    fontSize: 12,
    fontWeight: "500",
  },
  bottomSpacer: {
    height: Spacing.xl,
  },
});
