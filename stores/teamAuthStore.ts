import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { TeamMember, AccessGroup, TeamNotificationPreferences } from '@/types/team';
import {
  teamAuthApi,
  getStoredToken,
  getStoredMember,
  clearStoredToken,
} from '@/services/teamApi';

interface TeamAuthState {
  isAuthenticated: boolean;
  isLoading: boolean;
  member: TeamMember | null;
  groups: AccessGroup[];
  notificationPreferences: TeamNotificationPreferences | null;
  error: string | null;

  initialize: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone?: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  clearError: () => void;
}

export const useTeamAuthStore = create<TeamAuthState>()(
  persist(
    (set, get) => ({
      isAuthenticated: false,
      isLoading: true,
      member: null,
      groups: [],
      notificationPreferences: null,
      error: null,

      initialize: async () => {
        const INIT_TIMEOUT = 10000;
        
        const timeoutPromise = new Promise<never>((_, reject) => {
          setTimeout(() => reject(new Error('Initialize timeout')), INIT_TIMEOUT);
        });

        try {
          set({ isLoading: true, error: null });
          
          const [token, member] = await Promise.race([
            Promise.all([getStoredToken(), getStoredMember()]),
            timeoutPromise,
          ]) as [string | null, any];

          if (token && member) {
            try {
              const meResponse = await Promise.race([
                teamAuthApi.getMe(),
                timeoutPromise,
              ]);
              set({
                isAuthenticated: true,
                member: meResponse.member,
                groups: meResponse.groups,
                notificationPreferences: meResponse.notificationPreferences,
                isLoading: false,
              });
            } catch (error) {
              await clearStoredToken().catch(() => {});
              set({
                isAuthenticated: false,
                member: null,
                groups: [],
                notificationPreferences: null,
                isLoading: false,
              });
            }
          } else {
            set({ isLoading: false });
          }
        } catch (error) {
          console.warn('Team auth initialize error:', error);
          set({ isLoading: false, error: null });
        }
      },

      login: async (email: string, password: string) => {
        try {
          set({ isLoading: true, error: null });
          const response = await teamAuthApi.login(email, password);
          const meResponse = await teamAuthApi.getMe();
          set({
            isAuthenticated: true,
            member: response.member,
            groups: meResponse.groups,
            notificationPreferences: meResponse.notificationPreferences,
            isLoading: false,
          });
        } catch (error: any) {
          set({
            isLoading: false,
            error: error.message || 'Login failed. Please check your credentials.',
          });
          throw error;
        }
      },

      register: async (data) => {
        try {
          set({ isLoading: true, error: null });
          const response = await teamAuthApi.register(data);
          set({
            isAuthenticated: true,
            member: response.member,
            groups: [],
            notificationPreferences: {
              pushEnabled: true,
              emailEnabled: true,
              announcements: true,
              events: true,
              competitions: true,
              chat: true,
            },
            isLoading: false,
          });
        } catch (error: any) {
          set({
            isLoading: false,
            error: error.message || 'Registration failed. Please try again.',
          });
          throw error;
        }
      },

      logout: async () => {
        try {
          await teamAuthApi.logout();
          set({
            isAuthenticated: false,
            member: null,
            groups: [],
            notificationPreferences: null,
            error: null,
          });
        } catch (error) {
          set({
            isAuthenticated: false,
            member: null,
            groups: [],
            notificationPreferences: null,
          });
        }
      },

      refreshUser: async () => {
        try {
          const meResponse = await teamAuthApi.getMe();
          set({
            member: meResponse.member,
            groups: meResponse.groups,
            notificationPreferences: meResponse.notificationPreferences,
          });
        } catch (error: any) {
          if (error.status === 401) {
            await get().logout();
          }
        }
      },

      clearError: () => {
        set({ error: null });
      },
    }),
    {
      name: 'team-auth-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        isAuthenticated: state.isAuthenticated,
        member: state.member,
        groups: state.groups,
      }),
    }
  )
);
