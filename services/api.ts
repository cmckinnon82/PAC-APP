import { API_BASE_URL, API_ENDPOINTS } from "@/constants/api";
import type {
  Program,
  ProgramBenefit,
  JackrabbitClass,
  Camp,
  CampOption,
  Event,
  FAQ,
  Announcement,
  Promotion,
  WelcomeData,
  ContactFormData,
  FooterSettings,
} from "@/types/api";

class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  private async fetch<T>(endpoint: string, options?: RequestInit): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    
    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          ...options?.headers,
        },
      });

      if (!response.ok) {
        throw new Error(`API Error: ${response.status} ${response.statusText}`);
      }

      return response.json();
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error("Network error occurred");
    }
  }

  async getPrograms(): Promise<Program[]> {
    const rawPrograms = await this.fetch<any[]>(API_ENDPOINTS.programs);
    return rawPrograms
      .filter((p) => p.active !== false)
      .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0))
      .map((p) => ({
        id: p.id,
        name: p.displayName || p.name || "Program",
        description: p.description || p.longDescription || "",
        jackrabbitCat1: p.jackrabbitCat1 || "",
        jackrabbitCat2: p.jackrabbitCat2 || "",
        jackrabbitCat3: p.jackrabbitCat3 || "",
        imageUrl: p.imageUrl,
        programCategoryId: p.programCategoryId,
        programCategory: p.programCategory,
        displayOrder: p.displayOrder,
        active: p.active,
        ageRange: this.formatAgeRange(p.minAge, p.maxAge, p.ageRange),
        pricingType: p.pricingType,
        accessType: p.accessType,
        inviteOnly: p.inviteOnly === true || p.invite_only === true || p.accessType === "invite",
      }));
  }

  private formatAgeRange(minAge?: number, maxAge?: number, ageRange?: string): string {
    if (minAge !== undefined && minAge !== null && maxAge !== undefined && maxAge !== null) {
      return `${minAge}-${maxAge}`;
    }
    if (minAge !== undefined && minAge !== null) {
      return `${minAge}+`;
    }
    if (ageRange) {
      return ageRange;
    }
    return "All Ages";
  }

  async getProgramDetail(id: string): Promise<Program> {
    const program = await this.fetch<any>(API_ENDPOINTS.programDetail(id));
    return {
      id: program.id,
      name: program.displayName || program.name || "Program",
      description: program.description || program.longDescription || "",
      jackrabbitCat1: program.jackrabbitCat1 || "",
      imageUrl: program.imageUrl,
      programCategoryId: program.programCategoryId,
      programCategory: program.programCategory,
      displayOrder: program.displayOrder,
      active: program.active,
      ageRange: this.formatAgeRange(program.minAge, program.maxAge, program.ageRange),
      pricingType: program.pricingType,
      accessType: program.accessType,
    };
  }

  async getProgramBenefits(programId: string): Promise<ProgramBenefit[]> {
    return this.fetch<ProgramBenefit[]>(API_ENDPOINTS.programBenefits(programId));
  }

  async getJackrabbitClasses(): Promise<JackrabbitClass[]> {
    return this.fetch<JackrabbitClass[]>(API_ENDPOINTS.jackrabbitClasses);
  }

  async getCamps(type?: "vacation" | "summer"): Promise<Camp[]> {
    const endpoint = type ? `${API_ENDPOINTS.camps}?type=${type}` : API_ENDPOINTS.camps;
    const rawCamps = await this.fetch<any[]>(endpoint);
    return rawCamps
      .filter((camp) => camp.active !== false)
      .sort((a, b) => {
        const dateA = a.startDate ? new Date(a.startDate).getTime() : Infinity;
        const dateB = b.startDate ? new Date(b.startDate).getTime() : Infinity;
        return dateA - dateB;
      })
      .map((camp) => ({
        id: camp.id,
        name: camp.name || camp.title || "Camp",
        title: camp.title,
        description: camp.description || "",
        imageUrl: camp.imageUrl,
        type: camp.type || "vacation",
        category: camp.type || camp.category || "",
        ageRange: this.formatAgeRange(camp.minAge, camp.maxAge, camp.ageRange),
        ageGroup: camp.ageGroup,
        startDate: camp.startDate,
        endDate: camp.endDate,
        active: camp.active,
        sortOrder: camp.sortOrder,
        jackrabbitCategory1: camp.jackrabbitCategory1,
        jackrabbitCategory2: camp.jackrabbitCategory2,
        jackrabbitCategory3: camp.jackrabbitCategory3,
      }));
  }

  async getCampOptions(campId: string): Promise<CampOption[]> {
    const options = await this.fetch<CampOption[]>(API_ENDPOINTS.campOptions(campId));
    return options.filter((opt) => opt.active !== false);
  }

  async getEvents(): Promise<Event[]> {
    const rawEvents = await this.fetch<any[]>(API_ENDPOINTS.events);
    return rawEvents
      .filter((e) => e.active !== false && e.isPublished !== false)
      .map((e) => ({
        id: String(e.id),
        title: e.title || "",
        description: e.description || "",
        startDate: e.startDate || e.eventDate,
        endDate: e.endDate || null,
        startTime: e.startTime || null,
        endTime: e.endTime || null,
        isAllDay: e.allDay === true,
        category: e.category || "",
        location: e.location || null,
      }));
  }

  async getFaqs(): Promise<FAQ[]> {
    return this.fetch<FAQ[]>(API_ENDPOINTS.faqs);
  }

  async getAnnouncements(): Promise<Announcement[]> {
    return this.fetch<Announcement[]>(API_ENDPOINTS.announcements);
  }

  async getPromotions(): Promise<Promotion[]> {
    return this.fetch<Promotion[]>(API_ENDPOINTS.promotions);
  }

  async getWelcomeData(token: string): Promise<WelcomeData> {
    return this.fetch<WelcomeData>(API_ENDPOINTS.welcome(token));
  }

  async submitContactForm(data: ContactFormData): Promise<{ success: boolean }> {
    return this.fetch<{ success: boolean }>(API_ENDPOINTS.contacts, {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async getFooterSettings(): Promise<FooterSettings> {
    const response = await this.fetch<{ data: FooterSettings }>(API_ENDPOINTS.footerSettings);
    return response.data;
  }

  private chatSessionId: string | null = null;

  getChatSessionId(): string {
    if (!this.chatSessionId) {
      this.chatSessionId = `mobile_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    }
    return this.chatSessionId;
  }

  resetChatSession(): void {
    this.chatSessionId = null;
  }

  async sendChatMessage(
    message: string,
    history: { role: string; content: string }[],
    onChunk: (chunk: string) => void
  ): Promise<void> {
    const url = `${this.baseUrl}${API_ENDPOINTS.chat}`;
    const sessionId = this.getChatSessionId();
    
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "text/event-stream",
        },
        body: JSON.stringify({ sessionId, message }),
      });

      if (!response.ok) {
        throw new Error(`Chat API Error: ${response.status}`);
      }

      const text = await response.text();
      const lines = text.split("\n");
      
      for (const line of lines) {
        if (line.startsWith("data: ")) {
          const data = line.slice(6);
          if (data === "[DONE]" || data.includes('"type":"done"')) continue;
          
          try {
            const parsed = JSON.parse(data);
            if (parsed.content) {
              onChunk(parsed.content);
            }
          } catch {
            if (data.trim() && !data.includes("type")) {
              onChunk(data);
            }
          }
        }
      }
    } catch (error) {
      throw error;
    }
  }
}

export const apiClient = new ApiClient(API_BASE_URL);
