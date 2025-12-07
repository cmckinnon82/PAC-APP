import React from "react";
import { View, StyleSheet, Pressable, RefreshControl, FlatList } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation, DrawerActions } from "@react-navigation/native";
import type { DrawerNavigationProp } from "@react-navigation/drawer";

import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { OfflineBanner } from "@/components/OfflineBanner";
import { useTheme } from "@/hooks/useTheme";
import { useTeamEvents } from "@/hooks/useTeamApi";
import { useNetworkStatus } from "@/hooks/useNetworkStatus";
import { useScreenInsets } from "@/hooks/useScreenInsets";
import { getMonthAbbrev, getDayOfMonth, formatDate, isSameDay } from "@/utils/date";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { TeamEvent } from "@/types/teamApi";

export default function TeamEventsScreen() {
  const { theme, isDark } = useTheme();
  const { paddingTop, paddingBottom } = useScreenInsets();
  const { isOnline } = useNetworkStatus();
  const navigation = useNavigation<DrawerNavigationProp<any>>();

  const { data: events, isLoading, refetch, isRefetching } = useTeamEvents({ upcoming: true });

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
      stackNav.navigate("TeamEventDetail" as any, { eventId });
    }
  };

  const renderEvent = ({ item }: { item: TeamEvent }) => {
    const hasDate = !!item.startDate;
    const isMultiDay = hasDate && item.endDate && !isSameDay(item.startDate, item.endDate);
    const monthAbbrev = getMonthAbbrev(item.startDate);
    const dayOfMonth = getDayOfMonth(item.startDate);
    const endDayOfMonth = isMultiDay ? getDayOfMonth(item.endDate) : "";
    
    return (
      <Pressable
        onPress={() => navigateToEventDetail(item.id)}
        style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
      >
        <Card style={styles.eventCard}>
          <View style={styles.eventRow}>
            <View style={[styles.eventDateBox, { backgroundColor: `${theme.primary}15` }]}>
              {hasDate && monthAbbrev ? (
                <>
                  <ThemedText style={[styles.eventMonth, { color: theme.primary }]}>
                    {monthAbbrev}
                  </ThemedText>
                  <ThemedText style={[styles.eventDay, { color: theme.primary }]}>
                    {dayOfMonth}
                    {isMultiDay && endDayOfMonth ? `-${endDayOfMonth}` : ""}
                  </ThemedText>
                </>
              ) : (
                <Feather name="calendar" size={20} color={theme.primary} />
              )}
            </View>

            <View style={styles.eventDetails}>
              <ThemedText style={styles.eventTitle} numberOfLines={2}>
                {item.title}
              </ThemedText>

              <View style={styles.detailRow}>
                <Feather name="clock" size={12} color={theme.textSecondary} />
                <ThemedText secondary style={styles.detailText}>
                  {hasDate ? formatDate(item.startDate, "medium") : "Date TBD"}
                </ThemedText>
              </View>

              {item.location ? (
                <View style={styles.detailRow}>
                  <Feather name="map-pin" size={12} color={theme.textSecondary} />
                  <ThemedText secondary style={styles.detailText} numberOfLines={1}>
                    {item.location}
                  </ThemedText>
                </View>
              ) : null}
            </View>

            <Feather name="chevron-right" size={20} color={theme.textSecondary} />
          </View>
        </Card>
      </Pressable>
    );
  };

  const renderHeader = () => (
    <View>
      {!isOnline ? <OfflineBanner /> : null}
    </View>
  );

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
    <View style={[styles.container, { backgroundColor: theme.primary }]}>
      <View style={[styles.header, { paddingTop: paddingTop + Spacing.sm }]}>
        <View style={styles.headerContent}>
          <View style={styles.headerTitleRow}>
            <Feather name="calendar" size={24} color="#FFFFFF" />
            <ThemedText style={styles.headerTitle} lightColor="#FFFFFF" darkColor="#FFFFFF">
              Events
            </ThemedText>
          </View>
          <Pressable onPress={openDrawer} style={styles.menuButton}>
            <Feather name="menu" size={24} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      <FlatList
        data={events}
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
        ListEmptyComponent={!isLoading ? renderEmptyState : null}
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
  headerTitle: {
    fontSize: 20,
    fontWeight: "600",
    marginLeft: Spacing.sm,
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
    flexGrow: 1,
  },
  eventCard: {
    marginBottom: 0,
  },
  eventRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  eventDateBox: {
    width: 54,
    height: 54,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  eventMonth: {
    fontSize: 11,
    fontWeight: "600",
    textTransform: "uppercase",
  },
  eventDay: {
    fontSize: 18,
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
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 2,
  },
  detailText: {
    fontSize: 12,
    marginLeft: Spacing.xs,
    flex: 1,
  },
  separator: {
    height: Spacing.sm,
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
    marginBottom: Spacing.xs,
  },
  emptyText: {
    textAlign: "center",
    fontSize: 14,
  },
});
