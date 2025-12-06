# Date & Time Handling Guide

This guide documents how dates and times are handled in the Pioneer Athletic Center mobile app.

## API Date Formats

The Team Portal API may return dates in several formats:

| Format | Example | Description |
|--------|---------|-------------|
| Date only | `2025-12-05` | Pure date string, no time component |
| Midnight UTC | `2025-12-05T00:00:00Z` | All-day event, stored as midnight UTC |
| Timed UTC | `2025-12-13T23:00:00Z` | Event with specific time, stored as UTC |
| ISO with offset | `2025-12-13T18:00:00-05:00` | Event with timezone offset |

## The Timezone Problem

When JavaScript parses UTC dates using `new Date()`, it converts to local time. This causes issues:

```javascript
// BAD: Midnight UTC becomes previous day in US timezones
new Date("2025-12-05T00:00:00Z")
// In EST (UTC-5): December 4, 2025 at 7:00 PM

// BAD: Simple date strings are parsed as UTC midnight
new Date("2025-12-05")
// In EST (UTC-5): December 4, 2025 at 7:00 PM
```

## Solution: Use Date Utilities

Always import and use the utilities from `@/utils/date`:

```typescript
import { 
  parseLocalDate, 
  formatDate, 
  getDayOfMonth, 
  getMonthAbbrev,
  isSameDay,
  formatTime,
  formatTimeRange 
} from "@/utils/date";
```

### parseLocalDate(dateString)

Parses any API date string as a local Date object:

```typescript
// All of these return December 5, 2025 at midnight local time
parseLocalDate("2025-12-05");
parseLocalDate("2025-12-05T00:00:00Z");
parseLocalDate("2025-12-05T18:00:00");
```

**How it works:**
1. Midnight UTC strings (`T00:00:00Z`) → Extracts date portion directly
2. Timed UTC strings (e.g., `T23:00:00Z`) → Converts to local timezone
3. Non-UTC strings → Extracts date portion before "T"

### formatDate(dateString, format)

Formats a date string for display:

```typescript
formatDate("2025-12-05", "short");  // "Dec 5"
formatDate("2025-12-05", "medium"); // "Fri, Dec 5"
formatDate("2025-12-05", "long");   // "Friday, December 5, 2025"
```

### getDayOfMonth(dateString) / getMonthAbbrev(dateString)

Extract specific parts for custom displays:

```typescript
getDayOfMonth("2025-12-05");  // 5
getMonthAbbrev("2025-12-05"); // "DEC"
```

### isSameDay(date1, date2)

Compares two date strings to check if they're the same calendar day:

```typescript
// Same day comparisons
isSameDay("2025-12-05", "2025-12-05T00:00:00Z");     // true
isSameDay("2025-12-05T18:00:00Z", "2025-12-05T21:00:00Z"); // true

// Different days
isSameDay("2025-12-05", "2025-12-06"); // false
```

**Use case:** Determining if an event spans multiple days:
```typescript
const isMultiDay = !isSameDay(event.startDate, event.endDate);
```

### formatTime(timeString) / formatTimeRange(start, end)

Format time strings from the API:

```typescript
formatTime("18:00");                    // "6:00 PM"
formatTime("09:30");                    // "9:30 AM"
formatTimeRange("18:00", "21:00");      // "6:00 PM - 9:00 PM"
```

## Common Patterns

### Displaying Event Dates

```typescript
// Date badge showing day range
<View style={styles.dateBadge}>
  <Text>{getMonthAbbrev(event.startDate)}</Text>
  <Text>
    {getDayOfMonth(event.startDate)}
    {!isSameDay(event.startDate, event.endDate) 
      ? `-${getDayOfMonth(event.endDate)}` 
      : ""}
  </Text>
</View>

// Full date display
<Text>
  {formatDate(event.startDate, "medium")}
  {!isSameDay(event.startDate, event.endDate) 
    ? ` - ${formatDate(event.endDate, "short")}` 
    : ""}
</Text>
```

### Checking if Event is Upcoming

```typescript
import { isUpcoming } from "@/utils/date";

const upcomingEvents = events.filter(e => isUpcoming(e.startDate));
```

### Sorting by Date

```typescript
import { parseLocalDate } from "@/utils/date";

const sorted = events.sort((a, b) => 
  parseLocalDate(a.startDate).getTime() - parseLocalDate(b.startDate).getTime()
);
```

## NEVER Do This

```typescript
// WRONG: Direct Date constructor with API strings
new Date(event.startDate)

// WRONG: String comparison for same-day check
event.startDate !== event.endDate

// WRONG: Direct string extraction without normalization
event.startDate.split("T")[0]
```

## API Endpoint Date Expectations

| Endpoint | Field | Expected Format |
|----------|-------|-----------------|
| `/events` | startDate, endDate | ISO 8601 (may include time) |
| `/events` | scratchDate, rsvpDeadline | ISO 8601 with time |
| `/announcements` | publishDate | ISO 8601 |
| `/competitions` | levelSchedules.scheduleDate | YYYY-MM-DD |
| `/competitions` | sessionSchedules.scheduleDate | YYYY-MM-DD |

## Schedule Date Sorting

For multi-day competitions with schedules, sort by the raw date string:

```typescript
const dateKeys = Object.keys(schedulesByDate).sort((a, b) => {
  if (a === "Schedule") return 1;
  if (b === "Schedule") return -1;
  const dateA = schedulesByDate[a].rawDate;
  const dateB = schedulesByDate[b].rawDate;
  return dateA.localeCompare(dateB);
});
```

## Testing Date Handling

When testing, consider these scenarios:

1. **All-day events** - Dates stored as midnight UTC
2. **Evening events** - End time may be next day in UTC
3. **Multi-day events** - Start and end dates differ
4. **Single-day timed events** - Same date, different times
5. **Edge cases** - Events crossing midnight, timezone boundaries

## Summary

| Task | Use |
|------|-----|
| Parse API date | `parseLocalDate(dateString)` |
| Display formatted date | `formatDate(dateString, format)` |
| Get day number | `getDayOfMonth(dateString)` |
| Get month abbreviation | `getMonthAbbrev(dateString)` |
| Compare dates | `isSameDay(date1, date2)` |
| Check if multi-day | `!isSameDay(startDate, endDate)` |
| Format time | `formatTime(timeString)` |
| Format time range | `formatTimeRange(start, end)` |
