export interface TeamMember {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role: 'parent' | 'athlete' | 'staff' | 'admin';
  profileImageUrl?: string;
  isActive: boolean;
  createdAt: string;
  lastLoginAt?: string;
}

export interface Athlete {
  id: number;
  memberId: number;
  firstName: string;
  lastName: string;
  birthYear?: number;
  approximateAge?: number;
  levelId?: number;
  levelName?: string;
  photoUrl?: string;
  accessGroupIds: number[];
  accessGroupNames: string[];
  isActive: boolean;
}

export interface AthleteDetail extends Omit<Athlete, 'birthYear' | 'approximateAge'> {
  birthDate?: string;
  guardianMemberId?: number;
}

export interface AccessGroup {
  id: number;
  name: string;
  slug: string;
  description?: string;
  groupType: 'team' | 'recreational' | 'staff' | 'parent_group' | 'other';
  isActive: boolean;
  createdAt: string;
}

export interface TeamAnnouncement {
  id: number;
  title: string;
  content: string;
  priority: 'low' | 'normal' | 'high' | 'urgent';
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
  groups: AccessGroup[];
  commentCount: number;
  attachmentCount: number;
}

export interface AnnouncementComment {
  id: number;
  content: string;
  memberId: number;
  memberName: string;
  createdAt: string;
}

export interface AnnouncementAttachment {
  id: number;
  url: string;
  fileType: string;
  fileName: string;
  fileSize: number;
}

export interface TeamEvent {
  id: number;
  title: string;
  description?: string;
  eventType: 'practice' | 'meeting' | 'social' | 'fundraiser' | 'competition' | 'other';
  startDate: string;
  endDate: string;
  location?: string;
  address?: string;
  isAllDay: boolean;
  rsvpEnabled: boolean;
  rsvpDeadline?: string;
  scratchDate?: string;
  distanceMiles?: number;
  durationMinutes?: number;
  schedulingType?: 'level' | 'session';
  currentRsvpCount: number;
  isPublished: boolean;
  groups: AccessGroup[];
  levelSchedules?: LevelSchedule[];
  sessionSchedules?: SessionSchedule[];
  athleteRsvps?: AthleteRsvp[];
  userRsvp?: {
    status: 'yes' | 'no' | 'maybe';
    respondedAt: string;
  };
}

export interface LevelSchedule {
  levelId: number;
  levelName: string;
  warmUpTime: string;
  competeTime: string;
  notes?: string;
}

export interface SessionSchedule {
  id: number;
  sessionNumber: number;
  sessionName?: string;
  warmUpTime: string;
  competeTime: string;
  notes?: string;
  athletes: Athlete[];
  athleteIds: number[];
}

export interface AthleteRsvp {
  athleteId: number;
  athleteName: string;
  athleteLevel?: string;
  status: 'yes' | 'no' | 'maybe';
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

export interface ChatRoom {
  id: number;
  name?: string;
  roomType: 'group' | 'dm';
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

export interface ChatMessage {
  id: number;
  chatRoomId: number;
  senderId: number;
  senderName: string;
  content: string;
  messageType: 'text' | 'image';
  isDeleted: boolean;
  createdAt: string;
  editedAt?: string;
  attachments: ChatAttachment[];
  reactions: ChatReaction[];
}

export interface ChatAttachment {
  id: number;
  url: string;
  fileType: string;
  fileName: string;
}

export interface ChatReaction {
  emoji: string;
  count: number;
  userReacted: boolean;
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
  groups: AccessGroup[];
}

export interface TeamNotificationPreferences {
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
  groups: AccessGroup[];
  notificationPreferences: TeamNotificationPreferences;
}
