import { useQuery, useMutation } from "@tanstack/react-query";
import { apiClient } from "@/services/api";
import { partyApiClient } from "@/services/partyApi";
import type { PartyBookingRequest } from "@/types/api";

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

export function usePartyPackages() {
  return useQuery({
    queryKey: ["partyPackages"],
    queryFn: () => partyApiClient.getPackages(),
    staleTime: 10 * 60 * 1000,
  });
}

export function usePartyAddOns(packageId: number | null) {
  return useQuery({
    queryKey: ["partyAddOns", packageId],
    queryFn: () => partyApiClient.getPackageAddOns(packageId!),
    enabled: !!packageId,
  });
}

export function usePartyBookingSettings() {
  return useQuery({
    queryKey: ["partyBookingSettings"],
    queryFn: () => partyApiClient.getBookingSettings(),
    staleTime: 30 * 60 * 1000,
  });
}

export function usePartyAvailability(
  date: string | null,
  packageId: number | null,
  guestCount?: number
) {
  return useQuery({
    queryKey: ["partyAvailability", date, packageId, guestCount],
    queryFn: () => partyApiClient.getAvailability(date!, packageId!, guestCount),
    enabled: !!date && !!packageId,
  });
}

export function usePartyBulkAvailability(
  packageId: number | null,
  startDate: string,
  endDate: string,
  guestCount?: number
) {
  return useQuery({
    queryKey: ["partyBulkAvailability", packageId, startDate, endDate, guestCount],
    queryFn: () => partyApiClient.getBulkAvailability(packageId!, startDate, endDate, guestCount),
    enabled: !!packageId,
    staleTime: 5 * 60 * 1000,
  });
}

export function usePartyFormSections() {
  return useQuery({
    queryKey: ["partyFormSections"],
    queryFn: () => partyApiClient.getFormSections(),
    staleTime: 30 * 60 * 1000,
  });
}

export function usePartyFormFields() {
  return useQuery({
    queryKey: ["partyFormFields"],
    queryFn: () => partyApiClient.getFormFields(),
    staleTime: 30 * 60 * 1000,
  });
}

export function useCreatePartyBooking() {
  return useMutation({
    mutationFn: (data: PartyBookingRequest) => partyApiClient.createBooking(data),
  });
}
