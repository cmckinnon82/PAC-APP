import React, { useState } from "react";
import { View, StyleSheet, Pressable, RefreshControl } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";

import { ScreenFlatList } from "@/components/ScreenFlatList";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { teamChatApi } from "@/services/teamApi";
import { Spacing, BorderRadius, Shadows } from "@/constants/theme";
import type { TeamStackParamList } from "@/navigation/TeamStackNavigator";
import type { ChatRoom } from "@/types/team";

type Props = {
  navigation: NativeStackNavigationProp<TeamStackParamList, "TeamChatList">;
};

export default function TeamChatListScreen({ navigation }: Props) {
  const { theme, isDark } = useTheme();
  const [refreshing, setRefreshing] = useState(false);

  const { data: rooms, refetch } = useQuery({
    queryKey: ["team-chat-rooms"],
    queryFn: () => teamChatApi.listRooms(),
    staleTime: 1000 * 60,
  });

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const groupRooms = rooms?.filter((r) => r.roomType === "group") || [];
  const dmRooms = rooms?.filter((r) => r.roomType === "dm") || [];

  const renderItem = ({ item }: { item: ChatRoom }) => {
    const displayName =
      item.roomType === "dm"
        ? `${item.otherMember?.firstName} ${item.otherMember?.lastName}`
        : item.name;

    return (
      <Pressable
        onPress={() =>
          navigation.navigate("TeamChatRoom", { roomId: item.id, roomName: displayName })
        }
        style={({ pressed }) => [
          styles.roomCard,
          {
            backgroundColor: theme.backgroundDefault,
            opacity: pressed ? 0.8 : 1,
          },
          !isDark && Shadows.card,
          isDark && { borderWidth: 1, borderColor: theme.border },
        ]}
      >
        <View
          style={[
            styles.avatar,
            { backgroundColor: `${theme.primary}20` },
          ]}
        >
          <Feather
            name={item.roomType === "group" ? "users" : "user"}
            size={20}
            color={theme.primary}
          />
        </View>

        <View style={styles.roomInfo}>
          <View style={styles.roomHeader}>
            <ThemedText style={styles.roomName} numberOfLines={1}>
              {displayName}
            </ThemedText>
            {item.lastMessage ? (
              <ThemedText secondary style={styles.timeText}>
                {new Date(item.lastMessage.createdAt).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                })}
              </ThemedText>
            ) : null}
          </View>

          {item.lastMessage ? (
            <ThemedText secondary style={styles.lastMessage} numberOfLines={1}>
              {item.lastMessage.senderName}: {item.lastMessage.content}
            </ThemedText>
          ) : (
            <ThemedText secondary style={styles.lastMessage}>
              No messages yet
            </ThemedText>
          )}
        </View>

        {item.unreadCount > 0 ? (
          <View style={[styles.unreadBadge, { backgroundColor: theme.primary }]}>
            <ThemedText style={styles.unreadText}>
              {item.unreadCount > 99 ? "99+" : item.unreadCount}
            </ThemedText>
          </View>
        ) : null}

        {item.isMuted ? (
          <Feather name="bell-off" size={14} color={theme.textSecondary} />
        ) : null}
      </Pressable>
    );
  };

  return (
    <ScreenFlatList
      data={[...groupRooms, ...dmRooms]}
      renderItem={renderItem}
      keyExtractor={(item) => String(item.id)}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
      }
      ListHeaderComponent={
        groupRooms.length > 0 && dmRooms.length > 0 ? (
          <ThemedText style={styles.sectionHeader}>Group Chats</ThemedText>
        ) : null
      }
      ListEmptyComponent={
        <View style={styles.emptyState}>
          <Feather name="message-circle" size={48} color={theme.textSecondary} />
          <ThemedText secondary style={styles.emptyText}>
            No conversations yet
          </ThemedText>
        </View>
      }
      contentContainerStyle={styles.container}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.lg,
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: "600",
    textTransform: "uppercase",
    opacity: 0.6,
    marginBottom: Spacing.sm,
  },
  roomCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
    gap: Spacing.md,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  roomInfo: {
    flex: 1,
  },
  roomHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  roomName: {
    fontSize: 16,
    fontWeight: "600",
    flex: 1,
  },
  timeText: {
    fontSize: 12,
    marginLeft: Spacing.sm,
  },
  lastMessage: {
    fontSize: 14,
    marginTop: 2,
  },
  unreadBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  unreadText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "700",
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.xl * 2,
  },
  emptyText: {
    marginTop: Spacing.md,
    fontSize: 16,
  },
});
