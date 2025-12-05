# Pioneer Athletic Center Mobile App

## Overview
A cross-platform mobile application built with Expo React Native for the Pioneer Athletic Center. The app aims to streamline program browsing, camp registration, and event management. Key capabilities include class-level favorites, offline caching, push notifications, a dedicated parent portal, and a comprehensive Team App section for competitive team families. The project's ambition is to provide a single, intuitive platform for all aspects of engagement with the athletic center, enhancing user experience and operational efficiency.

## User Preferences
I prefer simple language.
I want iterative development.
Ask before making major changes.
I prefer detailed explanations.
Do not make changes to the folder `Z`.
Do not make changes to the file `Y`.

## System Architecture

### UI/UX Decisions
The application adopts an iOS 26 liquid glass interface design, emphasizing a mobile-first responsive layout. It includes dark mode support with border-based elevation and handles safe area insets across all screens. The design prioritizes clarity and ease of navigation, avoiding emojis.

### Technical Implementations
- **Framework**: Expo React Native (SDK 54)
- **Navigation**: React Navigation 7+
- **State Management**: Zustand for global state and React Query for server state caching and synchronization.
- **Styling**: React Native's StyleSheet API.
- **Persistence**: AsyncStorage for local data persistence.
- **Date Handling**: Critical emphasis on using `utils/date.ts` for all date operations to correctly handle timezones and formatting, avoiding `new Date(dateString)` for API dates.

### Feature Specifications
The app includes core features like a Home Screen with announcements and quick actions, and dedicated sections for browsing Programs, Camps, and Events. Advanced features encompass class-level favorites with real-time class details, robust offline caching with 24-hour persistence, configurable push notifications, and direct access to the Jackrabbit Parent Portal. A multi-step wizard facilitates Birthday Party Bookings, covering package selection, availability, customization, and booking submission.

The Team App, designed for competitive families, provides a secure, authenticated experience. It features a dashboard, announcements with comments, event RSVPs, competition schedules, real-time chat, document access, and athlete profile management.

### System Design Choices
The project structure is modular, separating UI components, screens, navigation logic, API services, custom hooks, and state management stores. This separation promotes maintainability and scalability. Error boundaries are implemented for robust error handling. The application manages environment variables for API keys and other configurations.

## External Dependencies

- **Pioneer Athletic Center API**: Custom REST API for programs, camps, events, FAQs, class schedules, and a LEO AI chatbot (SSE streaming).
  - Base URL: `https://pioneerathleticcenter.com`
- **Jackrabbit Parent Portal**: Embedded WebView for parent accounts, billing, and paperwork.
  - URL: `https://app.jackrabbitclass.com/jr3.0/ParentPortal/Login?orgId=507514`
- **Birthday Party Booking API**: Custom REST API for managing party packages, availability, and bookings.
  - Base URL: `https://parties.pioneerathleticcenter.com/wp-json/pab/v1`
- **Push Notification Service**: Integrated with the Pioneer Athletic Center backend API for managing device tokens and user preferences.
  - Base URL: `https://www.pioneerathleticcenter.com`
- **Team App API**: Secure REST API for all Team App functionalities, requiring JWT authentication and an API key.
  - Base URL: `https://team.pioneerathleticcenter.com`
- **Expo SDK**: Used for push notifications (`expo-notifications`) and secure token storage (`expo-secure-store`).

## Team App Security & COPPA Compliance

### Data Protection Measures
The Team App handles children's personal information and implements specific protections for COPPA compliance:

#### API Key Security
- **Mandatory X-API-Key Header**: All Team App requests require the `EXPO_PUBLIC_TEAM_API_KEY` environment variable
- **Fail-Closed Pattern**: App shows error screen if API key is missing or invalid
- **Client Context Headers**: Sends `X-App-Version` and `X-Platform` for audit logging

#### Birth Date Masking (DOB Protection)
- **List Responses**: Use `Athlete` type with `birthYear` and `approximateAge` fields (no full birthDate)
- **Detail Responses**: Use `AthleteDetail` type with full `birthDate` only for authorized guardians
- **UI Compliance**: TeamAthletesScreen displays `approximateAge` from API, never calculates from DOB

#### Rate Limiting
API rate limits protect against abuse:
| Endpoint Category | Limit | Window |
|---|---|---|
| Authentication | 10 requests | 5 minutes |
| Athletes | 30 requests | 1 minute |
| Scores | 20 requests | 1 minute |
| Chat | 50 requests | 1 minute |

When rate limited, `RateLimitError` is thrown with user-friendly messaging.

#### Error Handling Classes
- `TeamApiError`: General API errors with code and status
- `ApiKeyMissingError`: Thrown when API key is not configured
- `RateLimitError`: Thrown on 429 responses, includes `retryAfterSeconds`

### Type Definitions
```typescript
// For list endpoints (masked DOB)
interface Athlete {
  id: number;
  firstName: string;
  lastName: string;
  birthYear?: number;      // Year only
  approximateAge?: number; // Age in years
  levelName?: string;
  // ...other fields
}

// For detail endpoints (full DOB for guardians only)
interface AthleteDetail extends Omit<Athlete, 'birthYear' | 'approximateAge'> {
  birthDate?: string;      // Full date YYYY-MM-DD
  guardianMemberId?: number;
}
```

### Required Environment Variable
- `EXPO_PUBLIC_TEAM_API_KEY`: Must be set for Team App functionality. Without it, users see a security configuration error screen.