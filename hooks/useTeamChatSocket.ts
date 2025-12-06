import { useEffect, useState, useCallback, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { teamChatSocket, ChatSocketMessage, ConnectionState } from "@/services/teamChatSocket";
import { useTeamAuthStore } from "@/stores/teamAuthStore";
import type { TeamChatMessage, ChatReaction } from "@/types/teamApi";

interface TypingUser {
  memberId: number;
  expiresAt: number;
}

interface UseTeamChatSocketOptions {
  roomId: number;
  onNewMessage?: (message: TeamChatMessage) => void;
  onReactionUpdate?: (messageId: number, reactions: ChatReaction[]) => void;
}

interface UseTeamChatSocketReturn {
  connectionState: ConnectionState;
  isConnected: boolean;
  typingUsers: number[];
  sendMessage: (content: string) => void;
  setTyping: (isTyping: boolean) => void;
  addReaction: (messageId: number, emoji: string) => void;
  removeReaction: (messageId: number, emoji: string) => void;
}

const TYPING_TIMEOUT = 3000;

function snakeToCamel(str: string): string {
  return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
}

function transformKeys(obj: unknown): unknown {
  if (Array.isArray(obj)) {
    return obj.map(transformKeys);
  }
  if (obj !== null && typeof obj === "object") {
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj)) {
      result[snakeToCamel(key)] = transformKeys(value);
    }
    return result;
  }
  return obj;
}

export function useTeamChatSocket({ roomId, onNewMessage, onReactionUpdate }: UseTeamChatSocketOptions): UseTeamChatSocketReturn {
  const queryClient = useQueryClient();
  const { member } = useTeamAuthStore();
  const [connectionState, setConnectionState] = useState<ConnectionState>(teamChatSocket.getConnectionState());
  const [typingUsers, setTypingUsers] = useState<TypingUser[]>([]);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTypingSentRef = useRef<number>(0);

  useEffect(() => {
    teamChatSocket.connect(roomId);

    const unsubMessage = teamChatSocket.onMessage(handleSocketMessage);
    const unsubConnection = teamChatSocket.onConnectionChange(setConnectionState);

    return () => {
      unsubMessage();
      unsubConnection();
      
      teamChatSocket.leaveRoom(roomId);
      
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, [roomId]);

  const handleSocketMessage = useCallback((data: ChatSocketMessage) => {
    switch (data.type) {
      case "connected":
        console.log("[ChatSocketHook] Connected to rooms:", data.roomIds);
        break;

      case "new_message":
        if (data.roomId === roomId && data.message) {
          const transformedMessage = transformKeys(data.message) as TeamChatMessage;
          
          queryClient.setQueryData(
            ["teamChatMessages", roomId],
            (oldData: { messages: TeamChatMessage[]; hasMore: boolean } | undefined) => {
              if (!oldData) return oldData;
              
              const exists = oldData.messages.some((m) => m.id === transformedMessage.id);
              if (exists) return oldData;

              return {
                ...oldData,
                messages: [transformedMessage, ...oldData.messages],
              };
            }
          );

          onNewMessage?.(transformedMessage);

          queryClient.invalidateQueries({ queryKey: ["teamChatRooms"] });
        }
        break;

      case "reaction_updated":
        console.log("[ChatSocketHook] Received reaction_updated:", JSON.stringify(data));
        if (data.roomId === roomId && data.messageId && data.message) {
          const updatedMessage = transformKeys(data.message) as TeamChatMessage;
          console.log("[ChatSocketHook] Transformed message reactions:", JSON.stringify(updatedMessage.reactions));
          
          queryClient.setQueryData(
            ["teamChatMessages", roomId],
            (oldData: { messages: TeamChatMessage[]; hasMore: boolean } | undefined) => {
              if (!oldData) return oldData;
              return {
                ...oldData,
                messages: oldData.messages.map((m) =>
                  m.id === updatedMessage.id ? { ...m, reactions: updatedMessage.reactions } : m
                ),
              };
            }
          );

          onReactionUpdate?.(updatedMessage.id, updatedMessage.reactions || []);
        }
        break;

      case "user_typing":
        if (data.roomId === roomId && data.memberId && data.memberId !== member?.id) {
          setTypingUsers((prev) => {
            const filtered = prev.filter(
              (u) => u.memberId !== data.memberId && u.expiresAt > Date.now()
            );

            if (data.isTyping) {
              return [...filtered, { memberId: data.memberId!, expiresAt: Date.now() + TYPING_TIMEOUT }];
            }
            return filtered;
          });
        }
        break;

      case "message_deleted":
        if (data.roomId === roomId && data.messageId) {
          queryClient.setQueryData(
            ["teamChatMessages", roomId],
            (oldData: { messages: TeamChatMessage[]; hasMore: boolean } | undefined) => {
              if (!oldData) return oldData;
              return {
                ...oldData,
                messages: oldData.messages.filter((m) => m.id !== data.messageId),
              };
            }
          );
        }
        break;

      case "message_edited":
        if (data.roomId === roomId && data.message) {
          const transformedMessage = transformKeys(data.message) as TeamChatMessage;
          
          queryClient.setQueryData(
            ["teamChatMessages", roomId],
            (oldData: { messages: TeamChatMessage[]; hasMore: boolean } | undefined) => {
              if (!oldData) return oldData;
              return {
                ...oldData,
                messages: oldData.messages.map((m) =>
                  m.id === transformedMessage.id ? transformedMessage : m
                ),
              };
            }
          );
        }
        break;
    }
  }, [roomId, member?.id, queryClient, onNewMessage, onReactionUpdate]);

  useEffect(() => {
    const interval = setInterval(() => {
      setTypingUsers((prev) => prev.filter((u) => u.expiresAt > Date.now()));
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const sendMessage = useCallback((content: string) => {
    if (teamChatSocket.isConnected()) {
      teamChatSocket.sendMessage(roomId, content);
    }
  }, [roomId]);

  const setTyping = useCallback((isTyping: boolean) => {
    const now = Date.now();
    
    if (isTyping && now - lastTypingSentRef.current < 2000) {
      return;
    }

    lastTypingSentRef.current = now;
    teamChatSocket.sendTyping(roomId, isTyping);

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    if (isTyping) {
      typingTimeoutRef.current = setTimeout(() => {
        teamChatSocket.sendTyping(roomId, false);
      }, 2000);
    }
  }, [roomId]);

  const addReaction = useCallback((messageId: number, emoji: string) => {
    teamChatSocket.sendReaction(roomId, messageId, emoji);
  }, [roomId]);

  const removeReaction = useCallback((messageId: number, emoji: string) => {
    teamChatSocket.removeReaction(roomId, messageId, emoji);
  }, [roomId]);

  return {
    connectionState,
    isConnected: connectionState === "connected",
    typingUsers: typingUsers.map((u) => u.memberId),
    sendMessage,
    setTyping,
    addReaction,
    removeReaction,
  };
}
