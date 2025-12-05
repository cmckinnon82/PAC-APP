import React, { useState } from "react";
import { View, StyleSheet, Pressable, RefreshControl, TextInput } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";

import { ScreenFlatList } from "@/components/ScreenFlatList";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { useTheme } from "@/hooks/useTheme";
import { teamAnnouncementsApi } from "@/services/teamApi";
import { Spacing, BorderRadius, Colors, Shadows } from "@/constants/theme";
import { formatDate } from "@/utils/date";
import type { TeamStackParamList } from "@/navigation/TeamStackNavigator";
import type { TeamAnnouncement } from "@/types/team";

type Props = {
  navigation: NativeStackNavigationProp<TeamStackParamList, "TeamAnnouncements">;
};

export default function TeamAnnouncementsScreen({ navigation }: Props) {
  const { theme, isDark } = useTheme();
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const { data: announcements, refetch } = useQuery({
    queryKey: ["team-announcements", search],
    queryFn: () => teamAnnouncementsApi.list({ search: search || undefined }),
    staleTime: 1000 * 60 * 5,
  });

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "urgent":
        return Colors.error;
      case "high":
        return Colors.warning;
      default:
        return theme.textSecondary;
    }
  };

  const renderItem = ({ item }: { item: TeamAnnouncement }) => (
    <Pressable
      onPress={() => navigation.navigate("TeamAnnouncementDetail", { announcementId: item.id })}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: theme.backgroundDefault,
          opacity: pressed ? 0.8 : 1,
        },
        !isDark && Shadows.card,
        isDark && { borderWidth: 1, borderColor: theme.border },
      ]}
    >
      {item.imageUrl ? (
        <Image source={{ uri: item.imageUrl }} style={styles.image} contentFit="cover" />
      ) : null}
      <View style={styles.content}>
        <View style={styles.header}>
          {item.isPinned ? (
            <Feather name="pin" size={14} color={theme.primary} style={styles.pinIcon} />
          ) : null}
          {item.isUrgent ? (
            <View style={[styles.urgentBadge, { backgroundColor: Colors.error }]}>
              <ThemedText style={styles.urgentText}>URGENT</ThemedText>
            </View>
          ) : null}
          <View
            style={[styles.priorityDot, { backgroundColor: getPriorityColor(item.priority) }]}
          />
          <ThemedText style={styles.title} numberOfLines={2}>
            {item.title}
          </ThemedText>
        </View>

        <ThemedText secondary style={styles.preview} numberOfLines={2}>
          {item.content.replace(/<[^>]*>/g, "")}
        </ThemedText>

        <View style={styles.meta}>
          <View style={styles.authorInfo}>
            <Feather name="user" size={12} color={theme.textSecondary} />
            <ThemedText secondary style={styles.metaText}>
              {item.author?.firstName} {item.author?.lastName}
            </ThemedText>
          </View>
          <View style={styles.stats}>
            {item.commentCount > 0 ? (
              <View style={styles.stat}>
                <Feather name="message-circle" size={12} color={theme.textSecondary} />
                <ThemedText secondary style={styles.metaText}>
                  {item.commentCount}
                </ThemedText>
              </View>
            ) : null}
            {item.attachmentCount > 0 ? (
              <View style={styles.stat}>
                <Feather name="paperclip" size={12} color={theme.textSecondary} />
                <ThemedText secondary style={styles.metaText}>
                  {item.attachmentCount}
                </ThemedText>
              </View>
            ) : null}
          </View>
        </View>

        {item.groups.length > 0 ? (
          <View style={styles.groups}>
            {item.groups.slice(0, 2).map((group) => (
              <View
                key={group.id}
                style={[styles.groupBadge, { backgroundColor: `${theme.primary}15` }]}
              >
                <ThemedText style={[styles.groupText, { color: theme.primary }]}>
                  {group.name}
                </ThemedText>
              </View>
            ))}
            {item.groups.length > 2 ? (
              <ThemedText secondary style={styles.moreGroups}>
                +{item.groups.length - 2}
              </ThemedText>
            ) : null}
          </View>
        ) : null}
      </View>
    </Pressable>
  );

  return (
    <ScreenFlatList
      data={announcements || []}
      renderItem={renderItem}
      keyExtractor={(item) => String(item.id)}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
      }
      ListHeaderComponent={
        <View style={[styles.searchContainer, { borderColor: theme.border }]}>
          <Feather name="search" size={18} color={theme.textSecondary} />
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            placeholder="Search announcements..."
            placeholderTextColor={theme.textSecondary}
            value={search}
            onChangeText={setSearch}
          />
          {search ? (
            <Pressable onPress={() => setSearch("")}>
              <Feather name="x" size={18} color={theme.textSecondary} />
            </Pressable>
          ) : null}
        </View>
      }
      ListEmptyComponent={
        <View style={styles.emptyState}>
          <Feather name="bell-off" size={48} color={theme.textSecondary} />
          <ThemedText secondary style={styles.emptyText}>
            No announcements found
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
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.lg,
    gap: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    paddingVertical: Spacing.md,
    fontSize: 16,
  },
  card: {
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.md,
    overflow: "hidden",
  },
  image: {
    width: "100%",
    height: 150,
  },
  content: {
    padding: Spacing.md,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    marginBottom: Spacing.xs,
  },
  pinIcon: {
    marginRight: Spacing.xs,
  },
  urgentBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.sm,
    marginRight: Spacing.xs,
  },
  urgentText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "700",
  },
  priorityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  title: {
    flex: 1,
    fontSize: 16,
    fontWeight: "600",
  },
  preview: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: Spacing.sm,
  },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.sm,
  },
  authorInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  stats: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  stat: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  metaText: {
    fontSize: 12,
  },
  groups: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    flexWrap: "wrap",
  },
  groupBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.sm,
  },
  groupText: {
    fontSize: 11,
    fontWeight: "500",
  },
  moreGroups: {
    fontSize: 11,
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
