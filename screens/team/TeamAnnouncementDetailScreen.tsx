import React, { useState } from "react";
import { View, StyleSheet, TextInput, Pressable, ActivityIndicator } from "react-native";
import { Feather } from "@expo/vector-icons";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RouteProp } from "@react-navigation/native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ScreenKeyboardAwareScrollView } from "@/components/ScreenKeyboardAwareScrollView";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { teamApiClient } from "@/services/teamApi";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { TeamStackParamList } from "@/navigation/TeamNavigator";

type Props = {
  navigation: NativeStackNavigationProp<TeamStackParamList, "TeamAnnouncementDetail">;
  route: RouteProp<TeamStackParamList, "TeamAnnouncementDetail">;
};

export default function TeamAnnouncementDetailScreen({ navigation, route }: Props) {
  const { announcementId } = route.params;
  const { theme, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [newComment, setNewComment] = useState("");

  const { data: announcement, isLoading } = useQuery({
    queryKey: ["team-announcement", announcementId],
    queryFn: () => teamApiClient.getAnnouncement(announcementId),
  });

  const { data: comments, refetch: refetchComments } = useQuery({
    queryKey: ["team-announcement-comments", announcementId],
    queryFn: () => teamApiClient.getAnnouncementComments(announcementId),
  });

  const { data: attachments } = useQuery({
    queryKey: ["team-announcement-attachments", announcementId],
    queryFn: () => teamApiClient.getAnnouncementAttachments(announcementId),
  });

  const addCommentMutation = useMutation({
    mutationFn: (content: string) => teamApiClient.addAnnouncementComment(announcementId, content),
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

  if (isLoading || !announcement) {
    return (
      <View style={[
        styles.loadingContainer, 
        { 
          backgroundColor: theme.backgroundRoot,
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
        }
      ]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  return (
    <ScreenKeyboardAwareScrollView>
      <View style={styles.container}>
        <View style={styles.header}>
          {announcement.isUrgent ? (
            <View style={[styles.urgentBadge, { backgroundColor: "#FEE2E2" }]}>
              <Feather name="alert-circle" size={14} color="#DC2626" />
              <ThemedText style={[styles.badgeText, { color: "#DC2626" }]}>
                Urgent
              </ThemedText>
            </View>
          ) : announcement.isPinned ? (
            <View style={[styles.pinnedBadge, { backgroundColor: `${theme.primary}15` }]}>
              <Feather name="pin" size={14} color={theme.primary} />
              <ThemedText style={[styles.badgeText, { color: theme.primary }]}>
                Pinned
              </ThemedText>
            </View>
          ) : null}
        </View>

        <ThemedText type="title" style={styles.title}>
          {announcement.title}
        </ThemedText>

        <View style={styles.meta}>
          {announcement.author ? (
            <ThemedText secondary style={styles.author}>
              {announcement.author.firstName} {announcement.author.lastName}
            </ThemedText>
          ) : null}
          <ThemedText secondary style={styles.date}>
            {new Date(announcement.createdAt).toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </ThemedText>
        </View>

        {announcement.groups.length > 0 ? (
          <View style={styles.groups}>
            {announcement.groups.map((group) => (
              <View
                key={group.id}
                style={[styles.groupBadge, { backgroundColor: theme.backgroundDefault }]}
              >
                <ThemedText secondary style={styles.groupText}>
                  {group.name}
                </ThemedText>
              </View>
            ))}
          </View>
        ) : null}

        <ThemedText style={styles.content}>{announcement.content}</ThemedText>

        {attachments && attachments.length > 0 ? (
          <View style={styles.attachmentsSection}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>
              Attachments
            </ThemedText>
            {attachments.map((attachment) => (
              <Card key={attachment.id} style={styles.attachmentCard}>
                <View style={styles.attachmentRow}>
                  <Feather name="paperclip" size={18} color={theme.primary} />
                  <View style={styles.attachmentInfo}>
                    <ThemedText style={styles.attachmentName}>{attachment.fileName}</ThemedText>
                    <ThemedText secondary style={styles.attachmentType}>
                      {attachment.fileType.toUpperCase()}
                    </ThemedText>
                  </View>
                  <Feather name="download" size={18} color={theme.textSecondary} />
                </View>
              </Card>
            ))}
          </View>
        ) : null}

        <View style={styles.commentsSection}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>
            Comments ({comments?.length || 0})
          </ThemedText>

          <View style={styles.commentInput}>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: theme.backgroundDefault,
                  borderColor: isDark ? theme.border : "#E5E7EB",
                  color: theme.text,
                },
              ]}
              placeholder="Add a comment..."
              placeholderTextColor={theme.textSecondary}
              value={newComment}
              onChangeText={setNewComment}
              multiline
              maxLength={500}
            />
            <Button
              onPress={handleSubmitComment}
              disabled={!newComment.trim() || addCommentMutation.isPending}
              style={styles.submitButton}
            >
              {addCommentMutation.isPending ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                "Post"
              )}
            </Button>
          </View>

          {comments?.map((comment) => (
            <Card key={comment.id} style={styles.commentCard}>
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
            </Card>
          ))}
        </View>
      </View>
    </ScreenKeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingVertical: Spacing.lg,
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  header: {
    marginBottom: Spacing.sm,
  },
  urgentBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.xs,
    gap: 6,
  },
  pinnedBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.xs,
    gap: 6,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "600",
  },
  title: {
    marginBottom: Spacing.sm,
  },
  meta: {
    marginBottom: Spacing.md,
  },
  author: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 2,
  },
  date: {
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
    borderRadius: BorderRadius.xs,
  },
  groupText: {
    fontSize: 12,
  },
  content: {
    fontSize: 16,
    lineHeight: 24,
    marginBottom: Spacing.xl,
  },
  attachmentsSection: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    marginBottom: Spacing.md,
  },
  attachmentCard: {
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  attachmentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  attachmentInfo: {
    flex: 1,
  },
  attachmentName: {
    fontSize: 14,
    fontWeight: "500",
  },
  attachmentType: {
    fontSize: 12,
  },
  commentsSection: {},
  commentInput: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 100,
    borderWidth: 1,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    fontSize: 15,
  },
  submitButton: {
    alignSelf: "flex-end",
    paddingHorizontal: Spacing.lg,
  },
  commentCard: {
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  commentHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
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
