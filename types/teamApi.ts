export type MemberRole = "parent" | "athlete" | "staff" | "admin";
export type GroupType = "team" | "recreational" | "staff" | "parent_group" | "other";
export type AnnouncementPriority = "low" | "normal" | "high" | "urgent";
export type EventType = "practice" | "meeting" | "social" | "fundraiser" | "competition" | "other";
export type RsvpStatus = "yes" | "no" | "maybe";
export type ChatRoomType = "group" | "dm";
export type MessageType = "text" | "image";
export type SchedulingType = "level" | "session";

export interface TeamMember {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role: MemberRole;
  profileImageUrl?: string;
  isActive: boolean;
  createdAt: string;
  lastLoginAt?: string;
}

export interface TeamAthlete {
  id: number;
  memberId?: number;
  firstName: string;
  lastName: string;
  birthDate?: string;
  birthYear?: number;
  approximateAge?: number;
  levelId?: number;
  level?: string;
  levelName?: string;
  photoUrl?: string;
  accessGroupIds: number[];
  accessGroupNames?: string[];
  guardianMemberId?: number;
  guardianNames?: string[];
  isActive?: boolean;
}

export interface TeamAccessGroup {
  id: number;
  name: string;
  slug: string;
  description?: string;
  groupType: GroupType;
  isActive: boolean;
  createdAt?: string;
}

export interface TeamAnnouncement {
  id: number;
  title: string;
  content: string;
  priority: AnnouncementPriority;
  isPinned: boolean;
  isUrgent: boolean;
  imageUrl?: string;
  publishAt?: string;
  expiresAt?: string;
  createdAt: string;
  author?: {
    firstName: string;
    lastName: string;
  };
  groups: TeamAccessGroup[];
  commentCount: number;
  attachmentCount: number;
}

export interface TeamAnnouncementComment {
  id: number;
  content: string;
  memberId: number;
  memberName: string;
  createdAt: string;
}

export interface TeamAnnouncementAttachment {
  id: number;
  url: string;
  fileType: string;
  fileName: string;
  fileSize?: number;
}

export interface TeamEvent {
  id: number;
  title: string;
  description?: string;
  eventType: EventType;
  startDate: string;
  endDate: string;
  startTime?: string;
  endTime?: string;
  location?: string;
  locationAddress?: string;
  locationUrl?: string;
  address?: string;
  doorFee?: string;
  doorFeePaymentMethods?: string;
  isAllDay: boolean;
  rsvpEnabled: boolean;
  rsvpDeadline?: string;
  scratchDate?: string;
  distanceMiles?: number;
  durationMinutes?: number;
  schedulingType?: SchedulingType;
  scheduleType?: "level" | "session";
  currentRsvpCount: number;
  isPublished: boolean;
  groups: TeamAccessGroup[];
  levelSchedules?: LevelSchedule[];
  sessionSchedules?: SessionSchedule[];
  athleteRsvps?: AthleteRsvp[];
  userRsvp?: {
    status: RsvpStatus;
    respondedAt: string;
  };
}

export interface LevelSchedule {
  id: number;
  levelId: number;
  levelName: string;
  sortOrder?: number;
  scheduleDate?: string | null;
  checkInTime?: string | null;
  warmupTime?: string | null;
  competeTime?: string | null;
  notes?: string | null;
}

export interface SessionSchedule {
  id: number;
  sessionNumber: number;
  sessionName?: string | null;
  scheduleDate?: string | null;
  checkInTime?: string | null;
  warmupTime?: string | null;
  competeTime?: string | null;
  notes?: string | null;
  athletes?: TeamAthlete[];
  athleteIds?: number[];
}

export interface AthleteRsvp {
  athleteId: number;
  athleteName: string;
  athleteLevel?: string;
  status: RsvpStatus;
  notes?: string;
  respondedAt: string;
}

export interface CompetitionScore {
  id: number;
  eventId: number;
  athleteId: number;
  athleteName: string;
  athleteLevel?: string;
  vault?: number;
  bars?: number;
  beam?: number;
  floor?: number;
  allAround?: number;
  placement?: number;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface TeamChatRoom {
  id: number;
  name?: string;
  roomType: ChatRoomType;
  description?: string;
  imageUrl?: string;
  isActive: boolean;
  unreadCount: number;
  isMuted: boolean;
  lastMessage?: {
    content: string;
    senderName: string;
    createdAt: string;
  };
  otherMember?: TeamMember;
}

export interface ReactionMember {
  memberId: number;
  name: string;
}

export interface ChatReaction {
  emoji: string;
  count: number;
  userReacted: boolean;
  reactedBy?: ReactionMember[];
}

export interface ChatAttachment {
  id: number;
  url: string;
  fileType: string;
  fileName: string;
}

export interface TeamChatMessage {
  id: number;
  chatRoomId: number;
  senderId: number;
  senderName: string;
  content: string;
  messageType: MessageType;
  isDeleted: boolean;
  createdAt: string;
  editedAt?: string;
  attachments: ChatAttachment[];
  reactions: ChatReaction[];
}

export interface TeamDocument {
  id: number;
  title: string;
  description?: string;
  fileUrl: string;
  fileType: string;
  fileSize: number;
  category?: string;
  isPublished: boolean;
  createdAt: string;
  groups: TeamAccessGroup[];
}

export interface NotificationPreferences {
  pushEnabled: boolean;
  emailEnabled: boolean;
  announcements: boolean;
  events: boolean;
  competitions: boolean;
  chat: boolean;
}

export interface AuthResponse {
  token: string;
  member: TeamMember;
}

export interface MeResponse {
  member: TeamMember;
  groups: TeamAccessGroup[];
  notificationPreferences: NotificationPreferences;
}

export interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role?: MemberRole;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface UpdateProfileRequest {
  firstName?: string;
  lastName?: string;
  phone?: string;
}

export interface RsvpRequest {
  athleteId: number;
  status: RsvpStatus;
  notes?: string;
}

export interface MemberRsvpRequest {
  status: RsvpStatus;
  notes?: string;
}

export interface SubmitScoreRequest {
  athleteId: number;
  vault?: number;
  bars?: number;
  beam?: number;
  floor?: number;
  placement?: number;
  notes?: string;
}

export interface SendMessageRequest {
  content: string;
  messageType: MessageType;
}

export type PhotoStatus = "pending" | "approved" | "rejected";

export interface EventPhoto {
  id: number;
  eventId: number;
  cloudinaryPublicId?: string;
  originalUrl: string;
  thumbnailUrl?: string;
  width?: number;
  height?: number;
  bytes?: number;
  caption?: string;
  status: PhotoStatus;
  uploadedByMemberId: number;
  uploaderName: string;
  isOwner: boolean;
  createdAt: string;
}

export interface EventPhotosResponse {
  photos: EventPhoto[];
  nextCursor?: number;
}

export interface UploadPhotoResponse {
  id: number;
  eventId: number;
  originalUrl: string;
  thumbnailUrl?: string;
  status: PhotoStatus;
  message?: string;
}

export interface DeletePhotoResponse {
  success: boolean;
}

export interface TeamApiError {
  error: string;
  code?: string;
  details?: Record<string, unknown>;
}
