import React from "react";
import {
  View,
  StyleSheet,
  FlatList,
  Pressable,
  RefreshControl,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation, DrawerActions } from "@react-navigation/native";
import type { DrawerNavigationProp } from "@react-navigation/drawer";

import { useTheme } from "@/hooks/useTheme";
import { useScreenInsets } from "@/hooks/useScreenInsets";
import { useNetworkStatus } from "@/hooks/useNetworkStatus";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { OfflineBanner } from "@/components/OfflineBanner";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { TeamChatRoom } from "@/types/teamApi";

const MOCK_CHAT_ROOMS: TeamChatRoom[] = [
  {
    id: 1,
    name: "Main Chat",
    roomType: "group",
    description: "Everything Program Related",
    isActive: true,
    unreadCount: 1,
    isMuted: false,
  },
  {
    id: 2,
    name: "Tardy Notices",
    roomType: "group",
    description: "Report Your Gymnast being late t...",
    isActive: true,
    unreadCount: 0,
    isMuted: false,
  },
];

export default function TeamChatListScreen() {
  const { theme, isDark } = useTheme();
  const { paddingTop, paddingBottom } = useScreenInsets();
  const navigation = useNavigation<DrawerNavigationProp<any>>();
  const { isOnline } = useNetworkStatus();

  const chatRooms = MOCK_CHAT_ROOMS;
  const isLoading = false;
  const isRefetching = false;

  const openDrawer = () => {
    const parent = navigation.getParent();
    if (parent) {
      parent.dispatch(DrawerActions.openDrawer());
    } else {
      navigation.dispatch(DrawerActions.openDrawer());
    }
  };

  const navigateToChatRoom = (roomId: number) => {
    navigation.navigate("TeamChatRoom" as any, { roomId });
  };

  const renderChatRoom = ({ item }: { item: TeamChatRoom }) => (
    <Pressable
      onPress={() => navigateToChatRoom(item.id)}
      style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
    >
      <Card style={styles.chatCard}>
        <View style={styles.chatRow}>
          <View style={[styles.chatIcon, { backgroundColor: `${theme.primary}15` }]}>
            <Feather name="users" size={24} color={theme.primary} />
          </View>
          <View style={styles.chatInfo}>
            <View style={styles.chatHeader}>
              <ThemedText style={styles.chatName}>{item.name}</ThemedText>
              {item.unreadCount > 0 ? (
                <View style={[styles.unreadBadge, { backgroundColor: theme.primary }]}>
                  <ThemedText style={styles.unreadText}>{item.unreadCount}</ThemedText>
                </View>
              ) : null}
            </View>
            {item.description ? (
              <ThemedText secondary style={styles.chatDescription} numberOfLines={1}>
                {item.description}
              </ThemedText>
            ) : null}
          </View>
          <Feather name="chevron-right" size={20} color={theme.textSecondary} />
        </View>
      </Card>
    </Pressable>
  );

  const renderHeader = () => (
    <View>
      {!isOnline ? <OfflineBanner /> : null}
      <View style={styles.sectionHeader}>
        <Feather name="users" size={16} color={theme.textSecondary} />
        <ThemedText secondary style={styles.sectionLabel}>Group Chats</ThemedText>
      </View>
    </View>
  );

  const renderEmpty = () => (
    <View style={styles.emptyState}>
      <Feather name="message-circle" size={48} color={theme.textSecondary} />
      <ThemedText style={styles.emptyTitle}>No Chats Available</ThemedText>
      <ThemedText secondary style={styles.emptyDescription}>
        Chat rooms will appear here when available
      </ThemedText>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.primary }]}>
      <View style={[styles.header, { paddingTop: paddingTop + Spacing.sm }]}>
        <View style={styles.headerContent}>
          <View style={styles.headerTitleRow}>
            <Feather name="message-circle" size={24} color="#FFFFFF" />
            <ThemedText style={styles.headerTitle} lightColor="#FFFFFF" darkColor="#FFFFFF">
              Chat
            </ThemedText>
          </View>
          <Pressable onPress={openDrawer} style={styles.menuButton}>
            <Feather name="menu" size={24} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      <FlatList
        data={chatRooms}
        renderItem={renderChatRoom}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom },
        ]}
        style={[styles.content, { backgroundColor: theme.backgroundRoot }]}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching && isOnline}
            onRefresh={() => {}}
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
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  sectionLabel: {
    fontSize: 13,
    marginLeft: Spacing.sm,
  },
  chatCard: {
    marginBottom: 0,
  },
  chatRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  chatIcon: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.full,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  chatInfo: {
    flex: 1,
  },
  chatHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  chatName: {
    fontSize: 16,
    fontWeight: "600",
  },
  unreadBadge: {
    marginLeft: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
    minWidth: 20,
    alignItems: "center",
  },
  unreadText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600",
  },
  chatDescription: {
    fontSize: 14,
    marginTop: 2,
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
    marginBottom: Spacing.sm,
  },
  emptyDescription: {
    fontSize: 14,
    textAlign: "center",
  },
});
