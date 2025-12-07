import React from "react";
import {
  View,
  StyleSheet,
  FlatList,
  Pressable,
  RefreshControl,
  Image,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation, DrawerActions } from "@react-navigation/native";
import type { DrawerNavigationProp } from "@react-navigation/drawer";

import { useTheme } from "@/hooks/useTheme";
import { useScreenInsets } from "@/hooks/useScreenInsets";
import { useNetworkStatus } from "@/hooks/useNetworkStatus";
import { useTeamEvents } from "@/hooks/useTeamApi";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { OfflineBanner } from "@/components/OfflineBanner";
import { Spacing, BorderRadius } from "@/constants/theme";
import { formatDate, getDayOfMonth, getMonthAbbrev, isSameDay } from "@/utils/date";
import type { TeamEvent, EventType } from "@/types/teamApi";

const EVENT_TYPE_CONFIG: Record<EventType, { label: string; bgColor: string; textColor: string }> = {
  competition: { label: "Team Competition", bgColor: "#FEF3C7", textColor: "#92400E" },
  practice: { label: "Practice", bgColor: "#DBEAFE", textColor: "#1E40AF" },
  meeting: { label: "Meeting", bgColor: "#E0E7FF", textColor: "#3730A3" },
  social: { label: "Social", bgColor: "#D1FAE5", textColor: "#065F46" },
  fundraiser: { label: "Fundraiser", bgColor: "#FCE7F3", textColor: "#9D174D" },
  other: { label: "Event", bgColor: "#F3F4F6", textColor: "#374151" },
};

export default function TeamMeetsScreen() {
  const { theme, isDark } = useTheme();
  const { paddingTop, paddingBottom } = useScreenInsets();
  const navigation = useNavigation<DrawerNavigationProp<any>>();
  const { isOnline } = useNetworkStatus();

  const { data: events, isLoading, refetch, isRefetching } = useTeamEvents({ upcoming: true });

  const allEvents = events || [];

  const openDrawer = () => {
    const parent = navigation.getParent();
    if (parent) {
      parent.dispatch(DrawerActions.openDrawer());
    } else {
      navigation.dispatch(DrawerActions.openDrawer());
    }
  };

  const navigateToEventDetail = (eventId: number) => {
    const stackNav = navigation.getParent()?.getParent()?.getParent();
    if (stackNav) {
      stackNav.navigate("TeamMeetDetail" as any, { eventId });
    }
  };

  const navigateToScores = (eventId: number) => {
    const stackNav = navigation.getParent()?.getParent()?.getParent();
    if (stackNav) {
      stackNav.navigate("TeamMeetScores" as any, { eventId });
    }
  };

  const getRsvpStatus = (event: TeamEvent) => {
    if (!event.rsvpEnabled) return null;
    
    const totalAthletes = event.athleteRsvps?.length || 0;
    const yesCount = event.athleteRsvps?.filter(r => r.status === "yes").length || 0;
    const noCount = event.athleteRsvps?.filter(r => r.status === "no").length || 0;
    const respondedCount = yesCount + noCount;
    
    if (respondedCount === 0) return { type: "needed", text: "RSVP Needed" };
    if (respondedCount < totalAthletes) return { type: "partial", text: "Partial RSVP" };
    return { type: "complete", text: `${yesCount} Attending` };
  };

  const renderEvent = ({ item }: { item: TeamEvent }) => {
    const rsvpStatus = getRsvpStatus(item);
    const isMultiDay = !isSameDay(item.startDate, item.endDate);
    const isCompetition = item.eventType === "competition";
    const typeConfig = EVENT_TYPE_CONFIG[item.eventType] || EVENT_TYPE_CONFIG.other;

    return (
      <Card style={styles.competitionCard}>
        <View style={styles.competitionRow}>
          <View style={[styles.dateBadge, { backgroundColor: theme.primary }]}>
            <ThemedText style={styles.dateMonth} lightColor="#FFFFFF" darkColor="#FFFFFF">
              {getMonthAbbrev(item.startDate)}
            </ThemedText>
            <ThemedText style={styles.dateDay} lightColor="#FFFFFF" darkColor="#FFFFFF">
              {getDayOfMonth(item.startDate)}
              {isMultiDay ? `-${getDayOfMonth(item.endDate)}` : ""}
            </ThemedText>
          </View>

          <Pressable
            style={styles.competitionContent}
            onPress={() => navigateToEventDetail(item.id)}
          >
            <View style={styles.competitionHeader}>
              <ThemedText style={styles.competitionTitle} numberOfLines={2}>
                {item.title}
              </ThemedText>
              {isCompetition ? (
                <Pressable
                  onPress={() => navigateToScores(item.id)}
                  style={styles.scoresLink}
                >
                  <Feather name="users" size={14} color={theme.primary} />
                  <ThemedText style={[styles.scoresText, { color: theme.primary }]}>
                    Scores
                  </ThemedText>
                </Pressable>
              ) : null}
            </View>

            <View style={[styles.typeBadge, { backgroundColor: typeConfig.bgColor }]}>
              <ThemedText style={[styles.typeText, { color: typeConfig.textColor }]}>
                {typeConfig.label}
              </ThemedText>
            </View>

            <View style={styles.detailRow}>
              <Feather name="calendar" size={14} color={theme.textSecondary} />
              <ThemedText secondary style={styles.detailText}>
                {formatDate(item.startDate, "medium")}
                {isMultiDay ? ` - ${formatDate(item.endDate, "medium")}` : ""}
              </ThemedText>
            </View>

            {item.location ? (
              <View style={styles.detailRow}>
                <Feather name="map-pin" size={14} color={theme.textSecondary} />
                <ThemedText secondary style={styles.detailText} numberOfLines={1}>
                  {item.location}
                </ThemedText>
              </View>
            ) : null}

            {item.description ? (
              <ThemedText secondary style={styles.description} numberOfLines={2}>
                {item.description}
              </ThemedText>
            ) : null}

            {rsvpStatus ? (
              <View style={styles.rsvpStatusRow}>
                <Feather
                  name={rsvpStatus.type === "complete" ? "check-circle" : "alert-circle"}
                  size={14}
                  color={rsvpStatus.type === "needed" ? "#DC2626" : rsvpStatus.type === "partial" ? "#10B981" : "#10B981"}
                />
                <ThemedText
                  style={[
                    styles.rsvpStatusText,
                    { color: rsvpStatus.type === "needed" ? "#DC2626" : "#10B981" },
                  ]}
                >
                  {rsvpStatus.text}
                </ThemedText>
              </View>
            ) : null}
          </Pressable>
        </View>
      </Card>
    );
  };

  const renderHeader = () => (
    <View>
      {!isOnline ? <OfflineBanner /> : null}
    </View>
  );

  const renderEmpty = () => (
    <View style={styles.emptyState}>
      <Feather name="calendar" size={48} color={theme.textSecondary} />
      <ThemedText style={styles.emptyTitle}>No Upcoming Events</ThemedText>
      <ThemedText secondary style={styles.emptyDescription}>
        Upcoming events and competitions will appear here
      </ThemedText>
    </View>
  );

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
              Events & Meets
            </ThemedText>
          </View>
          <Pressable onPress={openDrawer} style={styles.menuButton}>
            <Feather name="menu" size={24} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      <FlatList
        data={allEvents}
        renderItem={renderEvent}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom },
        ]}
        style={[styles.content, { backgroundColor: theme.backgroundRoot }]}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching && isOnline}
            onRefresh={() => isOnline && refetch()}
            tintColor={theme.primary}
          />
        }
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={!isLoading ? renderEmpty : null}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
      />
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
  listContent: {
    padding: Spacing.lg,
  },
  competitionCard: {
    marginBottom: 0,
  },
  competitionRow: {
    flexDirection: "row",
  },
  dateBadge: {
    width: 56,
    height: 56,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: BorderRadius.md,
    marginRight: Spacing.md,
  },
  dateMonth: {
    fontSize: 11,
    fontWeight: "600",
    textTransform: "uppercase",
  },
  dateDay: {
    fontSize: 16,
    fontWeight: "700",
  },
  competitionContent: {
    flex: 1,
  },
  competitionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: Spacing.xs,
  },
  competitionTitle: {
    fontSize: 16,
    fontWeight: "600",
    flex: 1,
    marginRight: Spacing.sm,
  },
  scoresLink: {
    flexDirection: "row",
    alignItems: "center",
  },
  scoresText: {
    fontSize: 13,
    fontWeight: "500",
    marginLeft: Spacing.xs,
  },
  typeBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.sm,
  },
  typeText: {
    fontSize: 11,
    fontWeight: "600",
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.xs,
  },
  detailText: {
    fontSize: 13,
    marginLeft: Spacing.sm,
    flex: 1,
  },
  description: {
    fontSize: 13,
    marginTop: Spacing.xs,
    marginBottom: Spacing.sm,
  },
  rsvpStatusRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: Spacing.xs,
  },
  rsvpStatusText: {
    fontSize: 13,
    fontWeight: "500",
    marginLeft: Spacing.xs,
  },
  separator: {
    height: Spacing.md,
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing["2xl"] * 2,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  emptyDescription: {
    fontSize: 14,
    textAlign: "center",
  },
});
