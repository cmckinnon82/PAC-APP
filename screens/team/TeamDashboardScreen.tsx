import React from "react";
import { View, StyleSheet, Pressable, ScrollView, RefreshControl } from "react-native";
import { Feather } from "@expo/vector-icons";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQuery } from "@tanstack/react-query";

import { ScreenScrollView } from "@/components/ScreenScrollView";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { useTheme } from "@/hooks/useTheme";
import { useTeamAuthStore } from "@/stores/teamAuthStore";
import { teamApiClient } from "@/services/teamApi";
import { Spacing, BorderRadius, Shadows } from "@/constants/theme";
import type { TeamStackParamList } from "@/navigation/TeamNavigator";
import type { TeamAnnouncement, TeamEvent } from "@/types/teamApi";

type Props = {
  navigation: NativeStackNavigationProp<TeamStackParamList, "TeamDashboard">;
};

interface QuickActionProps {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  onPress: () => void;
  theme: any;
  isDark: boolean;
}

function QuickAction({ icon, label, onPress, theme, isDark }: QuickActionProps) {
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
        <Feather name={icon} size={20} color={theme.primary} />
      </View>
      <ThemedText style={styles.quickActionLabel}>{label}</ThemedText>
      <Feather name="chevron-right" size={16} color={theme.textSecondary} />
    </Pressable>
  );
}

export default function TeamDashboardScreen({ navigation }: Props) {
  const { theme, isDark } = useTheme();
  const { member, athletes, logout, refreshProfile } = useTeamAuthStore();

  const { data: announcements, isLoading: announcementsLoading, refetch: refetchAnnouncements } = useQuery({
    queryKey: ["team-announcements"],
    queryFn: () => teamApiClient.getAnnouncements(),
    staleTime: 1000 * 60 * 5,
  });

  const { data: events, isLoading: eventsLoading, refetch: refetchEvents } = useQuery({
    queryKey: ["team-events", { upcoming: true }],
    queryFn: () => teamApiClient.getEvents({ upcoming: true }),
    staleTime: 1000 * 60 * 5,
  });

  const [refreshing, setRefreshing] = React.useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      refreshProfile(),
      refetchAnnouncements(),
      refetchEvents(),
    ]);
    setRefreshing(false);
  };

  const pinnedAnnouncements = React.useMemo(() => {
    return announcements?.filter((a) => a.isPinned || a.isUrgent).slice(0, 3) || [];
  }, [announcements]);

  const upcomingEvents = React.useMemo(() => {
    return events?.slice(0, 3) || [];
  }, [events]);

  const handleLogout = async () => {
    await logout();
  };

  return (
    <ScreenScrollView
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={theme.primary}
        />
      }
    >
      <View style={styles.container}>
        <View style={styles.welcomeSection}>
          <ThemedText type="title" style={styles.welcomeTitle}>
            Welcome, {member?.firstName || "Team Member"}
          </ThemedText>
          <ThemedText secondary style={styles.welcomeSubtitle}>
            {athletes.length > 0
              ? `Managing ${athletes.length} athlete${athletes.length > 1 ? "s" : ""}`
              : "Get started by adding your athletes"}
          </ThemedText>
        </View>

        <View style={styles.quickActions}>
          <QuickAction
            icon="bell"
            label="Announcements"
            onPress={() => navigation.navigate("TeamAnnouncements")}
            theme={theme}
            isDark={isDark}
          />
          <QuickAction
            icon="calendar"
            label="Events"
            onPress={() => navigation.navigate("TeamEvents")}
            theme={theme}
            isDark={isDark}
          />
          <QuickAction
            icon="user"
            label="My Profile"
            onPress={() => navigation.navigate("TeamProfile")}
            theme={theme}
            isDark={isDark}
          />
        </View>

        {pinnedAnnouncements.length > 0 ? (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <ThemedText type="subtitle" style={styles.sectionTitle}>
                Latest Updates
              </ThemedText>
              <Pressable onPress={() => navigation.navigate("TeamAnnouncements")}>
                <ThemedText style={[styles.seeAllText, { color: theme.primary }]}>
                  See All
                </ThemedText>
              </Pressable>
            </View>
            {pinnedAnnouncements.map((announcement) => (
              <Pressable
                key={announcement.id}
                onPress={() => navigation.navigate("TeamAnnouncementDetail", { announcementId: announcement.id })}
              >
                <Card style={styles.announcementCard}>
                  <View style={styles.announcementHeader}>
                    {announcement.isUrgent ? (
                      <View style={[styles.urgentBadge, { backgroundColor: "#FEE2E2" }]}>
                        <ThemedText style={[styles.urgentText, { color: "#DC2626" }]}>
                          Urgent
                        </ThemedText>
                      </View>
                    ) : announcement.isPinned ? (
                      <View style={[styles.pinnedBadge, { backgroundColor: `${theme.primary}15` }]}>
                        <Feather name="pin" size={12} color={theme.primary} />
                        <ThemedText style={[styles.pinnedText, { color: theme.primary }]}>
                          Pinned
                        </ThemedText>
                      </View>
                    ) : null}
                  </View>
                  <ThemedText style={styles.announcementTitle} numberOfLines={2}>
                    {announcement.title}
                  </ThemedText>
                  <ThemedText secondary style={styles.announcementContent} numberOfLines={2}>
                    {announcement.content}
                  </ThemedText>
                  {announcement.author ? (
                    <ThemedText secondary style={styles.announcementAuthor}>
                      {announcement.author.firstName} {announcement.author.lastName}
                    </ThemedText>
                  ) : null}
                </Card>
              </Pressable>
            ))}
          </View>
        ) : null}

        {upcomingEvents.length > 0 ? (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <ThemedText type="subtitle" style={styles.sectionTitle}>
                Upcoming Events
              </ThemedText>
              <Pressable onPress={() => navigation.navigate("TeamEvents")}>
                <ThemedText style={[styles.seeAllText, { color: theme.primary }]}>
                  See All
                </ThemedText>
              </Pressable>
            </View>
            {upcomingEvents.map((event) => (
              <Pressable
                key={event.id}
                onPress={() => navigation.navigate("TeamEventDetail", { eventId: event.id })}
              >
                <Card style={styles.eventCard}>
                  <View style={styles.eventRow}>
                    <View style={[styles.eventDateBox, { backgroundColor: `${theme.primary}15` }]}>
                      <ThemedText style={[styles.eventMonth, { color: theme.primary }]}>
                        {new Date(event.startDate).toLocaleDateString("en-US", { month: "short" }).toUpperCase()}
                      </ThemedText>
                      <ThemedText style={[styles.eventDay, { color: theme.primary }]}>
                        {new Date(event.startDate).getDate()}
                      </ThemedText>
                    </View>
                    <View style={styles.eventDetails}>
                      <ThemedText style={styles.eventTitle} numberOfLines={1}>
                        {event.title}
                      </ThemedText>
                      {event.location ? (
                        <ThemedText secondary style={styles.eventLocation} numberOfLines={1}>
                          {event.location}
                        </ThemedText>
                      ) : null}
                      <View style={[styles.eventTypeBadge, { backgroundColor: theme.backgroundDefault }]}>
                        <ThemedText secondary style={styles.eventTypeText}>
                          {event.eventType.charAt(0).toUpperCase() + event.eventType.slice(1)}
                        </ThemedText>
                      </View>
                    </View>
                  </View>
                </Card>
              </Pressable>
            ))}
          </View>
        ) : null}

        <Pressable
          onPress={handleLogout}
          style={[styles.logoutButton, { borderColor: "#DC2626" }]}
        >
          <Feather name="log-out" size={18} color="#DC2626" />
          <ThemedText style={[styles.logoutText, { color: "#DC2626" }]}>
            Sign Out
          </ThemedText>
        </Pressable>
      </View>
    </ScreenScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingVertical: Spacing.lg,
  },
  welcomeSection: {
    marginBottom: Spacing.xl,
  },
  welcomeTitle: {
    marginBottom: Spacing.xs,
  },
  welcomeSubtitle: {
    fontSize: 15,
  },
  quickActions: {
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  quickAction: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    gap: Spacing.md,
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
    fontSize: 16,
    fontWeight: "600",
  },
  section: {
    marginBottom: Spacing.xl,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  sectionTitle: {},
  seeAllText: {
    fontSize: 14,
    fontWeight: "600",
  },
  announcementCard: {
    marginBottom: Spacing.sm,
    padding: Spacing.md,
  },
  announcementHeader: {
    flexDirection: "row",
    marginBottom: Spacing.xs,
  },
  urgentBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.xs,
  },
  urgentText: {
    fontSize: 11,
    fontWeight: "600",
  },
  pinnedBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.xs,
    gap: 4,
  },
  pinnedText: {
    fontSize: 11,
    fontWeight: "600",
  },
  announcementTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: Spacing.xs,
  },
  announcementContent: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: Spacing.xs,
  },
  announcementAuthor: {
    fontSize: 12,
  },
  eventCard: {
    marginBottom: Spacing.sm,
    padding: Spacing.md,
  },
  eventRow: {
    flexDirection: "row",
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
    justifyContent: "center",
  },
  eventTitle: {
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 2,
  },
  eventLocation: {
    fontSize: 13,
    marginBottom: 4,
  },
  eventTypeBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.xs,
  },
  eventTypeText: {
    fontSize: 11,
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.md,
    borderWidth: 1,
    borderRadius: BorderRadius.sm,
    gap: Spacing.sm,
    marginTop: Spacing.lg,
  },
  logoutText: {
    fontSize: 16,
    fontWeight: "600",
  },
});
