import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { ChatMessage, Announcement } from "@/types/api";

interface FavoriteItem {
  id: string;
  type: "program" | "camp";
  name: string;
  addedAt: number;
}

export type ThemePreference = "system" | "light" | "dark";

interface AppState {
  chatMessages: ChatMessage[];
  dismissedAnnouncements: string[];
  isLeoOpen: boolean;
  isChatLoading: boolean;
  favorites: FavoriteItem[];
  notificationSettings: {
    classReminders: boolean;
    announcements: boolean;
    eventUpdates: boolean;
    promotions: boolean;
  };
  pushToken: string | null;
  themePreference: ThemePreference;
  
  addChatMessage: (message: ChatMessage) => void;
  updateLastAssistantMessage: (content: string) => void;
  clearChatMessages: () => void;
  dismissAnnouncement: (id: string) => void;
  setLeoOpen: (open: boolean) => void;
  setChatLoading: (loading: boolean) => void;
  loadPersistedState: () => Promise<void>;
  addFavorite: (id: string, type: "program" | "camp", name: string) => void;
  removeFavorite: (id: string) => void;
  isFavorite: (id: string) => boolean;
  updateNotificationSettings: (settings: Partial<AppState["notificationSettings"]>) => void;
  setPushToken: (token: string | null) => void;
  setThemePreference: (preference: ThemePreference) => void;
}

const STORAGE_KEYS = {
  dismissedAnnouncements: "pioneer_dismissed_announcements",
  favorites: "pioneer_favorites",
  notificationSettings: "pioneer_notification_settings",
  pushToken: "pioneer_push_token",
  themePreference: "pioneer_theme_preference",
};

export const useAppStore = create<AppState>((set, get) => ({
  chatMessages: [],
  dismissedAnnouncements: [],
  isLeoOpen: false,
  isChatLoading: false,
  favorites: [],
  notificationSettings: {
    classReminders: true,
    announcements: true,
    eventUpdates: true,
    promotions: false,
  },
  pushToken: null,
  themePreference: "system",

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

  addFavorite: async (id, type, name) => {
    const currentFavorites = get().favorites;
    if (currentFavorites.some((f) => f.id === id)) {
      return;
    }
    const favorite: FavoriteItem = { id, type, name, addedAt: Date.now() };
    const newFavorites = [...currentFavorites, favorite];
    set({ favorites: newFavorites });
    try {
      await AsyncStorage.setItem(
        STORAGE_KEYS.favorites,
        JSON.stringify(newFavorites)
      );
    } catch (error) {
      console.error("Failed to persist favorites:", error);
    }
  },

  removeFavorite: async (id) => {
    const newFavorites = get().favorites.filter((f) => f.id !== id);
    set({ favorites: newFavorites });
    try {
      await AsyncStorage.setItem(
        STORAGE_KEYS.favorites,
        JSON.stringify(newFavorites)
      );
    } catch (error) {
      console.error("Failed to persist favorites:", error);
    }
  },

  isFavorite: (id) => {
    return get().favorites.some((f) => f.id === id);
  },

  updateNotificationSettings: async (settings) => {
    const newSettings = { ...get().notificationSettings, ...settings };
    set({ notificationSettings: newSettings });
    try {
      await AsyncStorage.setItem(
        STORAGE_KEYS.notificationSettings,
        JSON.stringify(newSettings)
      );
    } catch (error) {
      console.error("Failed to persist notification settings:", error);
    }
  },

  setPushToken: async (token) => {
    set({ pushToken: token });
    try {
      if (token) {
        await AsyncStorage.setItem(STORAGE_KEYS.pushToken, token);
      } else {
        await AsyncStorage.removeItem(STORAGE_KEYS.pushToken);
      }
    } catch (error) {
      console.error("Failed to persist push token:", error);
    }
  },

  setThemePreference: async (preference) => {
    set({ themePreference: preference });
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.themePreference, preference);
    } catch (error) {
      console.error("Failed to persist theme preference:", error);
    }
  },

  loadPersistedState: async () => {
    try {
      const [dismissed, favorites, notificationSettings, pushToken, themePreference] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.dismissedAnnouncements),
        AsyncStorage.getItem(STORAGE_KEYS.favorites),
        AsyncStorage.getItem(STORAGE_KEYS.notificationSettings),
        AsyncStorage.getItem(STORAGE_KEYS.pushToken),
        AsyncStorage.getItem(STORAGE_KEYS.themePreference),
      ]);
      
      set({
        dismissedAnnouncements: dismissed ? JSON.parse(dismissed) : [],
        favorites: favorites ? JSON.parse(favorites) : [],
        notificationSettings: notificationSettings
          ? JSON.parse(notificationSettings)
          : get().notificationSettings,
        pushToken: pushToken || null,
        themePreference: (themePreference as ThemePreference) || "system",
      });
    } catch (error) {
      console.error("Failed to load persisted state:", error);
    }
  },
}));
