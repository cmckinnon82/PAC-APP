import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type {
  AuthResponse,
  MeResponse,
  RegisterRequest,
  LoginRequest,
  UpdateProfileRequest,
  TeamAthlete,
  TeamAccessGroup,
  TeamAnnouncement,
  TeamAnnouncementComment,
  TeamAnnouncementAttachment,
  TeamEvent,
  CompetitionScore,
  TeamChatRoom,
  TeamChatMessage,
  TeamDocument,
  RsvpRequest,
  MemberRsvpRequest,
  SubmitScoreRequest,
  SendMessageRequest,
  TeamApiError as TeamApiErrorType,
  NotificationPreferences,
  AthleteRsvp,
  EventPhoto,
  EventPhotosResponse,
  UploadPhotoResponse,
  DeletePhotoResponse,
} from "@/types/teamApi";

const TEAM_API_BASE_URL = "https://pioneerathleticcenter.com/api/team-app";
const TOKEN_STORAGE_KEY = "team_auth_token";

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

class TeamApiClient {
  private baseUrl: string;
  private apiKey: string;
  private token: string | null = null;
  private tokenLoaded = false;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
    this.apiKey = process.env.EXPO_PUBLIC_TEAM_API_KEY || "";
  }

  async loadToken(): Promise<string | null> {
    if (this.tokenLoaded) {
      return this.token;
    }
    try {
      if (Platform.OS === "web") {
        this.token = await AsyncStorage.getItem(TOKEN_STORAGE_KEY);
      } else {
        this.token = await SecureStore.getItemAsync(TOKEN_STORAGE_KEY);
      }
      this.tokenLoaded = true;
      return this.token;
    } catch (error) {
      console.warn("Failed to load token from storage:", error);
      this.tokenLoaded = true;
      return null;
    }
  }

  async setToken(token: string | null): Promise<void> {
    this.token = token;
    this.tokenLoaded = true;
    try {
      if (Platform.OS === "web") {
        if (token) {
          await AsyncStorage.setItem(TOKEN_STORAGE_KEY, token);
        } else {
          await AsyncStorage.removeItem(TOKEN_STORAGE_KEY);
        }
      } else {
        if (token) {
          await SecureStore.setItemAsync(TOKEN_STORAGE_KEY, token);
        } else {
          await SecureStore.deleteItemAsync(TOKEN_STORAGE_KEY);
        }
      }
    } catch (error) {
      console.warn("Failed to store token:", error);
    }
  }

  getToken(): string | null {
    return this.token;
  }

  isAuthenticated(): boolean {
    return !!this.token;
  }

  private async fetch<T>(
    endpoint: string,
    options?: RequestInit & { requiresAuth?: boolean }
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const { requiresAuth = true, ...fetchOptions } = options || {};

    const headers: Record<string, string> = {
      "X-API-Key": this.apiKey,
    };

    if (fetchOptions.body) {
      headers["Content-Type"] = "application/json";
    }

    if (requiresAuth && this.token) {
      headers["Authorization"] = `Bearer ${this.token}`;
    }

    console.log(`[TeamAPI] ${fetchOptions?.method || "GET"} ${url}`);
    console.log(`[TeamAPI] API Key present: ${!!this.apiKey}`);
    console.log(`[TeamAPI] Token present: ${!!this.token}`);
    console.log(`[TeamAPI] Headers:`, JSON.stringify(headers));

    try {
      const response = await fetch(url, {
        ...fetchOptions,
        headers: {
          ...headers,
          ...fetchOptions?.headers,
        },
      });

      console.log(`[TeamAPI] Response status: ${response.status}`);

      if (response.status === 401) {
        await this.setToken(null);
        throw new TeamApiAuthError("Session expired. Please log in again.");
      }

      if (response.status === 429) {
        throw new TeamApiRateLimitError("Too many requests. Please try again later.");
      }

      if (!response.ok) {
        let errorData: TeamApiErrorType | null = null;
        try {
          errorData = await response.json();
        } catch {}
        const errorMessage = errorData?.error || `Request failed: ${response.status}`;
        console.log(`[TeamAPI] Error: ${errorMessage}`);
        throw new TeamApiRequestError(
          errorMessage,
          response.status,
          errorData?.code
        );
      }

      const contentType = response.headers.get("content-type");
      if (contentType?.includes("application/json")) {
        const data = await response.json();
        return transformKeys(data) as T;
      }
      return {} as T;
    } catch (error) {
      console.log(`[TeamAPI] Fetch error:`, error);
      if (error instanceof TeamApiError) {
        throw error;
      }
      if (error instanceof TypeError) {
        console.log(`[TeamAPI] TypeError message: ${error.message}`);
        throw new TeamApiNetworkError(`Unable to connect to server. ${error.message}`);
      }
      throw error;
    }
  }

  async register(data: RegisterRequest): Promise<AuthResponse> {
    const response = await this.fetch<AuthResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ ...data, role: data.role || "parent" }),
      requiresAuth: false,
    });
    await this.setToken(response.token);
    return response;
  }

  async login(data: LoginRequest): Promise<AuthResponse> {
    const response = await this.fetch<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify(data),
      requiresAuth: false,
    });
    await this.setToken(response.token);
    return response;
  }

  async logout(): Promise<void> {
    await this.setToken(null);
  }

  async getMe(): Promise<MeResponse> {
    return this.fetch<MeResponse>("/me");
  }

  async updateProfile(data: UpdateProfileRequest): Promise<{ member: import("@/types/teamApi").TeamMember }> {
    return this.fetch<{ member: import("@/types/teamApi").TeamMember }>("/me", {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }

  async updateNotificationPreferences(
    preferences: Partial<NotificationPreferences>
  ): Promise<{ notificationPreferences: NotificationPreferences }> {
    return this.fetch<{ notificationPreferences: NotificationPreferences }>("/me/notifications", {
      method: "PATCH",
      body: JSON.stringify(preferences),
    });
  }

  async getMyAthletes(): Promise<TeamAthlete[]> {
    return this.fetch<TeamAthlete[]>("/my-athletes");
  }

  async getAthlete(id: number): Promise<TeamAthlete> {
    return this.fetch<TeamAthlete>(`/my-athletes/${id}`);
  }

  async updateAthlete(
    id: number,
    data: Partial<Pick<TeamAthlete, "firstName" | "lastName" | "birthDate">>
  ): Promise<TeamAthlete> {
    return this.fetch<TeamAthlete>(`/my-athletes/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }

  async uploadAthletePhoto(athleteId: number, photoUri: string): Promise<{ photoUrl: string }> {
    const formData = new FormData();
    const filename = photoUri.split("/").pop() || "photo.jpg";
    const match = /\.(\w+)$/.exec(filename);
    const type = match ? `image/${match[1]}` : "image/jpeg";

    formData.append("photo", {
      uri: photoUri,
      name: filename,
      type,
    } as unknown as Blob);

    const url = `${this.baseUrl}/my-athletes/${athleteId}/upload-photo`;
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "X-API-Key": this.apiKey,
        Authorization: `Bearer ${this.token}`,
      },
      body: formData,
    });

    if (!response.ok) {
      throw new TeamApiRequestError("Failed to upload photo", response.status);
    }

    return response.json();
  }

  async getAllAthletes(): Promise<TeamAthlete[]> {
    return this.fetch<TeamAthlete[]>("/athletes");
  }

  async getGroups(): Promise<TeamAccessGroup[]> {
    return this.fetch<TeamAccessGroup[]>("/groups", { requiresAuth: false });
  }

  async getGroupBySlug(slug: string): Promise<TeamAccessGroup> {
    return this.fetch<TeamAccessGroup>(`/groups/${slug}`, { requiresAuth: false });
  }

  async requestJoinGroup(groupId: number, message?: string): Promise<{ success: boolean }> {
    return this.fetch<{ success: boolean }>(`/groups/${groupId}/join`, {
      method: "POST",
      body: JSON.stringify({ message }),
    });
  }

  async getAnnouncements(params?: {
    search?: string;
    groupId?: number;
  }): Promise<TeamAnnouncement[]> {
    const queryParams = new URLSearchParams();
    if (params?.search) queryParams.append("search", params.search);
    if (params?.groupId) queryParams.append("groupId", String(params.groupId));
    const query = queryParams.toString();
    return this.fetch<TeamAnnouncement[]>(`/announcements${query ? `?${query}` : ""}`);
  }

  async getAnnouncement(id: number): Promise<TeamAnnouncement> {
    return this.fetch<TeamAnnouncement>(`/announcements/${id}`);
  }

  async getAnnouncementComments(id: number): Promise<TeamAnnouncementComment[]> {
    return this.fetch<TeamAnnouncementComment[]>(`/announcements/${id}/comments`);
  }

  async addAnnouncementComment(id: number, content: string): Promise<TeamAnnouncementComment> {
    return this.fetch<TeamAnnouncementComment>(`/announcements/${id}/comments`, {
      method: "POST",
      body: JSON.stringify({ content }),
    });
  }

  async getAnnouncementAttachments(id: number): Promise<TeamAnnouncementAttachment[]> {
    return this.fetch<TeamAnnouncementAttachment[]>(`/announcements/${id}/attachments`);
  }

  async getDocuments(): Promise<TeamDocument[]> {
    return this.fetch<TeamDocument[]>("/documents");
  }

  async getDocument(id: number): Promise<TeamDocument> {
    return this.fetch<TeamDocument>(`/documents/${id}`);
  }

  async getEvents(params?: { upcoming?: boolean; past?: boolean }): Promise<TeamEvent[]> {
    const queryParams = new URLSearchParams();
    if (params?.upcoming) queryParams.append("upcoming", "true");
    if (params?.past) queryParams.append("past", "true");
    const query = queryParams.toString();
    return this.fetch<TeamEvent[]>(`/events${query ? `?${query}` : ""}`);
  }

  async getEvent(id: number): Promise<TeamEvent> {
    return this.fetch<TeamEvent>(`/events/${id}`);
  }

  async getAthleteRsvps(eventId: number): Promise<AthleteRsvp[]> {
    return this.fetch<AthleteRsvp[]>(`/events/${eventId}/athlete-rsvps`);
  }

  async submitAthleteRsvp(
    eventId: number,
    data: { athleteId: number; status: "yes" | "no"; notes?: string }
  ): Promise<AthleteRsvp> {
    return this.fetch<AthleteRsvp>(`/events/${eventId}/athlete-rsvp`, {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async rsvpToEvent(eventId: number, data: RsvpRequest): Promise<{ success: boolean }> {
    return this.fetch<{ success: boolean }>(`/events/${eventId}/rsvp`, {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async memberRsvpToEvent(eventId: number, data: MemberRsvpRequest): Promise<{ success: boolean }> {
    return this.fetch<{ success: boolean }>(`/events/${eventId}/member-rsvp`, {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async getCompetitions(): Promise<TeamEvent[]> {
    return this.fetch<TeamEvent[]>("/competitions");
  }

  async getCompetition(id: number): Promise<TeamEvent> {
    return this.fetch<TeamEvent>(`/competitions/${id}`);
  }

  async rsvpToCompetition(competitionId: number, data: RsvpRequest): Promise<{ success: boolean }> {
    return this.fetch<{ success: boolean }>(`/competitions/${competitionId}/rsvp`, {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async getEventScores(eventId: number): Promise<{
    scores: CompetitionScore[];
    event: { id: number; title: string; startDate: string };
  }> {
    return this.fetch<{
      scores: CompetitionScore[];
      event: { id: number; title: string; startDate: string };
    }>(`/events/${eventId}/scores`);
  }

  async submitScore(eventId: number, data: SubmitScoreRequest): Promise<CompetitionScore> {
    return this.fetch<CompetitionScore>(`/events/${eventId}/scores`, {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async getChatRooms(): Promise<TeamChatRoom[]> {
    return this.fetch<TeamChatRoom[]>("/chat/rooms");
  }

  async getChatRoom(id: number): Promise<TeamChatRoom> {
    return this.fetch<TeamChatRoom>(`/chat/rooms/${id}`);
  }

  async getChatMessages(
    roomId: number,
    params?: { limit?: number; before?: number }
  ): Promise<{ messages: TeamChatMessage[]; hasMore: boolean }> {
    const queryParams = new URLSearchParams();
    if (params?.limit) queryParams.append("limit", String(params.limit));
    if (params?.before) queryParams.append("before", String(params.before));
    const query = queryParams.toString();
    const result = await this.fetch<TeamChatMessage[] | { messages: TeamChatMessage[]; hasMore: boolean }>(
      `/chat/rooms/${roomId}/messages${query ? `?${query}` : ""}`
    );
    
    if (Array.isArray(result)) {
      const limit = params?.limit || 50;
      return {
        messages: result,
        hasMore: result.length >= limit,
      };
    }
    
    return result;
  }

  async sendChatMessage(roomId: number, data: SendMessageRequest): Promise<TeamChatMessage> {
    return this.fetch<TeamChatMessage>(`/chat/rooms/${roomId}/messages`, {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async editChatMessage(messageId: number, content: string): Promise<TeamChatMessage> {
    return this.fetch<TeamChatMessage>(`/chat/messages/${messageId}`, {
      method: "PATCH",
      body: JSON.stringify({ content }),
    });
  }

  async deleteChatMessage(messageId: number): Promise<{ success: boolean }> {
    return this.fetch<{ success: boolean }>(`/chat/messages/${messageId}`, {
      method: "DELETE",
    });
  }

  async addMessageReaction(messageId: number, emoji: string): Promise<{ success: boolean }> {
    return this.fetch<{ success: boolean }>(`/chat/messages/${messageId}/reactions`, {
      method: "POST",
      body: JSON.stringify({ emoji }),
    });
  }

  async removeMessageReaction(messageId: number, emoji: string): Promise<{ success: boolean }> {
    return this.fetch<{ success: boolean }>(`/chat/messages/${messageId}/reactions/${encodeURIComponent(emoji)}`, {
      method: "DELETE",
    });
  }

  async markRoomAsRead(roomId: number): Promise<{ success: boolean }> {
    return this.fetch<{ success: boolean }>(`/chat/rooms/${roomId}/read`, {
      method: "POST",
    });
  }

  async startDirectMessage(memberId: number): Promise<{ roomId: number; isNew: boolean }> {
    return this.fetch<{ roomId: number; isNew: boolean }>("/chat/direct", {
      method: "POST",
      body: JSON.stringify({ memberId }),
    });
  }

  async muteRoom(roomId: number, isMuted: boolean): Promise<{ success: boolean }> {
    return this.fetch<{ success: boolean }>(`/chat/rooms/${roomId}/mute`, {
      method: "PATCH",
      body: JSON.stringify({ isMuted }),
    });
  }

  async getEventPhotos(eventId: number, options?: { limit?: number; cursor?: number }): Promise<EventPhotosResponse> {
    const params = new URLSearchParams();
    if (options?.limit) params.append("limit", options.limit.toString());
    if (options?.cursor) params.append("cursor", options.cursor.toString());
    const queryString = params.toString();
    const endpoint = `/events/${eventId}/photos${queryString ? `?${queryString}` : ""}`;
    
    const result = await this.fetch<EventPhotosResponse>(endpoint);
    console.log("[TeamAPI] getEventPhotos raw result:", JSON.stringify(result));
    return result;
  }

  async uploadEventPhoto(
    eventId: number,
    photoUri: string,
    caption?: string
  ): Promise<UploadPhotoResponse> {
    console.log("[PhotoUpload] Starting upload for event:", eventId);
    console.log("[PhotoUpload] Photo URI:", photoUri);
    console.log("[PhotoUpload] Caption:", caption);

    const formData = new FormData();
    const filename = photoUri.split("/").pop() || "photo.jpg";
    const match = /\.(\w+)$/.exec(filename);
    const type = match ? `image/${match[1]}` : "image/jpeg";

    console.log("[PhotoUpload] Filename:", filename, "Type:", type);

    formData.append("photo", {
      uri: photoUri,
      name: filename,
      type,
    } as unknown as Blob);

    if (caption) {
      formData.append("caption", caption);
    }

    const uploadSource = Platform.OS === "ios" ? "mobile_ios" : Platform.OS === "android" ? "mobile_android" : "mobile_web";
    formData.append("uploadSource", uploadSource);

    const url = `${this.baseUrl}/events/${eventId}/photos`;
    console.log("[PhotoUpload] Sending to URL:", url);
    console.log("[PhotoUpload] Token present:", !!this.token);
    console.log("[PhotoUpload] API Key present:", !!this.apiKey);

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "X-API-Key": this.apiKey,
          Authorization: `Bearer ${this.token}`,
        },
        body: formData,
      });

      console.log("[PhotoUpload] Response status:", response.status);

      if (!response.ok) {
        let errorData: TeamApiErrorType | null = null;
        try {
          errorData = await response.json();
          console.log("[PhotoUpload] Error response:", JSON.stringify(errorData));
        } catch {}
        const errorMessage = errorData?.error || `Upload failed: ${response.status}`;
        throw new TeamApiRequestError(errorMessage, response.status);
      }

      const data = await response.json();
      console.log("[PhotoUpload] Success response:", JSON.stringify(data));
      return transformKeys(data) as UploadPhotoResponse;
    } catch (error) {
      console.log("[PhotoUpload] Fetch error:", error);
      throw error;
    }
  }

  async deleteEventPhoto(eventId: number, photoId: number): Promise<DeletePhotoResponse> {
    return this.fetch<DeletePhotoResponse>(`/events/${eventId}/photos/${photoId}`, {
      method: "DELETE",
    });
  }
}

export class TeamApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TeamApiError";
  }
}

export class TeamApiAuthError extends TeamApiError {
  constructor(message: string) {
    super(message);
    this.name = "TeamApiAuthError";
  }
}

export class TeamApiRateLimitError extends TeamApiError {
  constructor(message: string) {
    super(message);
    this.name = "TeamApiRateLimitError";
  }
}

export class TeamApiNetworkError extends TeamApiError {
  constructor(message: string) {
    super(message);
    this.name = "TeamApiNetworkError";
  }
}

export class TeamApiRequestError extends TeamApiError {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "TeamApiRequestError";
    this.status = status;
    this.code = code;
  }
}

export const teamApiClient = new TeamApiClient(TEAM_API_BASE_URL);
