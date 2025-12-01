import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/services/api";

export function usePrograms() {
  return useQuery({
    queryKey: ["programs"],
    queryFn: () => apiClient.getPrograms(),
  });
}

export function useJackrabbitClasses() {
  return useQuery({
    queryKey: ["jackrabbitClasses"],
    queryFn: () => apiClient.getJackrabbitClasses(),
    staleTime: 5 * 60 * 1000,
  });
}

export function useCamps(type?: "vacation" | "summer") {
  return useQuery({
    queryKey: ["camps", type],
    queryFn: () => apiClient.getCamps(type),
  });
}

export function useCampOptions(campId: string | number) {
  return useQuery({
    queryKey: ["campOptions", String(campId)],
    queryFn: () => apiClient.getCampOptions(String(campId)),
    enabled: !!campId,
  });
}

export function useEvents() {
  return useQuery({
    queryKey: ["events"],
    queryFn: () => apiClient.getEvents(),
  });
}

export function useFaqs() {
  return useQuery({
    queryKey: ["faqs"],
    queryFn: () => apiClient.getFaqs(),
  });
}

export function useAnnouncements() {
  return useQuery({
    queryKey: ["announcements"],
    queryFn: () => apiClient.getAnnouncements(),
  });
}

export function usePromotions() {
  return useQuery({
    queryKey: ["promotions"],
    queryFn: () => apiClient.getPromotions(),
  });
}

export function useFooterSettings() {
  return useQuery({
    queryKey: ["footerSettings"],
    queryFn: () => apiClient.getFooterSettings(),
    staleTime: 30 * 60 * 1000,
  });
}
