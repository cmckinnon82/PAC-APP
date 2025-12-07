# Pioneer Athletic Center Mobile App

## Overview
A cross-platform mobile application for Pioneer Athletic Center built with Expo React Native. The app allows users to browse programs, register for camps, view event calendars, and manage class-level favorites. It includes features like offline caching, push notifications, and a parent portal for account access. The app also supports a multi-step booking wizard for birthday parties and a secure Team Portal for competitive team families. The project aims to provide a comprehensive mobile experience for all Pioneer Athletic Center's offerings, enhancing user engagement and streamlining administrative processes.

## User Preferences
- **Date & Time Handling**: **IMPORTANT** - Before writing any code that involves dates or times, the agent MUST review `docs/date-time-guide.md`. This guide documents the correct patterns for parsing, formatting, and comparing dates. Key rules:
  - NEVER use `new Date(dateString)` for API date strings
  - ALWAYS use utilities from `utils/date.ts` (parseLocalDate, formatDate, isSameDay, etc.)
  - Use `isSameDay()` for date comparisons, not string equality
  - The API returns dates in multiple formats (midnight UTC, timed UTC, date-only)
- **No Emojis**: The application should not use emojis.

## Development Notes

### Expo Go Configuration
The app is configured for anonymous development to work with Expo Go on Replit:
- The `owner` and `extra.eas.projectId` fields were removed from `app.json` to allow anonymous connections
- This prevents the Expo login prompt from blocking Expo Go connections
- To connect: Use URL `exp://<REPLIT_DEV_DOMAIN>` or scan the QR code from Replit's mobile menu

## System Architecture

### Stack
- **Framework**: Expo React Native (SDK 54)
- **Navigation**: React Navigation 7+
- **State Management**: Zustand + React Query
- **Styling**: StyleSheet with iOS 26 liquid glass design
- **Storage**: AsyncStorage for persistence

### Core Features
- **Home Screen**: Announcements, featured programs, quick actions.
- **Programs & Camps**: Browse details and registration.
- **Events**: Calendar view of upcoming events.
- **Class-Level Favorites**: Users can save individual classes, viewing openings, schedules, and pricing.
- **Offline Caching**: React Query persistence with a 24-hour cache duration.
- **Push Notifications**: Configurable preferences via expo-notifications.
- **Parent Portal**: Quick access to the external Jackrabbit account for billing and paperwork.
- **Birthday Party Booking**: A multi-step wizard for package selection, availability checking, customization (guest count, add-ons), form submission, and review.
- **Team Portal**: A secure section requiring JWT authentication for competitive team families, with:
  - **Bottom Tab Navigation**: Home (dashboard), Competitions (combined events/meets list), Updates (announcements), Chat (messaging)
  - **Hamburger Drawer Menu**: Home, Updates, Athletes, Competitions, Chat, Documents, Logout
  - **Full Screens**: TeamHome (dashboard with Next Competition, Scratch Reminders, Upcoming Events), TeamMeetsScreen (combined events and competitions list showing all event types with color-coded badges), TeamMeetDetail (RSVP, schedule by level, door fee, location with directions, score entry), TeamMeetScores (enter apparatus scores), TeamChatList, TeamChatRoom, TeamAthletes (team directory), TeamDocuments, TeamAnnouncements
  - Isolated with its own error boundary, state management, and offline caching with cache cleared on logout

### Design Guidelines
- **Color Scheme**: Primary: #0297db (Pioneer Blue); Success: #28A745; Warning: #FFC107; Error: #DC3545; Info: #17A2B8.
- **Design Principles**: iOS 26 liquid glass interface, mobile-first responsive layout, dark mode support with border-based elevation, and safe area insets handled across all screens.

## External Dependencies

### Pioneer Athletic Center API
Base URL: `https://pioneerathleticcenter.com`
Endpoints for programs, camps, events, FAQs, Jackrabbit classes, and LEO AI chatbot.

### Parent Portal
Embedded WebView integration with Jackrabbit: `https://app.jackrabbitclass.com/jr3.0/ParentPortal/Login?orgId=507514`

### Birthday Party Booking API
Base URL: `https://parties.pioneerathleticcenter.com/wp-json/pab/v1`
Endpoints for packages, add-ons, availability checks, booking creation, and form settings.

### Push Notifications API
Base URL: `https://www.pioneerathleticcenter.com`
Endpoints for registering/unregistering device tokens and updating notification preferences. Requires `X-API-Key` header.

### Team Portal API
Base URL: `https://www.pioneerathleticcenter.com/api/team-app`
Authentication via `X-API-Key` header and JWT Bearer tokens.
Endpoints for user authentication (register/login), member profile management, announcements, events with RSVP, and group listings.

### Team Chat WebSocket
WebSocket URL: `wss://pioneerathleticcenter.com/ws/chat?token=JWT_TOKEN&roomId=ROOM_ID`
Real-time chat with the following features:
- **Connection Management**: Automatic disconnect on app background, reconnect on foreground
- **Reconnection**: Exponential backoff with max 10 attempts
- **Message Types**:
  - Incoming: `connected`, `new_message`, `reaction_updated`, `user_typing`, `message_deleted`, `message_edited`
  - Outgoing: `join_room`, `leave_room`, `send_message`, `typing`, `add_reaction`, `remove_reaction`
- **Fallback**: REST API endpoints used when WebSocket unavailable
- **Typing Indicators**: Throttled outgoing, TTL-based auto-expiry for incoming
- **Emoji Reactions**: Unicode emojis synced with web app (thumbs_up, heart, laugh, star_eyes, surprised, fire, party, clap)
- **Reaction Details**: Long-press on reaction badges shows modal with list of users who reacted (API returns `reactedBy` array with `memberId` and `name`)