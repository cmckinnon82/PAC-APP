# Pioneer Athletic Center Mobile App

## Overview
A cross-platform mobile application for Pioneer Athletic Center built with Expo React Native. The app provides program browsing, camp registration, event calendars, and comprehensive phase 2 features including class-level favorites, offline caching, push notifications, and parent portal. Payments are handled through the external Jackrabbit parent portal.

## Architecture

### Stack
- **Framework**: Expo React Native (SDK 54)
- **Navigation**: React Navigation 7+
- **State Management**: Zustand + React Query
- **Styling**: StyleSheet with iOS 26 liquid glass design
- **Storage**: AsyncStorage for persistence

### Project Structure
```
/
├── App.tsx                 # Root component with providers
├── components/             # Reusable UI components
│   ├── Button.tsx
│   ├── Card.tsx
│   ├── ErrorBoundary.tsx
│   ├── HeaderTitle.tsx
│   ├── MenuListItem.tsx
│   ├── OfflineBanner.tsx
│   ├── ProgramCard.tsx
│   ├── CampCard.tsx
│   └── ...
├── screens/                # Screen components
│   ├── HomeScreen.tsx
│   ├── ProgramsScreen.tsx
│   ├── CampsScreen.tsx
│   ├── EventsScreen.tsx
│   ├── MoreScreen.tsx
│   ├── FavoritesScreen.tsx
│   ├── NotificationSettingsScreen.tsx
│   ├── ParentPortalScreen.tsx
│   ├── PartiesHomeScreen.tsx     # Birthday party package selection
│   ├── PartyDateScreen.tsx       # Date/time picker
│   ├── PartyCustomizeScreen.tsx  # Guest count and add-ons
│   ├── PartyFormScreen.tsx       # Contact info and custom fields
│   ├── PartyReviewScreen.tsx     # Booking summary and submission
│   ├── PartyConfirmationScreen.tsx # Confirmation with waiver
│   ├── team/                     # Team Portal screens
│   │   ├── TeamLoginScreen.tsx
│   │   ├── TeamRegisterScreen.tsx
│   │   ├── TeamDashboardScreen.tsx
│   │   ├── TeamProfileScreen.tsx
│   │   ├── TeamAnnouncementsScreen.tsx
│   │   ├── TeamAnnouncementDetailScreen.tsx
│   │   ├── TeamEventsScreen.tsx
│   │   └── TeamEventDetailScreen.tsx
│   └── ...
├── navigation/             # Navigation configuration
│   ├── MainTabNavigator.tsx
│   ├── MoreStackNavigator.tsx
│   └── screenOptions.ts
├── services/               # API and external services
│   ├── api.ts              # Pioneer Athletic Center API client
│   ├── partyApi.ts         # Birthday party booking API client
│   └── queryPersister.ts   # React Query cache persistence
├── hooks/                  # Custom React hooks
│   ├── useApi.ts           # React Query hooks
│   ├── useTheme.ts
│   ├── useScreenInsets.ts
│   └── useNetworkStatus.ts
├── stores/                 # Zustand stores
│   ├── appStore.ts         # App-wide state (chat, favorites, notifications)
│   └── partyBookingStore.ts # Birthday party booking wizard state
├── constants/              # Theme and configuration
│   └── theme.ts            # Colors, spacing, typography
├── utils/                  # Utility functions
│   └── date.ts             # Date parsing and formatting utilities
└── types/                  # TypeScript types
    └── api.ts
```

## Features

### Core Features (MVP)
- **Home Screen**: Announcements, featured programs, quick actions
- **Programs**: Browse and view program details with Jackrabbit class listings
- **Camps**: Summer and specialty camp registration
- **Events**: Calendar of upcoming events

### Phase 2 Features
- **Class-Level Favorites**: Save individual classes with heart icon toggle, showing openings/schedule/pricing
- **Offline Caching**: React Query persistence with 24-hour cache duration
- **Push Notifications**: expo-notifications with preference settings
- **Parent Portal**: Quick access to Jackrabbit account, billing, paperwork

### Phase 3 Features
- **Birthday Party Booking**: Multi-step wizard for booking birthday parties
  - Package selection with pricing, duration, and included items
  - Calendar-based date picker showing availability
  - Guest count and add-on customization
  - Contact information and custom form fields
  - Review summary with deposit calculation
  - Confirmation with waiver link

### Phase 4 Features (Team Portal)
- **Team Portal**: Secure section for competitive team families (accessed from More tab)
  - JWT authentication with expo-secure-store for token persistence
  - Login/Register screens with validation
  - Dashboard with welcome message, announcements preview, upcoming events
  - Announcements list/detail with comments and attachments
  - Events list/detail with RSVP per athlete
  - Profile with athlete management
  - Wrapped in ErrorBoundary for isolation from public app

## Design Guidelines

### Colors
- Primary: #0297db (Pioneer Blue)
- Success: #28A745
- Warning: #FFC107
- Error: #DC3545
- Info: #17A2B8

### Design Principles
- iOS 26 liquid glass interface design
- Mobile-first responsive layout
- Dark mode support with border-based elevation
- No emojis in the application
- Safe area insets handled on all screens

## API Integration

### Pioneer Athletic Center API
Base URL: `https://pioneerathleticcenter.com`

Endpoints:
- `/wp-json/leo/v1/programs` - Programs list
- `/wp-json/leo/v1/camps` - Camps list  
- `/wp-json/leo/v1/events` - Events calendar
- `/wp-json/leo/v1/faqs` - FAQs
- `/wp-json/leo/v1/jackrabbit-classes` - Class schedules
- `/wp-json/leo/v1/chat` - LEO AI chatbot (SSE streaming)

### Parent Portal
Embedded WebView with Jackrabbit: `https://app.jackrabbitclass.com/jr3.0/ParentPortal/Login?orgId=507514`

### Birthday Party Booking API
Base URL: `https://parties.pioneerathleticcenter.com/wp-json/pab/v1`

Endpoints:
- `/packages` - List available party packages
- `/packages/{id}/addons` - Get add-ons for a package
- `/availability?date=YYYY-MM-DD&package_id=X` - Check single date availability
- `/availability/bulk?start_date=X&end_date=Y&package_id=Z` - Bulk availability check
- `/bookings` - Create a new booking (POST)
- `/settings` - Get booking settings (min/max advance days)
- `/form-sections` - Get custom form sections
- `/form-fields` - Get custom form fields

### Push Notifications
Push notifications are managed via the Pioneer Athletic Center backend API.

API Base URL: `https://www.pioneerathleticcenter.com`

Endpoints (require X-API-Key header):
- `POST /api/push-tokens` - Register device push token with preferences
- `PUT /api/push-tokens/:token/preferences` - Update notification preferences
- `DELETE /api/push-tokens/:token` - Unregister device token

The mobile app automatically:
- Registers push tokens when users enable notifications
- Syncs preference changes (class reminders, announcements, events, promotions) with the backend
- Includes device platform (ios/android/web) and device ID

### Team Portal API
Base URL: `https://www.pioneerathleticcenter.com/api/team-app`

Authentication:
- Requires X-API-Key header (EXPO_PUBLIC_TEAM_API_KEY env var)
- JWT Bearer token for authenticated requests (stored in expo-secure-store)

Endpoints:
- `POST /auth/register` - Register new team member
- `POST /auth/login` - Login and get JWT token
- `GET /me` - Get current member profile, groups, and notification preferences
- `PATCH /me` - Update profile
- `GET /my-athletes` - Get member's athletes
- `GET /groups` - List access groups
- `GET /announcements` - List announcements (supports search, groupId filters)
- `GET /announcements/:id` - Get announcement detail
- `GET /announcements/:id/comments` - Get announcement comments
- `POST /announcements/:id/comments` - Add comment
- `GET /events` - List events (supports upcoming, past filters)
- `GET /events/:id` - Get event detail with RSVP status
- `POST /events/:id/rsvp` - RSVP for athlete

## State Management

### App Store (Zustand)
- `favoriteClasses`: Saved classes with classId, className, programName
- `notificationSettings`: Push notification preferences
- `pushToken`: Expo push notification token
- `dismissedAnnouncements`: Hidden announcements

### Team Auth Store (Zustand + expo-secure-store)
- `isAuthenticated`: Whether user is logged in to Team Portal
- `member`: Current team member profile
- `athletes`: Member's athletes for RSVP selection
- `groups`: Access groups the member belongs to
- `notificationPreferences`: Team notification settings
- JWT token stored securely in expo-secure-store (not AsyncStorage)

### Query Cache (React Query)
- 5-minute stale time for fresh data
- 24-hour garbage collection time for offline access
- Persisted to AsyncStorage on app background

## Recent Changes (Phase 2 Implementation)

### December 1, 2025
- Added smart hours display on HomeScreen showing today's hours and open/closed status
- Hours card shows green "Open until X" when open, yellow "Opens at X" when closed but opening later, or gray "Closed" 
- Tapping hours card navigates to full Hours screen
- Uses footer-settings API for real-time business hours data
- Added age bracket filters to ProgramDetailScreen for programs with multiple age groups (e.g., Shining Stars, Ninja)
- Age filter pills appear as horizontal scrollable chips below "Available Classes" header
- Filters dynamically generated from class min_age/max_age data from API
- Classes without age data are included when "All Ages" filter is selected
- Added custom cartwheel icon for Classes quick action button on HomeScreen
- Added emergency/closure banner at top of HomeScreen for urgent facility announcements
- Emergency banner shows red background with alert icon when announcement type is "emergency" or "closure"
- Regular announcements display separately below emergency banner in Pioneer Blue
- Reduced HomeScreen top padding from 24px to 8px for tighter layout
- Redesigned ProgramDetailScreen class layout: Each day now has its own card stacked vertically
- Classes for each day are displayed in a horizontal swipeable carousel within the day card
- Days are displayed in proper order (Monday through Sunday)
- Added time format setting (12-hour or 24-hour) with toggle in More > Appearance
- Times default to 12-hour format (e.g., "4:15 PM" instead of "16:15")
- Time format preference persisted to AsyncStorage
- Fixed EventsScreen to show months in chronological order (earliest first)
- Implemented functional calendar view toggle for Events
- Refactored favorites system from program/camp level to individual class level
- Added heart icon to each class card in ProgramDetailScreen for favoriting classes
- Updated FavoritesScreen to display class cards with openings, schedule, and pricing details
- Removed old FavoriteButton component (no longer needed)
- Removed LEO AI chat button (FAB) from the app

### November 30, 2025
- Updated header to match website style with Pioneer Blue (#0297db) background and PAC logo
- Created FavoritesScreen with empty state and saved items display
- Implemented NotificationSettingsScreen with expo-notifications
- Built ParentPortalScreen with quick access to Jackrabbit features
- Set up offline caching with queryPersister service with timestamps and automatic stale data refetch
- Added OfflineBanner component for network status awareness
- Enhanced MenuListItem with rightContent prop for badges
- Updated appStore with notification settings and push token persistence
- Made favorites add/remove operations idempotent to prevent duplicates
- Added robust error handling for notification permission requests and device settings navigation

## Development Rules

### Date Handling (CRITICAL)
**NEVER use `new Date(dateString)` for API date strings like "2025-12-24".**

JavaScript interprets "YYYY-MM-DD" as midnight UTC, which becomes the previous day in US timezones. Always use the utilities in `utils/date.ts`:

```typescript
import { parseLocalDate, formatDate, formatTimeRange, isMultiDayEvent } from "@/utils/date";

// Parse API dates correctly
const date = parseLocalDate(event.startDate);  // Correct: local date
// NOT: new Date(event.startDate)              // Wrong: UTC interpretation

// Format for display
formatDate(event.startDate, "long");           // "Wednesday, December 24, 2025"
formatTimeRange(event.startTime, event.endTime); // "5:30 PM - 9:00 PM"
isMultiDayEvent(event.startDate, event.endDate); // true/false
```

Available utilities:
- `parseLocalDate(dateString)` - Parse "YYYY-MM-DD" as local date
- `formatDate(dateString, format)` - Format date (short/medium/long)
- `formatTime(timeString)` - Format "HH:MM" to "5:30 PM"
- `formatTimeRange(start, end)` - Format time range
- `getMonthAbbrev(dateString)` - Get "DEC" from date
- `getDayOfMonth(dateString)` - Get day number
- `isMultiDayEvent(start, end)` - Check if spans multiple days
- `getTodayMidnight()` - Get today at 00:00 for comparisons
- `isUpcoming(dateString)` - Check if date is today or future
- `getMonthYearKey(dateString)` - Get "December 2025" for grouping

## Development Notes

### Testing
- Use Expo Go for mobile testing (scan QR code)
- Web version available but may differ from native
- expo-notifications limited on web (expected behavior)

### Environment
- Dev server on port 8081
- Frontend binds to 0.0.0.0:5000
- Hot module reloading enabled

### Known Limitations
- Push notifications only work in Expo Go on mobile
- Background location requires development build
- Some native features show web fallback messages
