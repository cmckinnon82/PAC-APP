export const API_BASE_URL = "https://pioneerathleticcenter.com";

export const API_ENDPOINTS = {
  programs: "/api/program-mappings",
  programDetail: (id: string) => `/api/program-mappings/${id}`,
  programBenefits: (programId: string) => `/api/program-benefits/${programId}`,
  jackrabbitClasses: "/api/jackrabbit/classes",
  camps: "/api/camps",
  events: "/api/events",
  faqs: "/api/faqs",
  chat: "/api/chat/message",
  leoSettings: "/api/leo-settings",
  siteSettings: "/api/site-settings",
  contacts: "/api/contacts",
  welcome: (token: string) => `/api/welcome/${token}`,
  announcements: "/api/announcements",
  promotions: "/api/promotions",
  footerSettings: "/api/footer-settings",
};
