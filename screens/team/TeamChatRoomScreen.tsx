import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  View,
  StyleSheet,
  FlatList,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
  Modal,
  Keyboard,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTheme } from "@/hooks/useTheme";
import { useTeamChatRoom, useTeamChatMessages, useSendChatMessage, useMarkRoomAsRead, useAddMessageReaction, useRemoveMessageReaction } from "@/hooks/useTeamApi";
import { useTeamChatSocket } from "@/hooks/useTeamChatSocket";
import { useTeamAuthStore } from "@/stores/teamAuthStore";
import { useNetworkStatus } from "@/hooks/useNetworkStatus";
import { ThemedText } from "@/components/ThemedText";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { TeamStackParamList } from "@/navigation/TeamNavigator";
import type { TeamChatMessage, ChatReaction, ReactionMember } from "@/types/teamApi";

type RouteParams = RouteProp<TeamStackParamList, "TeamChatRoom">;

const REACTION_EMOJIS = [
  "\u{1F44D}",
  "\u2764\uFE0F",
  "\u{1F602}",
  "\u{1F929}",
  "\u{1F62E}",
  "\u{1F525}",
  "\u{1F389}",
  "\u{1F44F}",
];

export default function TeamChatRoomScreen() {
  const { theme, isDark } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<TeamStackParamList>>();
  const route = useRoute<RouteParams>();
  const insets = useSafeAreaInsets();
  const { member, isAuthenticated } = useTeamAuthStore();
  const { isOnline } = useNetworkStatus();

  const flatListRef = useRef<FlatList>(null);

  const { roomId } = route.params;
  const [message, setMessage] = useState("");
  const [selectedMessageId, setSelectedMessageId] = useState<number | null>(null);
  const [showReactionPicker, setShowReactionPicker] = useState(false);
  const [allMessages, setAllMessages] = useState<TeamChatMessage[]>([]);
  const [beforeId, setBeforeId] = useState<number | undefined>(undefined);
  const [loadingMore, setLoadingMore] = useState(false);
  const [showReactionDetails, setShowReactionDetails] = useState(false);
  const [selectedReaction, setSelectedReaction] = useState<ChatReaction | null>(null);

  const { data: room, isLoading: roomLoading } = useTeamChatRoom(roomId);
  const { data: messagesData, isLoading: messagesLoading, refetch, error: messagesError } = useTeamChatMessages(roomId, { limit: 50, before: beforeId });
  const sendMessageMutation = useSendChatMessage(roomId);
  const markAsReadMutation = useMarkRoomAsRead(roomId);
  const addReactionMutation = useAddMessageReaction(roomId);
  const removeReactionMutation = useRemoveMessageReaction(roomId);

  const {
    connectionState,
    isConnected: wsConnected,
    typingUsers,
    sendMessage: wsSendMessage,
    setTyping,
    addReaction: wsAddReaction,
    removeReaction: wsRemoveReaction,
  } = useTeamChatSocket({
    roomId,
    onNewMessage: (newMessage) => {
      setAllMessages((prev) => {
        if (prev.some((m) => m.id === newMessage.id)) return prev;
        return [newMessage, ...prev];
      });
    },
    onReactionUpdate: (messageId, reactions) => {
      setAllMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, reactions } : m))
      );
    },
  });

  const roomName = room?.name || "Chat";

  useEffect(() => {
    if (messagesData?.messages) {
      const sortedMessages = [...messagesData.messages].sort((a, b) => 
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      
      if (beforeId) {
        setAllMessages(prev => {
          const existingIds = new Set(prev.map(m => m.id));
          const newMessages = sortedMessages.filter(m => !existingIds.has(m.id));
          const merged = [...prev, ...newMessages];
          return merged.sort((a, b) => 
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
        });
        setLoadingMore(false);
      } else {
        setAllMessages(sortedMessages);
      }
    }
  }, [messagesData, beforeId, messagesLoading]);


  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return "Today";
    } else if (date.toDateString() === yesterday.toDateString()) {
      return "Yesterday";
    }
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  useEffect(() => {
    if (room?.unreadCount && room.unreadCount > 0) {
      markAsReadMutation.mutate();
    }
  }, [room?.unreadCount]);

  const handleSend = () => {
    const trimmedMessage = message.trim();
    if (!trimmedMessage) return;

    if (!isOnline) {
      Alert.alert("Offline", "You need to be online to send messages.");
      return;
    }

    Keyboard.dismiss();

    if (wsConnected) {
      wsSendMessage(trimmedMessage);
      setMessage("");
      setTyping(false);
    } else {
      sendMessageMutation.mutate(trimmedMessage, {
        onSuccess: () => {
          setMessage("");
          refetch();
        },
        onError: (error) => {
          Alert.alert("Send Failed", error instanceof Error ? error.message : "Please try again.");
        },
      });
    }
  };

  const handleTextChange = (text: string) => {
    setMessage(text);
    if (wsConnected && text.trim()) {
      setTyping(true);
    }
  };

  const handleLongPress = useCallback((messageId: number) => {
    setSelectedMessageId(messageId);
    setShowReactionPicker(true);
  }, []);

  const handleLoadMore = useCallback(() => {
    if (loadingMore || !messagesData?.hasMore || allMessages.length === 0) return;
    setLoadingMore(true);
    const oldestMessage = allMessages[allMessages.length - 1];
    setBeforeId(oldestMessage.id);
  }, [loadingMore, messagesData?.hasMore, allMessages]);

  const handleAddReaction = (emoji: string) => {
    if (!selectedMessageId) return;

    const selectedMessage = allMessages.find(m => m.id === selectedMessageId);
    const existingReaction = selectedMessage?.reactions?.find(r => r.emoji === emoji && r.userReacted);

    setAllMessages((prev) =>
      prev.map((m) => {
        if (m.id !== selectedMessageId) return m;
        const reactions = m.reactions || [];
        if (existingReaction) {
          return {
            ...m,
            reactions: reactions
              .map((r) =>
                r.emoji === emoji
                  ? { ...r, count: Math.max(0, r.count - 1), userReacted: false }
                  : r
              )
              .filter((r) => r.count > 0),
          };
        } else {
          const existing = reactions.find((r) => r.emoji === emoji);
          if (existing) {
            return {
              ...m,
              reactions: reactions.map((r) =>
                r.emoji === emoji ? { ...r, count: r.count + 1, userReacted: true } : r
              ),
            };
          } else {
            return {
              ...m,
              reactions: [...reactions, { emoji, count: 1, userReacted: true }],
            };
          }
        }
      })
    );

    if (wsConnected) {
      if (existingReaction) {
        wsRemoveReaction(selectedMessageId, emoji);
      } else {
        wsAddReaction(selectedMessageId, emoji);
      }
    } else {
      if (existingReaction) {
        removeReactionMutation.mutate({ messageId: selectedMessageId, emoji });
      } else {
        addReactionMutation.mutate({ messageId: selectedMessageId, emoji });
      }
    }

    setShowReactionPicker(false);
    setSelectedMessageId(null);
  };

  const handleToggleReaction = (messageId: number, reaction: ChatReaction) => {
    setAllMessages((prev) =>
      prev.map((m) => {
        if (m.id !== messageId) return m;
        const reactions = m.reactions || [];
        if (reaction.userReacted) {
          return {
            ...m,
            reactions: reactions
              .map((r) =>
                r.emoji === reaction.emoji
                  ? { ...r, count: Math.max(0, r.count - 1), userReacted: false }
                  : r
              )
              .filter((r) => r.count > 0),
          };
        } else {
          return {
            ...m,
            reactions: reactions.map((r) =>
              r.emoji === reaction.emoji ? { ...r, count: r.count + 1, userReacted: true } : r
            ),
          };
        }
      })
    );

    if (wsConnected) {
      if (reaction.userReacted) {
        wsRemoveReaction(messageId, reaction.emoji);
      } else {
        wsAddReaction(messageId, reaction.emoji);
      }
    } else {
      if (reaction.userReacted) {
        removeReactionMutation.mutate({ messageId, emoji: reaction.emoji });
      } else {
        addReactionMutation.mutate({ messageId, emoji: reaction.emoji });
      }
    }
  };

  const handleShowReactionDetails = (reaction: ChatReaction) => {
    setSelectedReaction(reaction);
    setShowReactionDetails(true);
  };

  const getConnectionStatusText = () => {
    if (!isOnline) return "Offline";
    switch (connectionState) {
      case "connected": return "Connected";
      case "connecting": return "Connecting...";
      case "reconnecting": return "Reconnecting...";
      default: return room?.description || "Disconnected";
    }
  };

  const getTypingText = () => {
    if (typingUsers.length === 0) return null;
    if (typingUsers.length === 1) return "Someone is typing...";
    return `${typingUsers.length} people are typing...`;
  };

  const renderMessage = ({ item, index }: { item: TeamChatMessage; index: number }) => {
    const isMe = member?.id ? item.senderId === member.id : false;
    const showDateHeader = index === allMessages.length - 1 ||
      formatDate(item.createdAt) !== formatDate(allMessages[index + 1]?.createdAt);

    return (
      <View>
        {showDateHeader ? (
          <View style={styles.dateHeader}>
            <ThemedText secondary style={styles.dateText}>
              {formatDate(item.createdAt)}
            </ThemedText>
          </View>
        ) : null}
        
        <Pressable
          onLongPress={() => handleLongPress(item.id)}
          delayLongPress={300}
          style={[styles.messageContainer, isMe && styles.messageContainerMe]}
        >
          {!isMe ? (
            <ThemedText secondary style={styles.senderName}>{item.senderName}</ThemedText>
          ) : (
            <ThemedText secondary style={styles.senderNameMe}>Me</ThemedText>
          )}
          
          <View style={[
            styles.messageBubble,
            isMe ? { backgroundColor: theme.primary } : { backgroundColor: theme.backgroundSecondary },
          ]}>
            <ThemedText
              style={styles.messageText}
              lightColor={isMe ? "#FFFFFF" : theme.text}
              darkColor={isMe ? "#FFFFFF" : theme.text}
            >
              {item.content}
            </ThemedText>
          </View>

          {item.reactions && item.reactions.length > 0 ? (
            <View style={[styles.reactionsRow, isMe && styles.reactionsRowMe]}>
              {item.reactions.map((reaction, i) => (
                <Pressable
                  key={i}
                  onPress={() => handleToggleReaction(item.id, reaction)}
                  onLongPress={() => handleShowReactionDetails(reaction)}
                  delayLongPress={300}
                  style={[
                    styles.reactionBadge,
                    { 
                      backgroundColor: reaction.userReacted ? `${theme.primary}20` : theme.backgroundSecondary,
                      borderColor: reaction.userReacted ? theme.primary : "transparent",
                    },
                  ]}
                >
                  <ThemedText style={styles.reactionEmoji}>
                    {reaction.emoji}
                  </ThemedText>
                  <ThemedText style={[styles.reactionCount, reaction.userReacted && { color: theme.primary }]}>
                    {reaction.count}
                  </ThemedText>
                </Pressable>
              ))}
            </View>
          ) : null}

          <ThemedText secondary style={styles.messageTime}>
            {formatTime(item.createdAt)}
          </ThemedText>
        </Pressable>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={0}
    >
      <View style={[styles.header, { paddingTop: insets.top + Spacing.sm, borderBottomColor: theme.border }]}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
          <Feather name="arrow-left" size={24} color={theme.text} />
        </Pressable>
        <View style={[styles.roomIcon, { backgroundColor: `${theme.primary}15` }]}>
          <Feather name="users" size={20} color={theme.primary} />
        </View>
        <View style={styles.roomInfo}>
          <ThemedText style={styles.roomName}>{roomName}</ThemedText>
          <View style={styles.statusRow}>
            {connectionState === "connected" ? (
              <View style={[styles.statusDot, { backgroundColor: "#28A745" }]} />
            ) : connectionState === "connecting" || connectionState === "reconnecting" ? (
              <View style={[styles.statusDot, { backgroundColor: "#FFC107" }]} />
            ) : (
              <View style={[styles.statusDot, { backgroundColor: "#DC3545" }]} />
            )}
            <ThemedText secondary style={styles.roomStatus}>
              {getTypingText() || getConnectionStatusText()}
            </ThemedText>
          </View>
        </View>
      </View>

      {messagesLoading && allMessages.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      ) : (
        <FlatList
          data={allMessages}
          renderItem={renderMessage}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={[
            styles.messagesList,
            allMessages.length === 0 && styles.emptyListContainer,
          ]}
          inverted
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Feather name="message-circle" size={48} color={theme.textSecondary} />
              <ThemedText secondary style={styles.emptyText}>
                No messages yet. Start the conversation!
              </ThemedText>
            </View>
          }
          ListFooterComponent={
            messagesData?.hasMore ? (
              <Pressable 
                style={[styles.loadMoreButton, { backgroundColor: theme.primary }]}
                onPress={handleLoadMore}
                disabled={loadingMore}
              >
                {loadingMore ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <ThemedText style={styles.loadMoreText}>Load older messages</ThemedText>
                )}
              </Pressable>
            ) : null
          }
        />
      )}

      <View style={[
        styles.inputContainer,
        { 
          backgroundColor: theme.backgroundRoot,
          borderTopColor: theme.border,
          paddingBottom: insets.bottom + Spacing.sm,
        },
      ]}>
        <View style={[styles.inputWrapper, { backgroundColor: theme.backgroundSecondary, borderColor: theme.border }]}>
          <TextInput
            style={[styles.textInput, { color: theme.text }]}
            placeholder="Type a message..."
            placeholderTextColor={theme.textSecondary}
            value={message}
            onChangeText={handleTextChange}
            multiline
            editable={true}
            autoCorrect={true}
            returnKeyType="default"
          />
        </View>
        <Pressable
          onPress={handleSend}
          disabled={sendMessageMutation.isPending || !message.trim()}
          style={({ pressed }) => [
            styles.sendButton,
            { backgroundColor: message.trim() ? theme.primary : theme.backgroundSecondary },
            pressed && { opacity: 0.7 },
          ]}
        >
          {sendMessageMutation.isPending ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Feather name="send" size={18} color={message.trim() ? "#FFFFFF" : theme.textSecondary} />
          )}
        </Pressable>
      </View>

      <Modal
        visible={showReactionPicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowReactionPicker(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setShowReactionPicker(false)}
        >
          <Pressable 
            style={[styles.reactionPickerContainer, { backgroundColor: theme.backgroundRoot }]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.reactionPickerGrid}>
              {REACTION_EMOJIS.map((emoji) => (
                <Pressable
                  key={emoji}
                  style={({ pressed }) => [
                    styles.reactionPickerItem,
                    pressed && { backgroundColor: theme.backgroundSecondary },
                  ]}
                  onPress={() => handleAddReaction(emoji)}
                >
                  <View style={{ pointerEvents: "none" }}>
                    <ThemedText style={styles.reactionPickerEmoji} selectable={false}>
                      {emoji}
                    </ThemedText>
                  </View>
                </Pressable>
              ))}
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal
        visible={showReactionDetails}
        transparent
        animationType="fade"
        onRequestClose={() => setShowReactionDetails(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setShowReactionDetails(false)}
        >
          <Pressable 
            style={[styles.reactionDetailsContainer, { backgroundColor: theme.backgroundRoot }]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.reactionDetailsHeader}>
              <ThemedText style={styles.reactionDetailsEmoji}>
                {selectedReaction?.emoji}
              </ThemedText>
              <ThemedText style={styles.reactionDetailsTitle}>
                {selectedReaction?.count} {selectedReaction?.count === 1 ? "reaction" : "reactions"}
              </ThemedText>
            </View>
            <View style={styles.reactionDetailsList}>
              {selectedReaction?.reactedBy && selectedReaction.reactedBy.length > 0 ? (
                selectedReaction.reactedBy.map((member, index) => (
                  <View key={member.memberId} style={[
                    styles.reactionDetailsItem,
                    index < (selectedReaction.reactedBy?.length || 0) - 1 && { borderBottomWidth: 1, borderBottomColor: theme.border }
                  ]}>
                    <View style={[styles.reactionMemberAvatar, { backgroundColor: `${theme.primary}20` }]}>
                      <ThemedText style={[styles.reactionMemberInitial, { color: theme.primary }]}>
                        {member.name.charAt(0).toUpperCase()}
                      </ThemedText>
                    </View>
                    <ThemedText style={styles.reactionMemberName}>{member.name}</ThemedText>
                  </View>
                ))
              ) : (
                <ThemedText secondary style={styles.reactionNoDetails}>
                  {selectedReaction?.count === 1 ? "1 person reacted" : `${selectedReaction?.count} people reacted`}
                </ThemedText>
              )}
            </View>
            <Pressable
              style={[styles.reactionDetailsCloseButton, { backgroundColor: theme.backgroundSecondary }]}
              onPress={() => setShowReactionDetails(false)}
            >
              <ThemedText style={styles.reactionDetailsCloseText}>Close</ThemedText>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing["2xl"] * 2,
    transform: [{ scaleY: -1 }],
  },
  emptyListContainer: {
    flexGrow: 1,
    justifyContent: "center",
  },
  emptyText: {
    fontSize: 14,
    textAlign: "center",
    marginTop: Spacing.md,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
  },
  backButton: {
    padding: Spacing.xs,
    marginRight: Spacing.sm,
  },
  roomIcon: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.full,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.sm,
  },
  roomInfo: {
    flex: 1,
  },
  roomName: {
    fontSize: 16,
    fontWeight: "600",
  },
  roomStatus: {
    fontSize: 12,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: Spacing.xs,
  },
  messagesList: {
    padding: Spacing.lg,
    paddingTop: Spacing.md,
  },
  loadMoreButton: {
    alignSelf: "center",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    marginBottom: Spacing.lg,
  },
  loadMoreText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "500",
  },
  dateHeader: {
    alignItems: "center",
    marginVertical: Spacing.md,
  },
  dateText: {
    fontSize: 12,
    backgroundColor: "rgba(0,0,0,0.05)",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  messageContainer: {
    marginBottom: Spacing.lg,
    maxWidth: "80%",
  },
  messageContainerMe: {
    alignSelf: "flex-end",
    alignItems: "flex-end",
  },
  senderName: {
    fontSize: 12,
    marginBottom: Spacing.xs,
  },
  senderNameMe: {
    fontSize: 12,
    marginBottom: Spacing.xs,
    textAlign: "right",
  },
  messageBubble: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.lg,
  },
  messageText: {
    fontSize: 15,
  },
  reactionsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: Spacing.xs,
    gap: Spacing.xs,
  },
  reactionsRowMe: {
    justifyContent: "flex-end",
  },
  reactionBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  reactionEmoji: {
    fontSize: 14,
  },
  reactionCount: {
    fontSize: 12,
    marginLeft: 4,
    fontWeight: "500",
  },
  messageTime: {
    fontSize: 11,
    marginTop: Spacing.xs,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
  },
  inputWrapper: {
    flex: 1,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    marginRight: Spacing.sm,
    maxHeight: 100,
  },
  textInput: {
    fontSize: 16,
    minHeight: 20,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
    justifyContent: "center",
    alignItems: "center",
  },
  reactionPickerContainer: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.md,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
  },
  reactionPickerGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    maxWidth: 280,
    justifyContent: "center",
    gap: Spacing.xs,
  },
  reactionPickerItem: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  reactionPickerEmoji: {
    fontSize: 28,
  },
  reactionDetailsContainer: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    minWidth: 250,
    maxWidth: 300,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
  },
  reactionDetailsHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.md,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.1)",
  },
  reactionDetailsEmoji: {
    fontSize: 32,
    marginRight: Spacing.sm,
  },
  reactionDetailsTitle: {
    fontSize: 16,
    fontWeight: "600",
  },
  reactionDetailsList: {
    maxHeight: 300,
  },
  reactionDetailsItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.sm,
  },
  reactionMemberAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.sm,
  },
  reactionMemberInitial: {
    fontSize: 14,
    fontWeight: "600",
  },
  reactionMemberName: {
    fontSize: 15,
  },
  reactionDetailsCloseButton: {
    marginTop: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    alignItems: "center",
  },
  reactionDetailsCloseText: {
    fontSize: 15,
    fontWeight: "500",
  },
  reactionNoDetails: {
    fontSize: 14,
    textAlign: "center",
    paddingVertical: Spacing.md,
  },
});
