import React from "react";
import {
  View,
  StyleSheet,
  FlatList,
  Pressable,
  RefreshControl,
  ActivityIndicator,
  Image,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation, DrawerActions } from "@react-navigation/native";
import type { DrawerNavigationProp } from "@react-navigation/drawer";

import { useTheme } from "@/hooks/useTheme";
import { useScreenInsets } from "@/hooks/useScreenInsets";
import { useNetworkStatus } from "@/hooks/useNetworkStatus";
import { useTeamChatRooms } from "@/hooks/useTeamApi";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { OfflineBanner } from "@/components/OfflineBanner";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { TeamChatRoom } from "@/types/teamApi";

export default function TeamChatListScreen() {
  const { theme, isDark } = useTheme();
  const { paddingTop, paddingBottom } = useScreenInsets();
  const navigation = useNavigation<DrawerNavigationProp<any>>();
  const { isOnline } = useNetworkStatus();

  const { data: chatRooms, isLoading, refetch, isRefetching } = useTeamChatRooms();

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

  const formatLastMessageTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days === 0) {
      return date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    } else if (days === 1) {
      return "Yesterday";
    } else if (days < 7) {
      return date.toLocaleDateString("en-US", { weekday: "short" });
    } else {
      return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    }
  };

  const renderChatRoom = ({ item }: { item: TeamChatRoom }) => (
    <Pressable
      onPress={() => navigateToChatRoom(item.id)}
      style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
    >
      <Card style={styles.chatCard}>
        <View style={styles.chatRow}>
          <View style={[styles.chatIcon, { backgroundColor: `${theme.primary}15` }]}>
            <Feather 
              name={item.roomType === "dm" ? "user" : "users"} 
              size={24} 
              color={theme.primary} 
            />
          </View>
          <View style={styles.chatInfo}>
            <View style={styles.chatHeader}>
              <ThemedText style={[styles.chatName, item.unreadCount > 0 && styles.chatNameUnread]}>
                {item.name || "Direct Message"}
              </ThemedText>
              {item.lastMessage?.createdAt ? (
                <ThemedText secondary style={styles.chatTime}>
                  {formatLastMessageTime(item.lastMessage.createdAt)}
                </ThemedText>
              ) : null}
            </View>
            <View style={styles.chatPreviewRow}>
              <ThemedText 
                secondary 
                style={[styles.chatDescription, item.unreadCount > 0 && styles.chatDescriptionUnread]} 
                numberOfLines={1}
              >
                {item.lastMessage?.content || item.description || "No messages yet"}
              </ThemedText>
              {item.unreadCount > 0 ? (
                <View style={[styles.unreadBadge, { backgroundColor: theme.primary }]}>
                  <ThemedText style={styles.unreadText}>{item.unreadCount}</ThemedText>
                </View>
              ) : null}
            </View>
          </View>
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
    justifyContent: "space-between",
  },
  chatName: {
    fontSize: 16,
    fontWeight: "500",
    flex: 1,
  },
  chatNameUnread: {
    fontWeight: "700",
  },
  chatTime: {
    fontSize: 12,
    marginLeft: Spacing.sm,
  },
  chatPreviewRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 2,
  },
  chatDescriptionUnread: {
    fontWeight: "500",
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
    marginBottom: Spacing.sm,
  },
  emptyDescription: {
    fontSize: 14,
    textAlign: "center",
  },
});
