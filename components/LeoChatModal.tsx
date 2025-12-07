import React, { useRef, useCallback, useState, useEffect } from "react";
import {
  StyleSheet,
  View,
  Modal,
  Pressable,
  TextInput,
  FlatList,
  ActivityIndicator,
  Keyboard,
  Platform,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useTheme } from "@/hooks/useTheme";
import { useAppStore } from "@/stores/appStore";
import { apiClient } from "@/services/api";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { ChatMessage } from "@/types/api";

export function LeoChatModal() {
  const { theme, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const flatListRef = useRef<FlatList>(null);
  const [inputText, setInputText] = useState("");
  const keyboardHeight = useSharedValue(0);

  useEffect(() => {
    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSubscription = Keyboard.addListener(showEvent, (e) => {
      keyboardHeight.value = withTiming(e.endCoordinates.height, { duration: 250 });
    });
    const hideSubscription = Keyboard.addListener(hideEvent, () => {
      keyboardHeight.value = withTiming(0, { duration: 250 });
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, [keyboardHeight]);

  const animatedInputStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateY: -keyboardHeight.value }],
    };
  });

  const animatedListStyle = useAnimatedStyle(() => {
    return {
      marginBottom: keyboardHeight.value,
    };
  });
  
  const isLeoOpen = useAppStore((state) => state.isLeoOpen);
  const setLeoOpen = useAppStore((state) => state.setLeoOpen);
  const chatMessages = useAppStore((state) => state.chatMessages);
  const addChatMessage = useAppStore((state) => state.addChatMessage);
  const updateLastAssistantMessage = useAppStore((state) => state.updateLastAssistantMessage);
  const isChatLoading = useAppStore((state) => state.isChatLoading);
  const setChatLoading = useAppStore((state) => state.setChatLoading);
  const isInTeamPortal = useAppStore((state) => state.isInTeamPortal);

  useEffect(() => {
    if (isInTeamPortal && isLeoOpen) {
      setLeoOpen(false);
    }
  }, [isInTeamPortal, isLeoOpen, setLeoOpen]);

  const handleClose = () => {
    setLeoOpen(false);
  };

  const handleSend = useCallback(async () => {
    if (!inputText.trim() || isChatLoading) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: "user",
      content: inputText.trim(),
      timestamp: Date.now(),
    };

    addChatMessage(userMessage);
    setInputText("");
    setChatLoading(true);

    const assistantMessage: ChatMessage = {
      id: (Date.now() + 1).toString(),
      role: "assistant",
      content: "",
      timestamp: Date.now(),
    };
    addChatMessage(assistantMessage);

    try {
      const history = chatMessages.map((msg) => ({
        role: msg.role,
        content: msg.content,
      }));

      await apiClient.sendChatMessage(
        userMessage.content,
        history,
        (chunk) => {
          updateLastAssistantMessage(chunk);
        }
      );
    } catch (error) {
      updateLastAssistantMessage(
        "I apologize, but I'm having trouble connecting right now. Please try again in a moment."
      );
    } finally {
      setChatLoading(false);
    }
  }, [inputText, isChatLoading, chatMessages]);

  if (isInTeamPortal) {
    return null;
  }

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const isUser = item.role === "user";

    return (
      <View
        style={[
          styles.messageContainer,
          isUser ? styles.userMessage : styles.assistantMessage,
        ]}
      >
        <View
          style={[
            styles.messageBubble,
            {
              backgroundColor: isUser ? theme.primary : theme.backgroundDefault,
            },
          ]}
        >
          <ThemedText
            style={[
              styles.messageText,
              { color: isUser ? "#FFFFFF" : theme.text },
            ]}
          >
            {item.content || (isChatLoading && item.role === "assistant" ? "..." : "")}
          </ThemedText>
        </View>
      </View>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <View style={[styles.leoIcon, { backgroundColor: theme.primary }]}>
        <Feather name="message-circle" size={32} color="#FFFFFF" />
      </View>
      <ThemedText type="h3" style={styles.emptyTitle}>
        Hi! I'm LEO
      </ThemedText>
      <ThemedText secondary style={styles.emptySubtitle}>
        Your Pioneer Athletic Center assistant. Ask me about programs, classes, camps, or anything else!
      </ThemedText>
    </View>
  );

  const HEADER_HEIGHT = 60;
  const INPUT_CONTAINER_HEIGHT = 70;

  return (
    <Modal
      visible={isLeoOpen}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <ThemedView style={styles.container}>
        <View
          style={[
            styles.header,
            { 
              paddingTop: insets.top + Spacing.md,
              borderBottomColor: theme.border,
              backgroundColor: theme.backgroundRoot,
            },
          ]}
        >
          <View style={styles.headerTitleContainer}>
            <View style={[styles.headerIcon, { backgroundColor: theme.primary }]}>
              <Feather name="message-circle" size={20} color="#FFFFFF" />
            </View>
            <ThemedText type="h4">LEO Assistant</ThemedText>
          </View>
          <Pressable
            onPress={handleClose}
            style={({ pressed }) => [
              styles.closeButton,
              { opacity: pressed ? 0.6 : 1 },
            ]}
            accessibilityLabel="Close chat"
            accessibilityRole="button"
          >
            <Feather name="x" size={24} color={theme.text} />
          </Pressable>
        </View>

        <Animated.FlatList
          ref={flatListRef}
          data={chatMessages}
          renderItem={renderMessage}
          keyExtractor={(item) => item.id}
          style={[styles.messageList, animatedListStyle]}
          contentContainerStyle={[
            styles.messagesList,
            chatMessages.length === 0 && styles.emptyList,
            { paddingBottom: INPUT_CONTAINER_HEIGHT + Spacing.md },
          ]}
          ListEmptyComponent={renderEmptyState}
          onContentSizeChange={() => {
            if (chatMessages.length > 0) {
              flatListRef.current?.scrollToEnd({ animated: true });
            }
          }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
        />

        <Animated.View
          style={[
            styles.inputContainer,
            { 
              paddingBottom: Math.max(insets.bottom, Spacing.md),
              borderTopColor: theme.border,
              backgroundColor: theme.backgroundRoot,
            },
            animatedInputStyle,
          ]}
        >
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: theme.backgroundDefault,
                  color: theme.text,
                },
              ]}
              placeholder="Type a message..."
              placeholderTextColor={theme.textSecondary}
              value={inputText}
              onChangeText={setInputText}
              multiline
              maxLength={1000}
              onSubmitEditing={handleSend}
              returnKeyType="send"
              blurOnSubmit={false}
            />
            <Pressable
              onPress={handleSend}
              disabled={!inputText.trim() || isChatLoading}
              style={({ pressed }) => [
                styles.sendButton,
                {
                  backgroundColor: theme.primary,
                  opacity: (!inputText.trim() || isChatLoading) ? 0.5 : pressed ? 0.8 : 1,
                },
              ]}
              accessibilityLabel="Send message"
              accessibilityRole="button"
            >
              {isChatLoading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Feather name="send" size={20} color="#FFFFFF" />
              )}
            </Pressable>
        </Animated.View>
      </ThemedView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  messageList: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
  },
  headerTitleContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  headerIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  closeButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  messagesList: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  emptyList: {
    flex: 1,
    justifyContent: "center",
  },
  emptyState: {
    alignItems: "center",
    paddingHorizontal: Spacing.xl,
  },
  leoIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.lg,
  },
  emptyTitle: {
    marginBottom: Spacing.sm,
    textAlign: "center",
  },
  emptySubtitle: {
    textAlign: "center",
  },
  messageContainer: {
    marginBottom: Spacing.md,
  },
  userMessage: {
    alignItems: "flex-end",
  },
  assistantMessage: {
    alignItems: "flex-start",
  },
  messageBubble: {
    maxWidth: "80%",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
  },
  messageText: {
    fontSize: 16,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    gap: Spacing.sm,
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.xl,
    fontSize: 16,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
});
