import React, { useState } from "react";
import {
  View,
  StyleSheet,
  FlatList,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTheme } from "@/hooks/useTheme";
import { ThemedText } from "@/components/ThemedText";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { TeamStackParamList } from "@/navigation/TeamNavigator";
import type { TeamChatMessage } from "@/types/teamApi";

type RouteParams = RouteProp<TeamStackParamList, "TeamChatRoom">;

const MOCK_MESSAGES: TeamChatMessage[] = [
  {
    id: 1,
    chatRoomId: 1,
    senderId: 1,
    senderName: "Me",
    content: "hi",
    messageType: "text",
    isDeleted: false,
    createdAt: "2025-12-04T16:57:00Z",
    attachments: [],
    reactions: [
      { emoji: "thumbs-up", count: 1, userReacted: false },
      { emoji: "heart", count: 1, userReacted: false },
      { emoji: "star-struck", count: 1, userReacted: false },
      { emoji: "hushed", count: 1, userReacted: false },
    ],
  },
  {
    id: 2,
    chatRoomId: 1,
    senderId: 1,
    senderName: "Me",
    content: "well that was underwhelming",
    messageType: "text",
    isDeleted: false,
    createdAt: "2025-12-04T17:15:00Z",
    attachments: [],
    reactions: [
      { emoji: "star-struck", count: 1, userReacted: true },
    ],
  },
  {
    id: 3,
    chatRoomId: 1,
    senderId: 1,
    senderName: "Me",
    content: "Wow!",
    messageType: "text",
    isDeleted: false,
    createdAt: "2025-12-04T23:39:00Z",
    attachments: [],
    reactions: [
      { emoji: "fire", count: 1, userReacted: false },
    ],
  },
];

const EMOJI_MAP: Record<string, string> = {
  "thumbs-up": "thumbs-up",
  "heart": "heart",
  "star-struck": "star",
  "hushed": "meh",
  "fire": "zap",
};

export default function TeamChatRoomScreen() {
  const { theme, isDark } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<TeamStackParamList>>();
  const route = useRoute<RouteParams>();
  const insets = useSafeAreaInsets();

  const [message, setMessage] = useState("");
  const messages = MOCK_MESSAGES;
  const roomName = "Main Chat";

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

  const handleSend = () => {
    if (message.trim()) {
      setMessage("");
    }
  };

  const renderMessage = ({ item, index }: { item: TeamChatMessage; index: number }) => {
    const isMe = item.senderName === "Me";
    const showDateHeader = index === messages.length - 1 ||
      formatDate(item.createdAt) !== formatDate(messages[index + 1]?.createdAt);

    return (
      <View>
        {showDateHeader ? (
          <View style={styles.dateHeader}>
            <ThemedText secondary style={styles.dateText}>
              {formatDate(item.createdAt)}
            </ThemedText>
          </View>
        ) : null}
        
        <View style={[styles.messageContainer, isMe && styles.messageContainerMe]}>
          {isMe ? (
            <ThemedText secondary style={styles.senderName}>Me</ThemedText>
          ) : null}
          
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

          {item.reactions.length > 0 ? (
            <View style={styles.reactionsRow}>
              {item.reactions.map((reaction, i) => (
                <View
                  key={i}
                  style={[
                    styles.reactionBadge,
                    { backgroundColor: reaction.userReacted ? `${theme.primary}15` : theme.backgroundSecondary },
                  ]}
                >
                  <Feather
                    name={EMOJI_MAP[reaction.emoji] as any || "smile"}
                    size={12}
                    color={reaction.userReacted ? theme.primary : theme.textSecondary}
                  />
                  <ThemedText style={styles.reactionCount}>{reaction.count}</ThemedText>
                </View>
              ))}
            </View>
          ) : null}

          <ThemedText secondary style={styles.messageTime}>
            {formatTime(item.createdAt)}
          </ThemedText>
        </View>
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
          <ThemedText secondary style={styles.roomStatus}>Connecting...</ThemedText>
        </View>
      </View>

      <FlatList
        data={messages}
        renderItem={renderMessage}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.messagesList}
        inverted
        ListHeaderComponent={
          <Pressable style={[styles.loadMoreButton, { backgroundColor: theme.primary }]}>
            <ThemedText style={styles.loadMoreText}>Load older messages</ThemedText>
          </Pressable>
        }
      />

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
            onChangeText={setMessage}
            multiline
          />
        </View>
        <Pressable
          onPress={handleSend}
          style={[styles.sendButton, { backgroundColor: theme.primary }]}
        >
          <Feather name="send" size={18} color="#FFFFFF" />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
    marginTop: Spacing.xs,
    gap: Spacing.xs,
  },
  reactionBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
  },
  reactionCount: {
    fontSize: 11,
    marginLeft: 2,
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
    fontSize: 15,
    minHeight: 20,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.full,
    alignItems: "center",
    justifyContent: "center",
  },
});
