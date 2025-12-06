import React from "react";
import { View, StyleSheet, Pressable, RefreshControl, FlatList, Image } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation, DrawerActions } from "@react-navigation/native";
import type { DrawerNavigationProp } from "@react-navigation/drawer";

import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { OfflineBanner } from "@/components/OfflineBanner";
import { useTheme } from "@/hooks/useTheme";
import { useTeamAnnouncements } from "@/hooks/useTeamApi";
import { useNetworkStatus } from "@/hooks/useNetworkStatus";
import { useScreenInsets } from "@/hooks/useScreenInsets";
import { formatDate } from "@/utils/date";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { TeamAnnouncement } from "@/types/teamApi";

export default function TeamAnnouncementsScreen() {
  const { theme, isDark } = useTheme();
  const { paddingTop, paddingBottom } = useScreenInsets();
  const { isOnline } = useNetworkStatus();
  const navigation = useNavigation<DrawerNavigationProp<any>>();

  const { data: announcements, isLoading, refetch, isRefetching } = useTeamAnnouncements();

  const openDrawer = () => {
    const parent = navigation.getParent();
    if (parent) {
      parent.dispatch(DrawerActions.openDrawer());
    } else {
      navigation.dispatch(DrawerActions.openDrawer());
    }
  };

  const sortedAnnouncements = React.useMemo(() => {
    if (!announcements) return [];
    return [...announcements].sort((a, b) => {
      if (a.isUrgent && !b.isUrgent) return -1;
      if (!a.isUrgent && b.isUrgent) return 1;
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [announcements]);

  const renderAnnouncement = ({ item }: { item: TeamAnnouncement }) => (
    <Pressable
      onPress={() => navigation.navigate("TeamAnnouncementDetail" as any, { announcementId: item.id })}
      style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
    >
      <Card style={styles.announcementCard}>
        <View style={styles.announcementHeader}>
          {item.isUrgent ? (
            <View style={[styles.urgentBadge, { backgroundColor: "#FEE2E2" }]}>
              <Feather name="alert-circle" size={12} color="#DC2626" />
              <ThemedText style={[styles.badgeText, { color: "#DC2626" }]}>
                Urgent
              </ThemedText>
            </View>
          ) : item.isPinned ? (
            <View style={[styles.pinnedBadge, { backgroundColor: `${theme.primary}15` }]}>
              <Feather name="bookmark" size={12} color={theme.primary} />
              <ThemedText style={[styles.badgeText, { color: theme.primary }]}>
                Pinned
              </ThemedText>
            </View>
          ) : null}
          <ThemedText secondary style={styles.dateText}>
            {formatDate(item.createdAt, "short")}
          </ThemedText>
        </View>

        <ThemedText style={styles.announcementTitle} numberOfLines={2}>
          {item.title}
        </ThemedText>

        <ThemedText secondary style={styles.announcementContent} numberOfLines={3}>
          {item.content}
        </ThemedText>

        <View style={styles.announcementFooter}>
          {item.author ? (
            <ThemedText secondary style={styles.authorText}>
              {item.author.firstName} {item.author.lastName}
            </ThemedText>
          ) : null}
          <View style={styles.metaInfo}>
            {item.commentCount > 0 ? (
              <View style={styles.metaItem}>
                <Feather name="message-circle" size={14} color={theme.textSecondary} />
                <ThemedText secondary style={styles.metaText}>
                  {item.commentCount}
                </ThemedText>
              </View>
            ) : null}
            {item.attachmentCount > 0 ? (
              <View style={styles.metaItem}>
                <Feather name="paperclip" size={14} color={theme.textSecondary} />
                <ThemedText secondary style={styles.metaText}>
                  {item.attachmentCount}
                </ThemedText>
              </View>
            ) : null}
          </View>
        </View>
      </Card>
    </Pressable>
  );

  const renderHeader = () => (
    <View>
      {!isOnline ? <OfflineBanner /> : null}
    </View>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Feather name="bell-off" size={48} color={theme.textSecondary} />
      <ThemedText style={styles.emptyTitle}>No Announcements</ThemedText>
      <ThemedText secondary style={styles.emptyText}>
        Check back later for updates from your team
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
              Updates
            </ThemedText>
          </View>
          <Pressable onPress={openDrawer} style={styles.menuButton}>
            <Feather name="menu" size={24} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      <FlatList
        data={sortedAnnouncements}
        renderItem={renderAnnouncement}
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
  menuButton: {
    padding: Spacing.xs,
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
  content: {
    flex: 1,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
  },
  listContent: {
    padding: Spacing.lg,
    flexGrow: 1,
  },
  announcementCard: {
    marginBottom: 0,
  },
  announcementHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  urgentBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: BorderRadius.xs,
    gap: 4,
  },
  pinnedBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: BorderRadius.xs,
    gap: 4,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "600",
  },
  dateText: {
    fontSize: 12,
  },
  announcementTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: Spacing.xs,
  },
  announcementContent: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: Spacing.sm,
  },
  announcementFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  authorText: {
    fontSize: 12,
  },
  metaInfo: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  metaText: {
    fontSize: 12,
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
