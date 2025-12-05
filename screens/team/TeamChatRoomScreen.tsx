import React, { useState, useEffect, useRef } from "react";
import { View, StyleSheet, TextInput, Pressable, FlatList, KeyboardAvoidingView, Platform } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RouteProp } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { useTeamAuthStore } from "@/stores/teamAuthStore";
import { teamChatApi } from "@/services/teamApi";
import { Spacing, BorderRadius, Shadows } from "@/constants/theme";
import type { TeamStackParamList } from "@/navigation/TeamStackNavigator";
import type { ChatMessage } from "@/types/team";

type Props = {
  navigation: NativeStackNavigationProp<TeamStackParamList, "TeamChatRoom">;
  route: RouteProp<TeamStackParamList, "TeamChatRoom">;
};

export default function TeamChatRoomScreen({ navigation, route }: Props) {
  const { theme, isDark } = useTheme();
  const { roomId } = route.params;
  const { member } = useTeamAuthStore();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const flatListRef = useRef<FlatList>(null);

  const [message, setMessage] = useState("");

  const { data, refetch, isLoading } = useQuery({
    queryKey: ["team-chat-messages", roomId],
    queryFn: () => teamChatApi.getMessages(roomId, { limit: 50 }),
    staleTime: 1000 * 30,
  });

  const sendMutation = useMutation({
    mutationFn: (content: string) => teamChatApi.sendMessage(roomId, content),
    onSuccess: () => {
      setMessage("");
      refetch();
    },
  });

  useEffect(() => {
    teamChatApi.markAsRead(roomId);
    const interval = setInterval(() => {
      refetch();
    }, 5000);
    return () => clearInterval(interval);
  }, [roomId]);

  const handleSend = () => {
    if (message.trim()) {
      sendMutation.mutate(message.trim());
    }
  };

  const renderMessage = ({ item, index }: { item: ChatMessage; index: number }) => {
    const isOwn = item.senderId === member?.id;
    const showSender = !isOwn && (index === 0 || data?.messages[index - 1]?.senderId !== item.senderId);

    return (
      <View style={[styles.messageContainer, isOwn && styles.ownMessageContainer]}>
        {showSender ? (
          <ThemedText secondary style={styles.senderName}>
            {item.senderName}
          </ThemedText>
        ) : null}
        <View
          style={[
            styles.messageBubble,
            isOwn
              ? [styles.ownBubble, { backgroundColor: theme.primary }]
              : [styles.otherBubble, { backgroundColor: isDark ? theme.backgroundDefault : "#f0f0f0" }],
          ]}
        >
          <ThemedText style={[styles.messageText, isOwn && styles.ownMessageText]}>
            {item.content}
          </ThemedText>
        </View>
        <ThemedText secondary style={[styles.timeText, isOwn && styles.ownTimeText]}>
          {new Date(item.createdAt).toLocaleTimeString("en-US", {
            hour: "numeric",
            minute: "2-digit",
          })}
        </ThemedText>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={90}
    >
      <FlatList
        ref={flatListRef}
        data={data?.messages || []}
        renderItem={renderMessage}
        keyExtractor={(item) => String(item.id)}
        inverted
        contentContainerStyle={styles.messagesList}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <ThemedText secondary>No messages yet. Start the conversation!</ThemedText>
          </View>
        }
      />

      <View
        style={[
          styles.inputContainer,
          {
            backgroundColor: theme.backgroundDefault,
            paddingBottom: insets.bottom || Spacing.md,
            borderTopColor: theme.border,
          },
        ]}
      >
        <TextInput
          style={[
            styles.textInput,
            { backgroundColor: theme.backgroundSecondary, color: theme.text },
          ]}
          placeholder="Type a message..."
          placeholderTextColor={theme.textSecondary}
          value={message}
          onChangeText={setMessage}
          multiline
          maxLength={1000}
        />
        <Pressable
          onPress={handleSend}
          disabled={!message.trim() || sendMutation.isPending}
          style={({ pressed }) => [
            styles.sendButton,
            {
              backgroundColor: theme.primary,
              opacity: !message.trim() || sendMutation.isPending ? 0.5 : pressed ? 0.8 : 1,
            },
          ]}
        >
          <Feather name="send" size={18} color="#fff" />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  messagesList: {
    padding: Spacing.md,
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.xl,
  },
  messageContainer: {
    marginBottom: Spacing.md,
    maxWidth: "80%",
  },
  ownMessageContainer: {
    alignSelf: "flex-end",
  },
  senderName: {
    fontSize: 12,
    marginBottom: 2,
    marginLeft: Spacing.sm,
  },
  messageBubble: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.lg,
  },
  ownBubble: {
    borderBottomRightRadius: 4,
  },
  otherBubble: {
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 20,
  },
  ownMessageText: {
    color: "#fff",
  },
  timeText: {
    fontSize: 11,
    marginTop: 2,
    marginLeft: Spacing.sm,
  },
  ownTimeText: {
    textAlign: "right",
    marginRight: Spacing.sm,
    marginLeft: 0,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    gap: Spacing.sm,
  },
  textInput: {
    flex: 1,
    minHeight: 44,
    maxHeight: 100,
    borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    fontSize: 15,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
});
