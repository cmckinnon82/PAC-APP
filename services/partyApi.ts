import type {
  PartyPackage,
  PartyAddOn,
  PartyBookingSettings,
  PartyTimeSlot,
  PartyBulkAvailability,
  PartyFormSection,
  PartyFormField,
  PartyBookingRequest,
  PartyBookingResponse,
} from "@/types/api";

const PARTY_API_BASE = "https://parties.pioneerathleticcenter.com";

class PartyApiClient {
  private async fetch<T>(endpoint: string, options?: RequestInit): Promise<T> {
    const url = `${PARTY_API_BASE}${endpoint}`;

    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          ...options?.headers,
        },
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `API Error: ${response.status}`);
      }

      return response.json();
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error("Network error occurred");
    }
  }

  async getPackages(): Promise<PartyPackage[]> {
    const packages = await this.fetch<PartyPackage[]>("/api/packages");
    return packages
      .filter((p) => p.active)
      .sort((a, b) => a.displayOrder - b.displayOrder);
  }

  async getPackageAddOns(packageId: number): Promise<PartyAddOn[]> {
    return this.fetch<PartyAddOn[]>(`/api/packages/${packageId}/addons`);
  }

  async getBookingSettings(): Promise<PartyBookingSettings> {
    return this.fetch<PartyBookingSettings>("/api/booking-settings");
  }

  async getAvailability(
    date: string,
    packageId: number,
    guestCount?: number
  ): Promise<PartyTimeSlot[]> {
    let url = `/api/availability?date=${date}&packageId=${packageId}`;
    if (guestCount) {
      url += `&guestCount=${guestCount}`;
    }
    return this.fetch<PartyTimeSlot[]>(url);
  }

  async getBulkAvailability(
    packageId: number,
    startDate: string,
    endDate: string,
    guestCount?: number
  ): Promise<PartyBulkAvailability> {
    let url = `/api/bulk-availability?packageId=${packageId}&startDate=${startDate}&endDate=${endDate}`;
    if (guestCount) {
      url += `&guestCount=${guestCount}`;
    }
    return this.fetch<PartyBulkAvailability>(url);
  }

  async getFormSections(): Promise<PartyFormSection[]> {
    const sections = await this.fetch<PartyFormSection[]>("/api/form-sections");
    return sections
      .filter((s) => s.active)
      .sort((a, b) => a.order - b.order);
  }

  async getFormFields(): Promise<PartyFormField[]> {
    const fields = await this.fetch<PartyFormField[]>("/api/form-fields");
    return fields.sort((a, b) => a.order - b.order);
  }

  async createBooking(data: PartyBookingRequest): Promise<PartyBookingResponse> {
    return this.fetch<PartyBookingResponse>("/api/bookings", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }
}

export const partyApiClient = new PartyApiClient();
