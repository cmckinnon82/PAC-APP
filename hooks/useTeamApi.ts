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

export function useTeamEventScores(eventId: number) {
  const isAuthenticated = useTeamAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ["teamEventScores", eventId],
    queryFn: () => teamApiClient.getEventScores(eventId),
    enabled: isAuthenticated && !!eventId,
    staleTime: STALE_TIME,
  });
}
