# Pioneer Athletic Center Mobile App - Design Guidelines

## Core Architecture

### Authentication
- **JWT-based** with Apple Sign-In (iOS), Google Sign-In (Android), email/password fallback
- **Guest browsing** allowed (no registration)
- **Account Management** (More tab): Profile, family management, notifications, logout, delete account (double confirmation)
- **Login UI**: Pioneer Blue (#0297db) hero, privacy/terms links

### Navigation
**Bottom Tabs** (5): Home | Programs | Camps | Events | More  
**Floating Element**: LEO AI Chat (bottom-right, above tabs)  
**Deep Linking**: `pioneerathletic://welcome/{token}` for personalized pages

## Screen Layouts

### Home
- **Header**: Transparent, centered logo, notification bell (right)
- **Content**: Announcement bar (dismissible, gradient) → Featured carousel → Upcoming events (max 3) → Quick actions (4-grid)
- **Insets**: Top: `insets.top + 24px`, Bottom: `tabBarHeight + 24px`

### Programs & Camps
- **Header**: Search icon (right)
- **Content**: Filter chips (horizontal) → FlatList of cards
- **Program Cards**: Image, title, age, price, availability badge
- **Camp Cards**: Multi-day pricing, daily availability (Mon-Fri), session dates
- **Empty State**: "No matches" + reset button

### Program/Camp Detail
- **Modal**: Transparent header (back, share)
- **Content**: Hero image (240px) → Title/badges → Description → Schedule cards (days, time, availability, price, register button)
- **Floating CTA**: "Register" button appears on scroll (shadow: `offset {0,2}, opacity 0.10, radius 2`)
- **Insets**: Top: `headerHeight + 24px`, Bottom: `insets.bottom + 24px`

### Events Calendar
- **Toggle**: Calendar/List view (header right)
- **Calendar**: Monthly with event dots
- **List**: FlatList grouped by month

### Event Detail
- **Modal**: Add to calendar icon (right)
- **Content**: Title, date/time, location, description, multi-day indicator

### More Tab
- **Sections**: Account card (if logged in) → Menu (FAQ, Contact, Registrations, Settings, About) → Sign Out
- **Components**: Avatar, chevron list items

### FAQ
- **Header**: Search icon (right)
- **Content**: Category chips → Accordion list

### Contact
- **Form**: Inquiry picker, name/email/phone, textarea, submit button
- **Header**: Cancel (left)

### LEO AI Chat
- **Full-screen modal**: Custom header ("LEO Assistant", close right)
- **Content**: Inverted FlatList → Fixed input bar (text field + send)
- **Interaction**: SSE streaming, auto-scroll, typing indicator
- **Insets**: Top/Bottom: `insets + 12px`

### Welcome Page (Deep Link)
- **Transparent header**: Close (right)
- **Content**: Personalized greeting → Schedule cards → Paperwork links → Line-up info

## Design System

### Colors
| Element | Light | Dark |
|---------|-------|------|
| Primary | #0297db | #0297db |
| Background | #FFFFFF | #000000 |
| Secondary BG | #F5F5F5 | #1A1A1A |
| Text Primary | #000000 | #FFFFFF |
| Text Secondary | #666666 | #999999 |
| Success | #10B981 | #10B981 |
| Warning | #F59E0B | #F59E0B |
| Error | #EF4444 | #EF4444 |
| Info | #3B82F6 | #3B82F6 |

**Gradients**:
- Hero: `180deg, #000 0%, #0297db 50%, #000 100%`
- Card overlay: `180deg, transparent 0%, rgba(0,0,0,0.7) 100%`

### Typography
- **H1**: 28px bold | **H2**: 24px semibold | **H3**: 20px semibold
- **Body**: 16px regular (min) | **Caption**: 14px regular | **Button**: 16px semibold
- **Font**: System (SF Pro iOS, Roboto Android)

### Spacing
`xs:4 | sm:8 | md:12 | lg:16 | xl:24 | 2xl:32` (px)

### Components

**Cards**:
- Border radius: 12px
- Light: elevation shadow | Dark: 1px border `rgba(255,255,255,0.1)`

**Buttons**:
- **Primary**: #0297db bg, white text, 48px height, 8px radius
- **Secondary**: Transparent bg, #0297db border/text
- **Ghost**: Transparent, text only
- **Press**: Opacity 0.7

**FAB (LEO)**:
- 56x56px, 28px radius, #0297db bg, white icon
- Position: 16px from bottom-right, above tabs
- Shadow: `offset {0,2}, opacity 0.10, radius 2`

**States**:
- **Loading**: Skeleton shimmer (Pioneer Blue spinner)
- **Error**: Alert-circle icon + message + retry button
- **Empty**: Icon + message + action button

### Icons (Feather)
`home | grid | sun | calendar | menu | message-circle | search | filter | settings | alert-circle`

### Required Assets
1. **Logo** (SVG): Full color, white, icon-only
2. **Category Images** (JPG/PNG 800x600): Gymnastics, Ninja, Dance, Sports, Camps, Events, Parties, Homeschool
3. **Avatar** (PNG 256x256): Athletic-themed default

## Accessibility (WCAG 2.1 AA)
- **Touch targets**: Min 44x44pt
- **Contrast**: ≥4.5:1 text ratio
- **Labels**: ARIA on all icon buttons
- **Hierarchy**: Proper heading structure
- **Support**: System text sizing, screen readers (loading/error announcements), keyboard navigation
- **Forms**: Associated labels for all inputs

## Critical Rules
✅ **DO**: Use pull-to-refresh on Home, Programs, Camps, Events, FAQ  
✅ **DO**: Display real-time availability with color-coded badges  
✅ **DO**: Support dark mode with distinct borders (not shadows)  
✅ **DO**: Include family discount notes on pricing  
✅ **DO**: Use confirmation alerts for logout/delete  
❌ **DON'T**: Use shadows in dark mode (use borders)  
❌ **DON'T**: Allow account deletion without double confirmation  
❌ **DON'T**: Let floating LEO button overlap tab navigation  
❌ **DON'T**: Auto-register users (require SSO or email/password)