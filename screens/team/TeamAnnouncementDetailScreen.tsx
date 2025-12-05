import React, { useState } from "react";
import { View, StyleSheet, TextInput, Pressable, ActivityIndicator } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RouteProp } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Image } from "expo-image";
import * as WebBrowser from "expo-web-browser";

import { ScreenKeyboardAwareScrollView } from "@/components/ScreenKeyboardAwareScrollView";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { teamAnnouncementsApi } from "@/services/teamApi";
import { Spacing, BorderRadius, Colors, Shadows } from "@/constants/theme";
import type { TeamStackParamList } from "@/navigation/TeamStackNavigator";

type Props = {
  navigation: NativeStackNavigationProp<TeamStackParamList, "TeamAnnouncementDetail">;
  route: RouteProp<TeamStackParamList, "TeamAnnouncementDetail">;
};

export default function TeamAnnouncementDetailScreen({ navigation, route }: Props) {
  const { theme, isDark } = useTheme();
  const { announcementId } = route.params;
  const queryClient = useQueryClient();
  const [newComment, setNewComment] = useState("");

  const { data: announcement, isLoading } = useQuery({
    queryKey: ["team-announcement", announcementId],
    queryFn: () => teamAnnouncementsApi.get(announcementId),
  });

  const { data: comments, refetch: refetchComments } = useQuery({
    queryKey: ["team-announcement-comments", announcementId],
    queryFn: () => teamAnnouncementsApi.getComments(announcementId),
  });

  const { data: attachments } = useQuery({
    queryKey: ["team-announcement-attachments", announcementId],
    queryFn: () => teamAnnouncementsApi.getAttachments(announcementId),
  });

  const addCommentMutation = useMutation({
    mutationFn: (content: string) => teamAnnouncementsApi.addComment(announcementId, content),
    onSuccess: () => {
      setNewComment("");
      refetchComments();
      queryClient.invalidateQueries({ queryKey: ["team-announcements"] });
    },
  });

  const handleSubmitComment = () => {
    if (newComment.trim()) {
      addCommentMutation.mutate(newComment.trim());
    }
  };

  const handleOpenAttachment = async (url: string) => {
    await WebBrowser.openBrowserAsync(url);
  };

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.backgroundRoot }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  if (!announcement) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.backgroundRoot }]}>
        <ThemedText>Announcement not found</ThemedText>
      </View>
    );
  }

  return (
    <ScreenKeyboardAwareScrollView
      contentContainerStyle={styles.container}
      style={{ backgroundColor: theme.backgroundRoot }}
    >
      {announcement.imageUrl ? (
        <Image source={{ uri: announcement.imageUrl }} style={styles.heroImage} contentFit="cover" />
      ) : null}

      <View style={styles.content}>
        <View style={styles.header}>
          {announcement.isUrgent ? (
            <View style={[styles.urgentBadge, { backgroundColor: Colors.error }]}>
              <ThemedText style={styles.urgentText}>URGENT</ThemedText>
            </View>
          ) : null}
          <ThemedText style={styles.title}>{announcement.title}</ThemedText>
        </View>

        <View style={styles.meta}>
          <View style={styles.authorInfo}>
            <View style={[styles.avatar, { backgroundColor: `${theme.primary}20` }]}>
              <ThemedText style={[styles.avatarText, { color: theme.primary }]}>
                {announcement.author?.firstName?.[0]}
                {announcement.author?.lastName?.[0]}
              </ThemedText>
            </View>
            <View>
              <ThemedText style={styles.authorName}>
                {announcement.author?.firstName} {announcement.author?.lastName}
              </ThemedText>
              <ThemedText secondary style={styles.dateText}>
                {new Date(announcement.createdAt).toLocaleDateString("en-US", {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
              </ThemedText>
            </View>
          </View>
        </View>

        {announcement.groups.length > 0 ? (
          <View style={styles.groups}>
            {announcement.groups.map((group) => (
              <View
                key={group.id}
                style={[styles.groupBadge, { backgroundColor: `${theme.primary}15` }]}
              >
                <ThemedText style={[styles.groupText, { color: theme.primary }]}>
                  {group.name}
                </ThemedText>
              </View>
            ))}
          </View>
        ) : null}

        <Card style={styles.bodyCard}>
          <ThemedText style={styles.bodyText}>
            {announcement.content.replace(/<[^>]*>/g, "")}
          </ThemedText>
        </Card>

        {attachments && attachments.length > 0 ? (
          <View style={styles.attachmentsSection}>
            <ThemedText style={styles.sectionTitle}>Attachments</ThemedText>
            {attachments.map((attachment) => (
              <Pressable
                key={attachment.id}
                onPress={() => handleOpenAttachment(attachment.url)}
                style={({ pressed }) => [
                  styles.attachmentItem,
                  {
                    backgroundColor: theme.backgroundDefault,
                    opacity: pressed ? 0.8 : 1,
                  },
                  !isDark && Shadows.card,
                  isDark && { borderWidth: 1, borderColor: theme.border },
                ]}
              >
                <Feather name="file" size={20} color={theme.primary} />
                <View style={styles.attachmentInfo}>
                  <ThemedText style={styles.attachmentName}>{attachment.fileName}</ThemedText>
                  <ThemedText secondary style={styles.attachmentSize}>
                    {(attachment.fileSize / 1024).toFixed(1)} KB
                  </ThemedText>
                </View>
                <Feather name="download" size={18} color={theme.textSecondary} />
              </Pressable>
            ))}
          </View>
        ) : null}

        <View style={styles.commentsSection}>
          <ThemedText style={styles.sectionTitle}>
            Comments ({comments?.length || 0})
          </ThemedText>

          <View style={[styles.commentInput, { borderColor: theme.border }]}>
            <TextInput
              style={[styles.commentTextInput, { color: theme.text }]}
              placeholder="Add a comment..."
              placeholderTextColor={theme.textSecondary}
              value={newComment}
              onChangeText={setNewComment}
              multiline
            />
            <Pressable
              onPress={handleSubmitComment}
              disabled={!newComment.trim() || addCommentMutation.isPending}
              style={({ pressed }) => [
                styles.sendButton,
                {
                  backgroundColor: theme.primary,
                  opacity: !newComment.trim() || addCommentMutation.isPending ? 0.5 : pressed ? 0.8 : 1,
                },
              ]}
            >
              <Feather name="send" size={16} color="#fff" />
            </Pressable>
          </View>

          {comments?.map((comment) => (
            <View
              key={comment.id}
              style={[
                styles.commentCard,
                {
                  backgroundColor: theme.backgroundDefault,
                },
                !isDark && Shadows.card,
                isDark && { borderWidth: 1, borderColor: theme.border },
              ]}
            >
              <View style={styles.commentHeader}>
                <ThemedText style={styles.commentAuthor}>{comment.memberName}</ThemedText>
                <ThemedText secondary style={styles.commentDate}>
                  {new Date(comment.createdAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })}
                </ThemedText>
              </View>
              <ThemedText style={styles.commentContent}>{comment.content}</ThemedText>
            </View>
          ))}
        </View>
      </View>
    </ScreenKeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  container: {
    paddingBottom: Spacing.xl,
  },
  heroImage: {
    width: "100%",
    height: 200,
  },
  content: {
    padding: Spacing.lg,
  },
  header: {
    marginBottom: Spacing.md,
  },
  urgentBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.sm,
  },
  urgentText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "700",
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    lineHeight: 32,
  },
  meta: {
    marginBottom: Spacing.md,
  },
  authorInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 16,
    fontWeight: "600",
  },
  authorName: {
    fontSize: 15,
    fontWeight: "600",
  },
  dateText: {
    fontSize: 13,
  },
  groups: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.xs,
    marginBottom: Spacing.lg,
  },
  groupBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.sm,
  },
  groupText: {
    fontSize: 12,
    fontWeight: "500",
  },
  bodyCard: {
    padding: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  bodyText: {
    fontSize: 16,
    lineHeight: 26,
  },
  attachmentsSection: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: Spacing.md,
  },
  attachmentItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
    gap: Spacing.md,
  },
  attachmentInfo: {
    flex: 1,
  },
  attachmentName: {
    fontSize: 14,
    fontWeight: "500",
  },
  attachmentSize: {
    fontSize: 12,
  },
  commentsSection: {
    marginTop: Spacing.md,
  },
  commentInput: {
    flexDirection: "row",
    alignItems: "flex-end",
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
    marginBottom: Spacing.lg,
    gap: Spacing.sm,
  },
  commentTextInput: {
    flex: 1,
    fontSize: 15,
    maxHeight: 100,
    paddingVertical: Spacing.xs,
  },
  sendButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  commentCard: {
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
  },
  commentHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.xs,
  },
  commentAuthor: {
    fontSize: 14,
    fontWeight: "600",
  },
  commentDate: {
    fontSize: 12,
  },
  commentContent: {
    fontSize: 14,
    lineHeight: 20,
  },
});
