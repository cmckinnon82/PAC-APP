import { create } from "zustand";
import { teamApiClient, TeamApiAuthError } from "@/services/teamApi";
import { clearTeamQueryCache } from "@/services/teamQueryPersister";
import type {
  TeamMember,
  TeamAccessGroup,
  NotificationPreferences,
  TeamAthlete,
  RegisterRequest,
  LoginRequest,
} from "@/types/teamApi";

interface TeamAuthState {
  isInitialized: boolean;
  isAuthenticated: boolean;
  isLoading: boolean;
  member: TeamMember | null;
  groups: TeamAccessGroup[];
  athletes: TeamAthlete[];
  notificationPreferences: NotificationPreferences;
  error: string | null;

  initialize: () => Promise<void>;
  register: (data: RegisterRequest) => Promise<void>;
  login: (data: LoginRequest) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  refreshAthletes: () => Promise<void>;
  updateNotificationPreferences: (prefs: Partial<NotificationPreferences>) => Promise<void>;
  clearError: () => void;
}

const defaultNotificationPreferences: NotificationPreferences = {
  pushEnabled: true,
  emailEnabled: true,
  announcements: true,
  events: true,
  competitions: true,
  chat: true,
};

export const useTeamAuthStore = create<TeamAuthState>((set, get) => ({
  isInitialized: false,
  isAuthenticated: false,
  isLoading: false,
  member: null,
  groups: [],
  athletes: [],
  notificationPreferences: defaultNotificationPreferences,
  error: null,

  initialize: async () => {
    if (get().isInitialized) return;

    set({ isLoading: true, error: null });

    try {
      const token = await teamApiClient.loadToken();

      if (token) {
        try {
          const meResponse = await teamApiClient.getMe();
          const athletesResponse = await teamApiClient.getMyAthletes();

          set({
            isAuthenticated: true,
            member: meResponse.member,
            groups: meResponse.groups,
            notificationPreferences: meResponse.notificationPreferences || defaultNotificationPreferences,
            athletes: athletesResponse,
            isInitialized: true,
            isLoading: false,
          });
        } catch (error) {
          if (error instanceof TeamApiAuthError) {
            await teamApiClient.logout();
          }
          set({
            isAuthenticated: false,
            member: null,
            groups: [],
            athletes: [],
            notificationPreferences: defaultNotificationPreferences,
            isInitialized: true,
            isLoading: false,
          });
        }
      } else {
        set({
          isAuthenticated: false,
          isInitialized: true,
          isLoading: false,
        });
      }
    } catch (error) {
      set({
        isInitialized: true,
        isLoading: false,
        error: "Failed to initialize authentication",
      });
    }
  },

  register: async (data) => {
    set({ isLoading: true, error: null });

    try {
      const response = await teamApiClient.register(data);
      const meResponse = await teamApiClient.getMe();

      set({
        isAuthenticated: true,
        member: response.member,
        groups: meResponse.groups,
        notificationPreferences: meResponse.notificationPreferences || defaultNotificationPreferences,
        athletes: [],
        isLoading: false,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Registration failed";
      set({ isLoading: false, error: message });
      throw error;
    }
  },

  login: async (data) => {
    set({ isLoading: true, error: null });

    try {
      const response = await teamApiClient.login(data);
      const meResponse = await teamApiClient.getMe();
      const athletesResponse = await teamApiClient.getMyAthletes();

      set({
        isAuthenticated: true,
        member: response.member,
        groups: meResponse.groups,
        notificationPreferences: meResponse.notificationPreferences || defaultNotificationPreferences,
        athletes: athletesResponse,
        isLoading: false,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Login failed";
      set({ isLoading: false, error: message });
      throw error;
    }
  },

  logout: async () => {
    set({ isLoading: true });

    try {
      await teamApiClient.logout();
      await clearTeamQueryCache();
    } finally {
      set({
        isAuthenticated: false,
        member: null,
        groups: [],
        athletes: [],
        notificationPreferences: defaultNotificationPreferences,
        isLoading: false,
        error: null,
      });
    }
  },

  refreshProfile: async () => {
    if (!get().isAuthenticated) return;

    try {
      const meResponse = await teamApiClient.getMe();
      set({
        member: meResponse.member,
        groups: meResponse.groups,
        notificationPreferences: meResponse.notificationPreferences || get().notificationPreferences,
      });
    } catch (error) {
      if (error instanceof TeamApiAuthError) {
        await get().logout();
      }
    }
  },

  refreshAthletes: async () => {
    if (!get().isAuthenticated) return;

    try {
      const athletes = await teamApiClient.getMyAthletes();
      set({ athletes });
    } catch (error) {
      if (error instanceof TeamApiAuthError) {
        await get().logout();
      }
    }
  },

  updateNotificationPreferences: async (prefs) => {
    if (!get().isAuthenticated) return;

    const currentPrefs = get().notificationPreferences;
    const newPrefs = { ...currentPrefs, ...prefs };

    set({ notificationPreferences: newPrefs });

    try {
      await teamApiClient.updateNotificationPreferences(prefs);
    } catch (error) {
      set({ notificationPreferences: currentPrefs });
      throw error;
    }
  },

  clearError: () => {
    set({ error: null });
  },
}));
