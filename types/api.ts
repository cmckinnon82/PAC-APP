export interface Program {
  id: string | number;
  name: string;
  description: string;
  jackrabbitCat1: string;
  jackrabbitCat2?: string;
  jackrabbitCat3?: string;
  imageUrl?: string;
  programCategoryId?: number;
  programCategory?: ProgramCategory;
  displayOrder?: number;
  active?: boolean;
  ageRange?: string;
  pricingType?: string;
  accessType?: string;
  inviteOnly?: boolean;
}

export interface ProgramCategory {
  id: number;
  name: string;
  description?: string;
  imageUrl?: string;
  displayOrder?: number;
}

export interface ProgramBenefit {
  id: number;
  programMappingId: number;
  benefit: string;
  displayOrder: number;
}

export interface MeetingDays {
  mon: boolean;
  tue: boolean;
  wed: boolean;
  thu: boolean;
  fri: boolean;
  sat: boolean;
  sun: boolean;
}

export interface ClassOpenings {
  calculated_openings: number;
  days: string[];
}

export interface ClassTuition {
  fee: number;
  days: string;
}

export interface JackrabbitClass {
  id: string;
  name: string;
  category1: string;
  category2?: string;
  category3?: string;
  start_date: string;
  end_date: string;
  start_time: string;
  end_time: string;
  meeting_days: MeetingDays;
  openings: ClassOpenings;
  tuition: ClassTuition;
  online_reg_link: string;
  min_age?: string;
  max_age?: string;
}

export interface Camp {
  id: string | number;
  name: string;
  title?: string;
  description: string;
  imageUrl?: string;
  type: string;
  category: string;
  ageRange: string;
  ageGroup?: string;
  startDate?: string;
  endDate?: string;
  active?: boolean;
  sortOrder?: number;
  jackrabbitCategory1?: string;
  jackrabbitCategory2?: string;
  jackrabbitCategory3?: string;
}

export interface CampOption {
  id: number;
  campId: number;
  name: string;
  jackrabbitCategory: string;
  price: number;
  pricePerDay: number;
  totalDays: number;
  startDate: string;
  endDate: string;
  spotsAvailable: number;
  maxSpots: number;
  active: boolean;
}

export interface CampActivity {
  id: number;
  icon: string;
  title: string;
  description: string;
}

export interface CampDetailItem {
  id: number;
  title: string;
  content: string;
  type: string;
}

export interface CampPaperwork {
  id: number;
  title: string;
  url: string;
  required: boolean;
}

export interface Event {
  id: string;
  title: string;
  description: string;
  startDate: string;
  endDate?: string;
  startTime?: string;
  endTime?: string;
  isAllDay: boolean;
  category: string;
  location?: string;
}

export interface FAQ {
  id: string;
  question: string;
  answer: string;
  category: string;
  programIds?: string[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
}

export interface Announcement {
  id: string;
  title: string;
  message: string;
  type: "info" | "warning" | "urgent" | "emergency" | "closure";
  expiresAt?: string;
  isEmergency?: boolean;
}

export interface Promotion {
  id: string;
  title: string;
  description: string;
  imageUrl?: string;
  link?: string;
}

export interface WelcomeData {
  studentName: string;
  schedules: StudentSchedule[];
  paperworkLinks: PaperworkLink[];
  lineUpInfo: string;
}

export interface StudentSchedule {
  className: string;
  day: string;
  time: string;
  instructor: string;
  location: string;
}

export interface PaperworkLink {
  title: string;
  url: string;
  completed: boolean;
}

export interface ContactFormData {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  inquiryType: string;
  message?: string;
  childName?: string;
  program?: string;
  availableDays?: string;
  availableTimeRange?: string;
}

export interface FooterSettings {
  id: number;
  businessName: string;
  address: string;
  phone: string;
  email: string;
  businessHours: {
    monday: string[];
    tuesday: string[];
    wednesday: string[];
    thursday: string[];
    friday: string[];
    saturday: string[];
    sunday: string[];
  };
  socialMedia: {
    facebook?: string;
    instagram?: string;
    youtube?: string;
    twitter?: string;
    linkedin?: string;
  };
  createdAt?: string;
  updatedAt?: string;
}
