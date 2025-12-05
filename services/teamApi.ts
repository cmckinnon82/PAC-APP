import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import type {
  AuthResponse,
  MeResponse,
  TeamMember,
  Athlete,
  AthleteDetail,
  AccessGroup,
  TeamAnnouncement,
  AnnouncementComment,
  AnnouncementAttachment,
  TeamEvent,
  CompetitionScore,
  ChatRoom,
  ChatMessage,
  TeamDocument,
  TeamNotificationPreferences,
} from '@/types/team';

const TEAM_API_BASE_URL = 'https://team.pioneerathleticcenter.com';
const TOKEN_KEY = 'team_auth_token';
const MEMBER_KEY = 'team_member';

const TEAM_API_KEY = process.env.EXPO_PUBLIC_TEAM_API_KEY || '';
const APP_VERSION = Constants.expoConfig?.version || '1.0.0';

export function isApiKeyConfigured(): boolean {
  return TEAM_API_KEY.length > 0;
}

export class ApiKeyMissingError extends Error {
  constructor() {
    super('Team App API key is not configured. Please contact support.');
    this.name = 'ApiKeyMissingError';
  }
}

export class RateLimitError extends Error {
  retryAfterSeconds: number;
  
  constructor(message: string, retryAfterSeconds: number = 60) {
    super(message);
    this.name = 'RateLimitError';
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

async function getSecureItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    return AsyncStorage.getItem(key);
  }
  return SecureStore.getItemAsync(key);
}

async function setSecureItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(key, value);
  } else {
    await SecureStore.setItemAsync(key, value);
  }
}

async function deleteSecureItem(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    await AsyncStorage.removeItem(key);
  } else {
    await SecureStore.deleteItemAsync(key);
  }
}

export async function getStoredToken(): Promise<string | null> {
  return getSecureItem(TOKEN_KEY);
}

export async function setStoredToken(token: string): Promise<void> {
  await setSecureItem(TOKEN_KEY, token);
}

export async function clearStoredToken(): Promise<void> {
  await deleteSecureItem(TOKEN_KEY);
  await deleteSecureItem(MEMBER_KEY);
}

export async function getStoredMember(): Promise<TeamMember | null> {
  const memberJson = await getSecureItem(MEMBER_KEY);
  if (memberJson) {
    try {
      return JSON.parse(memberJson);
    } catch {
      return null;
    }
  }
  return null;
}

export async function setStoredMember(member: TeamMember): Promise<void> {
  await setSecureItem(MEMBER_KEY, JSON.stringify(member));
}

class TeamApiError extends Error {
  code: string;
  status: number;
  details?: Record<string, unknown>;

  constructor(message: string, code: string, status: number, details?: Record<string, unknown>) {
    super(message);
    this.name = 'TeamApiError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

async function teamFetch<T>(
  endpoint: string,
  options: RequestInit = {},
  requiresAuth = true
): Promise<T> {
  if (!isApiKeyConfigured()) {
    throw new ApiKeyMissingError();
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-API-Key': TEAM_API_KEY,
    'X-App-Version': APP_VERSION,
    'X-Platform': Platform.OS,
    ...(options.headers as Record<string, string>),
  };

  if (requiresAuth) {
    const token = await getStoredToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  const response = await fetch(`${TEAM_API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    if (response.status === 401) {
      await clearStoredToken();
      throw new TeamApiError('Session expired. Please log in again.', 'UNAUTHORIZED', 401);
    }

    if (response.status === 429) {
      const retryAfter = response.headers.get('Retry-After');
      const retrySeconds = retryAfter ? parseInt(retryAfter, 10) : 60;
      throw new RateLimitError(
        'Too many requests. Please wait a moment and try again.',
        retrySeconds
      );
    }

    let errorData: { error?: string; code?: string; details?: Record<string, unknown> } = {};
    try {
      errorData = await response.json();
    } catch {
      errorData = { error: 'An error occurred' };
    }

    throw new TeamApiError(
      errorData.error || 'An error occurred',
      errorData.code || 'UNKNOWN_ERROR',
      response.status,
      errorData.details
    );
  }

  if (response.status === 204) {
    return {} as T;
  }

  return response.json();
}

export const teamAuthApi = {
  async register(data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone?: string;
    role?: string;
  }): Promise<AuthResponse> {
    const result = await teamFetch<AuthResponse>(
      '/api/team-app/auth/register',
      {
        method: 'POST',
        body: JSON.stringify({ ...data, role: data.role || 'parent' }),
      },
      false
    );
    await setStoredToken(result.token);
    await setStoredMember(result.member);
    return result;
  },

  async login(email: string, password: string): Promise<AuthResponse> {
    const result = await teamFetch<AuthResponse>(
      '/api/team-app/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      },
      false
    );
    await setStoredToken(result.token);
    await setStoredMember(result.member);
    return result;
  },

  async getMe(): Promise<MeResponse> {
    return teamFetch<MeResponse>('/api/team-app/me');
  },

  async updateProfile(data: Partial<TeamMember>): Promise<TeamMember> {
    const result = await teamFetch<{ member: TeamMember }>('/api/team-app/me', {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
    await setStoredMember(result.member);
    return result.member;
  },

  async logout(): Promise<void> {
    await clearStoredToken();
  },
};

export const teamAthletesApi = {
  async getMyAthletes(): Promise<Athlete[]> {
    return teamFetch<Athlete[]>('/api/team-app/my-athletes');
  },

  async getAthlete(id: number): Promise<AthleteDetail> {
    return teamFetch<AthleteDetail>(`/api/team-app/my-athletes/${id}`);
  },

  async updateAthlete(id: number, data: Partial<AthleteDetail>): Promise<AthleteDetail> {
    return teamFetch<AthleteDetail>(`/api/team-app/my-athletes/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  async uploadAthletePhoto(id: number, photo: FormData): Promise<{ photoUrl: string }> {
    if (!isApiKeyConfigured()) {
      throw new ApiKeyMissingError();
    }
    const token = await getStoredToken();
    const response = await fetch(`${TEAM_API_BASE_URL}/api/team-app/my-athletes/${id}/upload-photo`, {
      method: 'POST',
      headers: {
        'X-API-Key': TEAM_API_KEY,
        'X-App-Version': APP_VERSION,
        'X-Platform': Platform.OS,
        'Authorization': `Bearer ${token}`,
      },
      body: photo,
    });
    if (!response.ok) {
      if (response.status === 429) {
        throw new RateLimitError('Too many requests. Please wait and try again.', 60);
      }
      throw new TeamApiError('Failed to upload photo', 'UPLOAD_ERROR', response.status);
    }
    return response.json();
  },
};

export const teamGroupsApi = {
  async listGroups(): Promise<AccessGroup[]> {
    return teamFetch<AccessGroup[]>('/api/team-app/groups', {}, false);
  },

  async getGroup(slug: string): Promise<AccessGroup> {
    return teamFetch<AccessGroup>(`/api/team-app/groups/${slug}`, {}, false);
  },

  async requestJoin(groupId: number, message?: string): Promise<void> {
    await teamFetch<void>(`/api/team-app/groups/${groupId}/join`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    });
  },
};

export const teamAnnouncementsApi = {
  async list(params?: { search?: string; groupId?: number }): Promise<TeamAnnouncement[]> {
    const queryParams = new URLSearchParams();
    if (params?.search) queryParams.set('search', params.search);
    if (params?.groupId) queryParams.set('groupId', String(params.groupId));
    const query = queryParams.toString();
    return teamFetch<TeamAnnouncement[]>(`/api/team-app/announcements${query ? `?${query}` : ''}`);
  },

  async get(id: number): Promise<TeamAnnouncement> {
    return teamFetch<TeamAnnouncement>(`/api/team-app/announcements/${id}`);
  },

  async getComments(id: number): Promise<AnnouncementComment[]> {
    return teamFetch<AnnouncementComment[]>(`/api/team-app/announcements/${id}/comments`);
  },

  async addComment(id: number, content: string): Promise<AnnouncementComment> {
    return teamFetch<AnnouncementComment>(`/api/team-app/announcements/${id}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    });
  },

  async getAttachments(id: number): Promise<AnnouncementAttachment[]> {
    return teamFetch<AnnouncementAttachment[]>(`/api/team-app/announcements/${id}/attachments`);
  },
};

export const teamEventsApi = {
  async list(params?: { upcoming?: boolean; past?: boolean }): Promise<TeamEvent[]> {
    const queryParams = new URLSearchParams();
    if (params?.upcoming) queryParams.set('upcoming', 'true');
    if (params?.past) queryParams.set('past', 'true');
    const query = queryParams.toString();
    return teamFetch<TeamEvent[]>(`/api/team-app/events${query ? `?${query}` : ''}`);
  },

  async get(id: number): Promise<TeamEvent> {
    return teamFetch<TeamEvent>(`/api/team-app/events/${id}`);
  },

  async rsvp(eventId: number, athleteId: number, status: 'yes' | 'no' | 'maybe', notes?: string): Promise<void> {
    await teamFetch<void>(`/api/team-app/events/${eventId}/rsvp`, {
      method: 'POST',
      body: JSON.stringify({ athleteId, status, notes }),
    });
  },
};

export const teamCompetitionsApi = {
  async list(): Promise<TeamEvent[]> {
    return teamFetch<TeamEvent[]>('/api/team-app/competitions');
  },

  async get(id: number): Promise<TeamEvent> {
    return teamFetch<TeamEvent>(`/api/team-app/competitions/${id}`);
  },

  async rsvp(competitionId: number, athleteId: number, status: 'yes' | 'no' | 'maybe', notes?: string): Promise<void> {
    await teamFetch<void>(`/api/team-app/competitions/${competitionId}/rsvp`, {
      method: 'POST',
      body: JSON.stringify({ athleteId, status, notes }),
    });
  },

  async getScores(eventId: number): Promise<{ scores: CompetitionScore[]; event: TeamEvent }> {
    return teamFetch<{ scores: CompetitionScore[]; event: TeamEvent }>(`/api/team-app/events/${eventId}/scores`);
  },

  async submitScore(eventId: number, data: {
    athleteId: number;
    vault?: number;
    bars?: number;
    beam?: number;
    floor?: number;
    placement?: number;
    notes?: string;
  }): Promise<CompetitionScore> {
    return teamFetch<CompetitionScore>(`/api/team-app/events/${eventId}/scores`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
};

export const teamChatApi = {
  async listRooms(): Promise<ChatRoom[]> {
    return teamFetch<ChatRoom[]>('/api/team-app/chat/rooms');
  },

  async getRoom(id: number): Promise<ChatRoom> {
    return teamFetch<ChatRoom>(`/api/team-app/chat/rooms/${id}`);
  },

  async getMessages(roomId: number, params?: { limit?: number; before?: number }): Promise<{ messages: ChatMessage[]; hasMore: boolean }> {
    const queryParams = new URLSearchParams();
    if (params?.limit) queryParams.set('limit', String(params.limit));
    if (params?.before) queryParams.set('before', String(params.before));
    const query = queryParams.toString();
    return teamFetch<{ messages: ChatMessage[]; hasMore: boolean }>(`/api/team-app/chat/rooms/${roomId}/messages${query ? `?${query}` : ''}`);
  },

  async sendMessage(roomId: number, content: string, messageType: 'text' | 'image' = 'text'): Promise<ChatMessage> {
    return teamFetch<ChatMessage>(`/api/team-app/chat/rooms/${roomId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content, messageType }),
    });
  },

  async editMessage(messageId: number, content: string): Promise<ChatMessage> {
    return teamFetch<ChatMessage>(`/api/team-app/chat/messages/${messageId}`, {
      method: 'PATCH',
      body: JSON.stringify({ content }),
    });
  },

  async deleteMessage(messageId: number): Promise<void> {
    await teamFetch<void>(`/api/team-app/chat/messages/${messageId}`, {
      method: 'DELETE',
    });
  },

  async addReaction(messageId: number, emoji: string): Promise<void> {
    await teamFetch<void>(`/api/team-app/chat/messages/${messageId}/reactions`, {
      method: 'POST',
      body: JSON.stringify({ emoji }),
    });
  },

  async removeReaction(messageId: number, emoji: string): Promise<void> {
    await teamFetch<void>(`/api/team-app/chat/messages/${messageId}/reactions/${encodeURIComponent(emoji)}`, {
      method: 'DELETE',
    });
  },

  async markAsRead(roomId: number): Promise<void> {
    await teamFetch<void>(`/api/team-app/chat/rooms/${roomId}/read`, {
      method: 'POST',
    });
  },

  async startDm(memberId: number): Promise<{ roomId: number; isNew: boolean }> {
    return teamFetch<{ roomId: number; isNew: boolean }>('/api/team-app/chat/direct', {
      method: 'POST',
      body: JSON.stringify({ memberId }),
    });
  },

  async muteRoom(roomId: number, isMuted: boolean): Promise<void> {
    await teamFetch<void>(`/api/team-app/chat/rooms/${roomId}/mute`, {
      method: 'PATCH',
      body: JSON.stringify({ isMuted }),
    });
  },
};

export const teamDocumentsApi = {
  async list(): Promise<TeamDocument[]> {
    return teamFetch<TeamDocument[]>('/api/team-app/documents');
  },

  async get(id: number): Promise<TeamDocument> {
    return teamFetch<TeamDocument>(`/api/team-app/documents/${id}`);
  },
};

export const teamNotificationsApi = {
  async registerPushToken(token: string, platform: string, deviceId: string): Promise<void> {
    await teamFetch<void>('/api/team-app/push-tokens', {
      method: 'POST',
      body: JSON.stringify({ token, platform, deviceId }),
    });
  },

  async removePushToken(token: string): Promise<void> {
    await teamFetch<void>(`/api/team-app/push-tokens/${encodeURIComponent(token)}`, {
      method: 'DELETE',
    });
  },

  async updatePreferences(preferences: Partial<TeamNotificationPreferences>): Promise<void> {
    await teamFetch<void>('/api/team-app/notifications/preferences', {
      method: 'PATCH',
      body: JSON.stringify(preferences),
    });
  },
};
