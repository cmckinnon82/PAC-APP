import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { ChatMessage, Announcement } from "@/types/api";

interface AppState {
  chatMessages: ChatMessage[];
  dismissedAnnouncements: string[];
  isLeoOpen: boolean;
  isChatLoading: boolean;
  
  addChatMessage: (message: ChatMessage) => void;
  updateLastAssistantMessage: (content: string) => void;
  clearChatMessages: () => void;
  dismissAnnouncement: (id: string) => void;
  setLeoOpen: (open: boolean) => void;
  setChatLoading: (loading: boolean) => void;
  loadPersistedState: () => Promise<void>;
}

const STORAGE_KEYS = {
  dismissedAnnouncements: "pioneer_dismissed_announcements",
};

export const useAppStore = create<AppState>((set, get) => ({
  chatMessages: [],
  dismissedAnnouncements: [],
  isLeoOpen: false,
  isChatLoading: false,

  addChatMessage: (message) => {
    set((state) => ({
      chatMessages: [...state.chatMessages, message],
    }));
  },

  updateLastAssistantMessage: (content) => {
    set((state) => {
      const messages = [...state.chatMessages];
      const lastIndex = messages.length - 1;
      if (lastIndex >= 0 && messages[lastIndex].role === "assistant") {
        messages[lastIndex] = {
          ...messages[lastIndex],
          content: messages[lastIndex].content + content,
        };
      }
      return { chatMessages: messages };
    });
  },

  clearChatMessages: () => {
    set({ chatMessages: [] });
  },

  dismissAnnouncement: async (id) => {
    const newDismissed = [...get().dismissedAnnouncements, id];
    set({ dismissedAnnouncements: newDismissed });
    try {
      await AsyncStorage.setItem(
        STORAGE_KEYS.dismissedAnnouncements,
        JSON.stringify(newDismissed)
      );
    } catch (error) {
      console.error("Failed to persist dismissed announcements:", error);
    }
  },

  setLeoOpen: (open) => {
    set({ isLeoOpen: open });
  },

  setChatLoading: (loading) => {
    set({ isChatLoading: loading });
  },

  loadPersistedState: async () => {
    try {
      const dismissed = await AsyncStorage.getItem(
        STORAGE_KEYS.dismissedAnnouncements
      );
      if (dismissed) {
        set({ dismissedAnnouncements: JSON.parse(dismissed) });
      }
    } catch (error) {
      console.error("Failed to load persisted state:", error);
    }
  },
}));
