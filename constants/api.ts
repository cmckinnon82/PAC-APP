export const API_BASE_URL = "https://pioneerathleticcenter.com";

export const API_ENDPOINTS = {
  programs: "/api/programs",
  programDetail: (id: string) => `/api/programs/${id}`,
  jackrabbitClasses: "/api/jackrabbit/classes",
  camps: "/api/camps",
  events: "/api/events",
  faqs: "/api/faqs",
  chat: "/api/chat",
  contacts: "/api/contacts",
  welcome: (token: string) => `/api/welcome/${token}`,
  announcements: "/api/announcements",
  promotions: "/api/promotions",
};
