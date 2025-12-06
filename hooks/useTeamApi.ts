import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { teamApiClient } from "@/services/teamApi";
import { useTeamAuthStore } from "@/stores/teamAuthStore";
import type {
  TeamAnnouncement,
  TeamEvent,
  TeamDocument,
  TeamAthlete,
  TeamAccessGroup,
  TeamAnnouncementComment,
  RsvpRequest,
} from "@/types/teamApi";
import { getTeamCacheStaleTime } from "@/services/teamQueryPersister";

const STALE_TIME = getTeamCacheStaleTime();

export function useTeamAnnouncements(params?: { search?: string; groupId?: number }) {
  const isAuthenticated = useTeamAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ["teamAnnouncements", params?.search, params?.groupId],
    queryFn: () => teamApiClient.getAnnouncements(params),
    enabled: isAuthenticated,
    staleTime: STALE_TIME,
  });
}

export function useTeamAnnouncement(id: number) {
  const isAuthenticated = useTeamAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ["teamAnnouncement", id],
    queryFn: () => teamApiClient.getAnnouncement(id),
    enabled: isAuthenticated && !!id,
    staleTime: STALE_TIME,
  });
}

export function useTeamAnnouncementComments(announcementId: number) {
  const isAuthenticated = useTeamAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ["teamAnnouncementComments", announcementId],
    queryFn: () => teamApiClient.getAnnouncementComments(announcementId),
    enabled: isAuthenticated && !!announcementId,
    staleTime: STALE_TIME,
  });
}

export function useAddAnnouncementComment(announcementId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (content: string) => teamApiClient.addAnnouncementComment(announcementId, content),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teamAnnouncementComments", announcementId] });
      queryClient.invalidateQueries({ queryKey: ["teamAnnouncement", announcementId] });
      queryClient.invalidateQueries({ queryKey: ["teamAnnouncements"] });
    },
  });
}

export function useTeamEvents(params?: { upcoming?: boolean; past?: boolean }) {
  const isAuthenticated = useTeamAuthStore((state) => state.isAuthenticated);
  const queryKey = params?.upcoming
    ? ["teamUpcomingEvents"]
    : params?.past
      ? ["teamPastEvents"]
      : ["teamEvents"];

  return useQuery({
    queryKey,
    queryFn: () => teamApiClient.getEvents(params),
    enabled: isAuthenticated,
    staleTime: STALE_TIME,
  });
}

export function useTeamEvent(id: number) {
  const isAuthenticated = useTeamAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ["teamEvent", id],
    queryFn: () => teamApiClient.getEvent(id),
    enabled: isAuthenticated && !!id,
    staleTime: STALE_TIME,
  });
}

export function useTeamEventRsvp(eventId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: RsvpRequest) => teamApiClient.rsvpToEvent(eventId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teamEvent", eventId] });
      queryClient.invalidateQueries({ queryKey: ["teamEvents"] });
      queryClient.invalidateQueries({ queryKey: ["teamUpcomingEvents"] });
    },
  });
}

export function useAthleteRsvps(eventId: number) {
  const isAuthenticated = useTeamAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ["athleteRsvps", eventId],
    queryFn: () => teamApiClient.getAthleteRsvps(eventId),
    enabled: isAuthenticated && !!eventId,
    staleTime: STALE_TIME,
  });
}

export function useSubmitAthleteRsvp(eventId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { athleteId: number; status: "yes" | "no"; notes?: string }) =>
      teamApiClient.submitAthleteRsvp(eventId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["athleteRsvps", eventId] });
      queryClient.invalidateQueries({ queryKey: ["teamEvent", eventId] });
      queryClient.invalidateQueries({ queryKey: ["teamEvents"] });
      queryClient.invalidateQueries({ queryKey: ["teamUpcomingEvents"] });
    },
  });
}

export function useTeamDocuments() {
  const isAuthenticated = useTeamAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ["teamDocuments"],
    queryFn: () => teamApiClient.getDocuments(),
    enabled: isAuthenticated,
    staleTime: STALE_TIME,
  });
}

export function useTeamDocument(id: number) {
  const isAuthenticated = useTeamAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ["teamDocument", id],
    queryFn: () => teamApiClient.getDocument(id),
    enabled: isAuthenticated && !!id,
    staleTime: STALE_TIME,
  });
}

export function useTeamAthletes() {
  const isAuthenticated = useTeamAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ["teamAthletes"],
    queryFn: () => teamApiClient.getMyAthletes(),
    enabled: isAuthenticated,
    staleTime: STALE_TIME,
  });
}

export function useAllTeamAthletes() {
  const isAuthenticated = useTeamAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ["allTeamAthletes"],
    queryFn: () => teamApiClient.getAllAthletes(),
    enabled: isAuthenticated,
    staleTime: STALE_TIME,
  });
}

export function useTeamGroups() {
  const isAuthenticated = useTeamAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ["teamGroups"],
    queryFn: () => teamApiClient.getGroups(),
    enabled: isAuthenticated,
    staleTime: STALE_TIME,
  });
}

export function useTeamProfile() {
  const isAuthenticated = useTeamAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ["teamProfile"],
    queryFn: () => teamApiClient.getMe(),
    enabled: isAuthenticated,
    staleTime: STALE_TIME,
  });
}

export function useTeamCompetitions() {
  const isAuthenticated = useTeamAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ["teamCompetitions"],
    queryFn: () => teamApiClient.getCompetitions(),
    enabled: isAuthenticated,
    staleTime: STALE_TIME,
  });
}

export function useTeamCompetition(id: number) {
  const isAuthenticated = useTeamAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ["teamCompetition", id],
    queryFn: () => teamApiClient.getCompetition(id),
    enabled: isAuthenticated && !!id,
    staleTime: STALE_TIME,
  });
}

export function useTeamCompetitionRsvp(competitionId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: RsvpRequest) => teamApiClient.rsvpToCompetition(competitionId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teamCompetition", competitionId] });
      queryClient.invalidateQueries({ queryKey: ["teamCompetitions"] });
    },
  });
}

export function useTeamEventScores(eventId: number) {
  const isAuthenticated = useTeamAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ["teamEventScores", eventId],
    queryFn: () => teamApiClient.getEventScores(eventId),
    enabled: isAuthenticated && !!eventId,
    staleTime: STALE_TIME,
  });
}

export function useSubmitScore(eventId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: import("@/types/teamApi").SubmitScoreRequest) =>
      teamApiClient.submitScore(eventId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teamEventScores", eventId] });
    },
  });
}

export function useTeamChatRooms() {
  const isAuthenticated = useTeamAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ["teamChatRooms"],
    queryFn: () => teamApiClient.getChatRooms(),
    enabled: isAuthenticated,
    staleTime: STALE_TIME,
  });
}

export function useTeamChatRoom(roomId: number) {
  const isAuthenticated = useTeamAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ["teamChatRoom", roomId],
    queryFn: () => teamApiClient.getChatRoom(roomId),
    enabled: isAuthenticated && !!roomId,
    staleTime: STALE_TIME,
  });
}

export function useTeamChatMessages(roomId: number, params?: { limit?: number; before?: number }) {
  const isAuthenticated = useTeamAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: params?.before 
      ? ["teamChatMessages", roomId, "before", params.before]
      : ["teamChatMessages", roomId],
    queryFn: () => teamApiClient.getChatMessages(roomId, params),
    enabled: isAuthenticated && !!roomId,
    staleTime: 30000,
  });
}

export function useSendChatMessage(roomId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (content: string) => teamApiClient.sendChatMessage(roomId, { content, messageType: "text" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teamChatMessages", roomId] });
      queryClient.invalidateQueries({ queryKey: ["teamChatRooms"] });
    },
  });
}

export function useMarkRoomAsRead(roomId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => teamApiClient.markRoomAsRead(roomId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teamChatRooms"] });
      queryClient.invalidateQueries({ queryKey: ["teamChatRoom", roomId] });
    },
  });
}

export function useAddMessageReaction(roomId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ messageId, emoji }: { messageId: number; emoji: string }) =>
      teamApiClient.addMessageReaction(messageId, emoji),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teamChatMessages", roomId] });
    },
  });
}

export function useRemoveMessageReaction(roomId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ messageId, emoji }: { messageId: number; emoji: string }) =>
      teamApiClient.removeMessageReaction(messageId, emoji),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teamChatMessages", roomId] });
    },
  });
}
