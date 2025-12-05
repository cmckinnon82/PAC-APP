import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { ChatMessage, Announcement } from "@/types/api";

interface FavoriteClass {
  classId: string;
  className: string;
  programName: string;
  addedAt: number;
}

export type ThemePreference = "system" | "light" | "dark";
export type TimeFormat = "12h" | "24h";

interface AppState {
  chatMessages: ChatMessage[];
  dismissedAnnouncements: string[];
  isLeoOpen: boolean;
  isChatLoading: boolean;
  favoriteClasses: FavoriteClass[];
  notificationSettings: {
    classReminders: boolean;
    announcements: boolean;
    eventUpdates: boolean;
    emergencyAlerts: boolean;
    promotions: boolean;
  };
  pushToken: string | null;
  themePreference: ThemePreference;
  timeFormat: TimeFormat;
  
  addChatMessage: (message: ChatMessage) => void;
  updateLastAssistantMessage: (content: string) => void;
  clearChatMessages: () => void;
  dismissAnnouncement: (id: string) => void;
  setLeoOpen: (open: boolean) => void;
  setChatLoading: (loading: boolean) => void;
  loadPersistedState: () => Promise<void>;
  addFavoriteClass: (classId: string, className: string, programName: string) => void;
  removeFavoriteClass: (classId: string) => void;
  isClassFavorite: (classId: string) => boolean;
  updateNotificationSettings: (settings: Partial<AppState["notificationSettings"]>) => void;
  setPushToken: (token: string | null) => void;
  setThemePreference: (preference: ThemePreference) => void;
  setTimeFormat: (format: TimeFormat) => void;
}

const STORAGE_KEYS = {
  dismissedAnnouncements: "pioneer_dismissed_announcements",
  favorites: "pioneer_favorites",
  notificationSettings: "pioneer_notification_settings",
  pushToken: "pioneer_push_token",
  themePreference: "pioneer_theme_preference",
  timeFormat: "pioneer_time_format",
};

export const useAppStore = create<AppState>((set, get) => ({
  chatMessages: [],
  dismissedAnnouncements: [],
  isLeoOpen: false,
  isChatLoading: false,
  favoriteClasses: [],
  notificationSettings: {
    classReminders: true,
    announcements: true,
    eventUpdates: true,
    emergencyAlerts: true,
    promotions: false,
  },
  pushToken: null,
  themePreference: "system",
  timeFormat: "12h",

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

  addFavoriteClass: async (classId, className, programName) => {
    const currentFavorites = get().favoriteClasses;
    if (currentFavorites.some((f) => f.classId === classId)) {
      return;
    }
    const favorite: FavoriteClass = { classId, className, programName, addedAt: Date.now() };
    const newFavorites = [...currentFavorites, favorite];
    set({ favoriteClasses: newFavorites });
    try {
      await AsyncStorage.setItem(
        STORAGE_KEYS.favorites,
        JSON.stringify(newFavorites)
      );
    } catch (error) {
      console.error("Failed to persist favorites:", error);
    }
  },

  removeFavoriteClass: async (classId) => {
    const newFavorites = get().favoriteClasses.filter((f) => f.classId !== classId);
    set({ favoriteClasses: newFavorites });
    try {
      await AsyncStorage.setItem(
        STORAGE_KEYS.favorites,
        JSON.stringify(newFavorites)
      );
    } catch (error) {
      console.error("Failed to persist favorites:", error);
    }
  },

  isClassFavorite: (classId) => {
    return get().favoriteClasses.some((f) => f.classId === classId);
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

  setTimeFormat: async (format) => {
    set({ timeFormat: format });
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.timeFormat, format);
    } catch (error) {
      console.error("Failed to persist time format:", error);
    }
  },

  loadPersistedState: async () => {
    const safeJsonParse = <T>(str: string | null, fallback: T): T => {
      if (!str) return fallback;
      try {
        return JSON.parse(str) as T;
      } catch {
        return fallback;
      }
    };

    try {
      const [dismissed, favoriteClasses, notificationSettings, pushToken, themePreference, timeFormat] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.dismissedAnnouncements).catch(() => null),
        AsyncStorage.getItem(STORAGE_KEYS.favorites).catch(() => null),
        AsyncStorage.getItem(STORAGE_KEYS.notificationSettings).catch(() => null),
        AsyncStorage.getItem(STORAGE_KEYS.pushToken).catch(() => null),
        AsyncStorage.getItem(STORAGE_KEYS.themePreference).catch(() => null),
        AsyncStorage.getItem(STORAGE_KEYS.timeFormat).catch(() => null),
      ]);
      
      const defaultNotificationSettings = get().notificationSettings;
      const parsedNotificationSettings = safeJsonParse<Record<string, boolean>>(notificationSettings, {});
      
      set({
        dismissedAnnouncements: safeJsonParse<string[]>(dismissed, []),
        favoriteClasses: safeJsonParse<FavoriteClass[]>(favoriteClasses, []),
        notificationSettings: {
          ...defaultNotificationSettings,
          ...parsedNotificationSettings,
        },
        pushToken: pushToken || null,
        themePreference: (themePreference as ThemePreference) || "system",
        timeFormat: (timeFormat as TimeFormat) || "12h",
      });
    } catch (error) {
      console.error("Failed to load persisted state:", error);
    }
  },
}));
