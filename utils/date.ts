/**
 * Date Utilities for Pioneer Athletic Center App
 * 
 * IMPORTANT: Always use these utilities instead of `new Date(dateString)` for API dates.
 * 
 * The Problem:
 * When JavaScript parses "2025-12-24" using `new Date()`, it interprets it as midnight UTC.
 * In US timezones (UTC-5 to UTC-8), this becomes the previous day (Dec 23 at 7pm EST).
 * 
 * The Solution:
 * Use `parseLocalDate()` which correctly parses "YYYY-MM-DD" as a local date.
 * 
 * Usage:
 *   import { parseLocalDate, formatDate, formatTime, formatTimeRange } from "@/utils/date";
 *   
 *   // Parse API date strings
 *   const date = parseLocalDate(event.startDate);
 *   
 *   // Format for display
 *   const dateStr = formatDate(event.startDate, "long"); // "Wednesday, December 24, 2025"
 *   const timeStr = formatTime("17:30"); // "5:30 PM"
 */

/**
 * Parses a date string as a local date (not UTC).
 * Handles multiple formats: "YYYY-MM-DD", "YYYY-MM-DDTHH:MM:SS", "YYYY-MM-DDTHH:MM:SSZ"
 * 
 * For UTC strings (ending in Z or with timezone offset), this properly converts
 * to local timezone before extracting the date.
 * 
 * ALWAYS use this instead of `new Date(dateString)` for API date strings.
 */
export function parseLocalDate(dateString: string): Date {
  // If the string ends with Z or has timezone offset, it's UTC - parse and convert to local
  if (dateString.endsWith("Z") || dateString.match(/[+-]\d{2}:\d{2}$/)) {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return new Date(NaN);
    // Return a new date with just the local date components (at midnight)
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }
  
  // Otherwise, extract the date part and parse as local
  const datePart = dateString.split("T")[0];
  const parts = datePart.split("-");
  if (parts.length >= 3) {
    const [year, month, day] = parts.map(Number);
    return new Date(year, month - 1, day);
  }
  return new Date(NaN);
}

/**
 * Formats a date string for display.
 * @param dateString - "YYYY-MM-DD" format from API
 * @param format - "short" (Dec 24), "medium" (Sat, Dec 24), "long" (Saturday, December 24, 2025)
 */
export function formatDate(
  dateString: string | null | undefined,
  format: "short" | "medium" | "long" = "medium"
): string {
  if (!dateString || typeof dateString !== "string") return "";
  try {
    const date = parseLocalDate(dateString);
    if (isNaN(date.getTime())) return "";
    
    switch (format) {
      case "short":
        return date.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        });
      case "medium":
        return date.toLocaleDateString("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
        });
      case "long":
        return date.toLocaleDateString("en-US", {
          weekday: "long",
          month: "long",
          day: "numeric",
          year: "numeric",
        });
    }
    return "";
  } catch {
    return "";
  }
}

/**
 * Gets the month abbreviation from a date string (e.g., "DEC").
 */
export function getMonthAbbrev(dateString: string | null | undefined): string {
  if (!dateString || typeof dateString !== "string") return "";
  try {
    const date = parseLocalDate(dateString);
    if (isNaN(date.getTime())) return "";
    return date.toLocaleDateString("en-US", { month: "short" }).toUpperCase();
  } catch {
    return "";
  }
}

/**
 * Gets the day of the month from a date string.
 */
export function getDayOfMonth(dateString: string | null | undefined): number | string {
  if (!dateString || typeof dateString !== "string") return "";
  try {
    const date = parseLocalDate(dateString);
    if (isNaN(date.getTime())) return "";
    return date.getDate();
  } catch {
    return "";
  }
}

/**
 * Formats a time string (HH:MM) for display.
 * @param timeString - "HH:MM" format (24-hour) from API
 * @returns Formatted time string like "5:30 PM"
 */
export function formatTime(timeString: string): string {
  if (!timeString) return "";
  const [hours, minutes] = timeString.split(":").map(Number);
  const date = new Date();
  date.setHours(hours, minutes);
  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

/**
 * Formats a time range for display.
 * @param startTime - "HH:MM" format (24-hour)
 * @param endTime - "HH:MM" format (24-hour)
 * @returns Formatted range like "5:30 PM - 9:00 PM" or just start time if same
 */
export function formatTimeRange(startTime?: string, endTime?: string): string {
  if (!startTime) return "";
  const startFormatted = formatTime(startTime);
  if (endTime && endTime !== startTime) {
    const endFormatted = formatTime(endTime);
    return `${startFormatted} - ${endFormatted}`;
  }
  return startFormatted;
}

/**
 * Formats a date range for display.
 * @param startDate - "YYYY-MM-DD" format
 * @param endDate - "YYYY-MM-DD" format (optional)
 * @returns Formatted range like "Dec 24 - Dec 26" or just start if same/no end
 */
export function formatDateRange(startDate: string, endDate?: string | null): string {
  const startFormatted = formatDate(startDate, "short");
  if (endDate && endDate !== startDate) {
    const endFormatted = formatDate(endDate, "short");
    return `${startFormatted} - ${endFormatted}`;
  }
  return startFormatted;
}

/**
 * Extracts just the date portion (YYYY-MM-DD) from a date string that may include time.
 * Handles formats like "2025-12-13", "2025-12-13T18:00:00", "2025-12-13T18:00:00Z"
 * 
 * IMPORTANT: This extracts the date string as-is before the "T". For UTC strings,
 * use getLocalDateString() to properly convert to local timezone first.
 */
export function extractDatePart(dateString: string | null | undefined): string {
  if (!dateString || typeof dateString !== "string") return "";
  return dateString.split("T")[0];
}

/**
 * Gets the local date string (YYYY-MM-DD) from any date string.
 * Properly handles UTC strings by converting to local timezone first.
 */
export function getLocalDateString(dateString: string | null | undefined): string {
  if (!dateString || typeof dateString !== "string") return "";
  
  // If the string ends with Z or has timezone offset, it's UTC - parse it properly
  if (dateString.endsWith("Z") || dateString.match(/[+-]\d{2}:\d{2}$/)) {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "";
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }
  
  // Otherwise, just extract the date part (it's already local)
  return dateString.split("T")[0];
}

/**
 * Checks if two date strings represent the same calendar day in local timezone.
 * Properly handles UTC timestamps by converting to local timezone first.
 */
export function isSameDay(date1: string | null | undefined, date2: string | null | undefined): boolean {
  if (!date1 || !date2) return !date1 && !date2;
  const d1 = getLocalDateString(date1);
  const d2 = getLocalDateString(date2);
  return d1 === d2;
}

/**
 * Checks if two dates span multiple days.
 */
export function isMultiDayEvent(startDate: string, endDate?: string | null): boolean {
  if (!endDate) return false;
  return !isSameDay(startDate, endDate);
}

/**
 * Gets today's date at midnight for comparison.
 */
export function getTodayMidnight(): Date {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return now;
}

/**
 * Checks if a date is today or in the future.
 */
export function isUpcoming(dateString: string): boolean {
  const date = parseLocalDate(dateString);
  const today = getTodayMidnight();
  return date >= today;
}

/**
 * Gets the month/year key for grouping (e.g., "December 2025").
 */
export function getMonthYearKey(dateString: string): string {
  const date = parseLocalDate(dateString);
  return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}
