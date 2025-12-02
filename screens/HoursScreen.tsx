import React, { useMemo } from "react";
import { View, StyleSheet, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { parseLocalDate, formatDate, getTodayMidnight } from "@/utils/date";

import { ScreenScrollView } from "@/components/ScreenScrollView";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { CardSkeleton } from "@/components/SkeletonLoader";
import { useTheme } from "@/hooks/useTheme";
import { useFooterSettings, useEvents } from "@/hooks/useApi";
import { Spacing } from "@/constants/theme";
import { useAppStore } from "@/stores/appStore";

export default function HoursScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation<any>();
  const { data: footerSettings, isLoading: hoursLoading } = useFooterSettings();
  const { data: events, isLoading: eventsLoading } = useEvents();

  const getDayName = (shortDay: string) => {
    const dayNames: Record<string, string> = {
      monday: "Monday",
      tuesday: "Tuesday",
      wednesday: "Wednesday",
      thursday: "Thursday",
      friday: "Friday",
      saturday: "Saturday",
      sunday: "Sunday",
    };
    return dayNames[shortDay] || shortDay;
  };

  const isToday = (day: string) => {
    const dayNames = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
    return dayNames[new Date().getDay()] === day;
  };

  const closureEvents = useMemo(() => {
    if (!events) return [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    return events.filter((event) => {
      const eventCategory = event.category?.toLowerCase() || "";
      const eventTitle = event.title?.toLowerCase() || "";
      const isClosure = eventCategory.includes("closure") || 
                        eventTitle.includes("closed") || 
                        eventTitle.includes("closure");
      
      if (!isClosure) return false;
      
      const startDate = new Date(event.startDate);
      startDate.setHours(0, 0, 0, 0);
      
      if (event.endDate) {
        const endDate = new Date(event.endDate);
        endDate.setHours(23, 59, 59, 999);
        return today >= startDate && today <= endDate;
      }
      
      return today.getTime() === startDate.getTime();
    });
  }, [events]);

  const isTodayClosed = closureEvents.length > 0;

  const upcomingClosures = useMemo(() => {
    if (!events) return [];
    const today = getTodayMidnight();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const closureKeywords = ["closure", "closing", "holiday", "closed"];
    
    return events
      .filter((event) => {
        const categoryLower = event.category?.toLowerCase() || "";
        const isClosure = closureKeywords.some(keyword => categoryLower.includes(keyword));
        if (!isClosure) return false;
        
        const eventDate = parseLocalDate(event.startDate);
        return eventDate >= tomorrow;
      })
      .sort((a, b) => {
        const dateA = parseLocalDate(a.startDate).getTime();
        const dateB = parseLocalDate(b.startDate).getTime();
        return dateA - dateB;
      })
      .slice(0, 5);
  }, [events]);

  const timeFormat = useAppStore((state) => state.timeFormat);
  
  const formatTimeForDisplay = (time: string): string => {
    if (!time) return time;
    const parts = time.split(":");
    if (parts.length < 2) return time;
    
    let hours = parseInt(parts[0], 10);
    const minutes = parts[1];
    
    if (timeFormat === "24h") {
      return `${hours.toString().padStart(2, "0")}:${minutes}`;
    }
    
    const period = hours >= 12 ? "PM" : "AM";
    if (hours === 0) hours = 12;
    else if (hours > 12) hours -= 12;
    return `${hours}:${minutes} ${period}`;
  };

  const currentStatus = useMemo(() => {
    if (isTodayClosed) {
      return {
        isOpen: false,
        statusText: "We're Closed",
        subText: closureEvents[0]?.title || "Special closure",
      };
    }

    if (!footerSettings?.businessHours) {
      return { isOpen: false, statusText: "Hours Unavailable", subText: "" };
    }

    const now = new Date();
    const dayNames = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
    const todayKey = dayNames[now.getDay()];
    const todayHours = footerSettings.businessHours[todayKey as keyof typeof footerSettings.businessHours] || [];

    if (!todayHours.length || todayHours[0]?.toUpperCase() === "CLOSED") {
      return { isOpen: false, statusText: "We're Closed", subText: "Closed today" };
    }

    if (todayHours[0]?.toUpperCase() === "EVENTS ONLY") {
      return { isOpen: false, statusText: "Events Only", subText: "Open for scheduled events" };
    }

    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    const parseTimeToMinutes = (timeStr: string): number => {
      const match = timeStr.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
      if (!match) return 0;
      let hours = parseInt(match[1], 10);
      const mins = parseInt(match[2], 10);
      const period = match[3]?.toUpperCase();
      if (period === "PM" && hours !== 12) hours += 12;
      if (period === "AM" && hours === 12) hours = 0;
      return hours * 60 + mins;
    };

    let isCurrentlyOpen = false;
    let nextCloseTime = "";
    let nextOpenTime = "";

    for (const slot of todayHours) {
      const parts = slot.split("-").map((p) => p.trim());
      if (parts.length !== 2) continue;

      const openMins = parseTimeToMinutes(parts[0]);
      const closeMins = parseTimeToMinutes(parts[1]);

      if (currentMinutes >= openMins && currentMinutes < closeMins) {
        isCurrentlyOpen = true;
        const closeMatch = parts[1].match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
        if (closeMatch) {
          nextCloseTime = formatTimeForDisplay(`${closeMatch[1]}:${closeMatch[2]}`);
          if (closeMatch[3]) {
            nextCloseTime = parts[1].trim();
          }
        }
        break;
      }

      if (currentMinutes < openMins && !nextOpenTime) {
        const openMatch = parts[0].match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
        if (openMatch) {
          nextOpenTime = formatTimeForDisplay(`${openMatch[1]}:${openMatch[2]}`);
          if (openMatch[3]) {
            nextOpenTime = parts[0].trim();
          }
        }
      }
    }

    if (isCurrentlyOpen) {
      return {
        isOpen: true,
        statusText: "We're Open",
        subText: `Until ${nextCloseTime}`,
      };
    } else if (nextOpenTime) {
      return {
        isOpen: false,
        statusText: "We're Closed",
        subText: `We open at ${nextOpenTime}`,
      };
    } else {
      return {
        isOpen: false,
        statusText: "We're Closed",
        subText: "Closed for today",
      };
    }
  }, [footerSettings, isTodayClosed, closureEvents, timeFormat]);

  const formatHours = (hoursArray: string[], day: string) => {
    if (!hoursArray || hoursArray.length === 0) {
      return "Closed";
    }
    
    if (isToday(day) && isTodayClosed) {
      return "Closed";
    }
    
    const firstEntry = hoursArray[0]?.toUpperCase() || "";
    if (firstEntry === "CLOSED" || firstEntry === "EVENTS ONLY") {
      return firstEntry === "EVENTS ONLY" ? "Events Only" : "Closed";
    }
    
    return hoursArray.join(", ");
  };

  const isLoading = hoursLoading || eventsLoading;

  if (isLoading) {
    return (
      <ScreenScrollView>
        <CardSkeleton />
        <CardSkeleton />
      </ScreenScrollView>
    );
  }

  const hours = footerSettings?.businessHours;
  const days = hours
    ? [
        { key: "monday", hours: hours.monday || [] },
        { key: "tuesday", hours: hours.tuesday || [] },
        { key: "wednesday", hours: hours.wednesday || [] },
        { key: "thursday", hours: hours.thursday || [] },
        { key: "friday", hours: hours.friday || [] },
        { key: "saturday", hours: hours.saturday || [] },
        { key: "sunday", hours: hours.sunday || [] },
      ]
    : [];

  return (
    <ScreenScrollView>
      <View style={[
        styles.statusBanner,
        { backgroundColor: currentStatus.isOpen ? "#0297db" : "#DC3545" }
      ]}>
        <View style={styles.statusDot} />
        <View style={styles.statusTextContainer}>
          <ThemedText style={styles.statusMainText}>
            {currentStatus.statusText}
          </ThemedText>
          {currentStatus.subText ? (
            <ThemedText style={styles.statusSubText}>
              {currentStatus.subText}
            </ThemedText>
          ) : null}
        </View>
      </View>

      <View style={styles.header}>
        <Feather name="clock" size={24} color={theme.primary} />
        <ThemedText type="h3" style={styles.headerTitle}>
          Business Hours
        </ThemedText>
      </View>

      {isTodayClosed && closureEvents[0] ? (
        <Card style={[styles.closureCard, { borderColor: theme.error }]}>
          <View style={styles.closureRow}>
            <Feather name="alert-circle" size={20} color={theme.error} />
            <View style={styles.closureContent}>
              <ThemedText style={[styles.closureTitle, { color: theme.error }]}>
                Closed Today
              </ThemedText>
              <ThemedText secondary style={styles.closureReason}>
                {closureEvents[0].title}
              </ThemedText>
            </View>
          </View>
        </Card>
      ) : null}

      <Card style={styles.hoursCard}>
        {days.map((day, index) => {
          const displayHours = formatHours(day.hours, day.key);
          const isClosed = displayHours === "Closed" || displayHours === "Events Only";
          const isHighlighted = isToday(day.key);
          
          return (
            <View key={day.key}>
              <View
                style={[
                  styles.hourRow,
                  isHighlighted && { backgroundColor: theme.primary + "15" },
                ]}
              >
                <View style={styles.dayContainer}>
                  <ThemedText
                    style={[
                      styles.dayText,
                      isHighlighted && { color: theme.primary, fontWeight: "600" },
                    ]}
                  >
                    {getDayName(day.key)}
                  </ThemedText>
                  {isHighlighted ? (
                    <View style={[styles.todayBadge, { backgroundColor: theme.primary }]}>
                      <ThemedText style={styles.todayText}>Today</ThemedText>
                    </View>
                  ) : null}
                </View>
                <View style={styles.hoursContainer}>
                  {day.hours.length > 1 && !isClosed ? (
                    day.hours.map((timeSlot, i) => (
                      <ThemedText key={i} style={styles.hoursText}>
                        {timeSlot}
                      </ThemedText>
                    ))
                  ) : (
                    <ThemedText
                      style={[
                        styles.hoursText,
                        isClosed && { color: theme.textSecondary },
                      ]}
                    >
                      {displayHours}
                    </ThemedText>
                  )}
                </View>
              </View>
              {index < days.length - 1 ? (
                <View style={[styles.divider, { backgroundColor: theme.border }]} />
              ) : null}
            </View>
          );
        })}
      </Card>

      <Card style={styles.noteCard}>
        <View style={styles.noteRow}>
          <Feather name="info" size={18} color={theme.primary} />
          <ThemedText secondary style={styles.noteText}>
            Hours may vary during holidays and special events. Please call ahead to confirm.
          </ThemedText>
        </View>
      </Card>

      {upcomingClosures.length > 0 ? (
        <>
          <View style={styles.header}>
            <Feather name="calendar" size={24} color={theme.primary} />
            <ThemedText type="h3" style={styles.headerTitle}>
              Upcoming Closures
            </ThemedText>
          </View>
          <Card style={styles.closuresCard}>
            {upcomingClosures.map((event, index) => (
              <View key={event.id}>
                <Pressable
                  style={({ pressed }) => [
                    styles.closureItem,
                    { opacity: pressed ? 0.7 : 1 },
                  ]}
                  onPress={() => navigation.navigate("EventsTab", {
                    screen: "EventDetail",
                    params: {
                      eventId: String(event.id),
                      eventTitle: event.title,
                    },
                  })}
                >
                  <View style={styles.closureDateBox}>
                    <ThemedText style={[styles.closureDateMonth, { color: theme.primary }]}>
                      {formatDate(event.startDate, "short").split(" ")[0].toUpperCase()}
                    </ThemedText>
                    <ThemedText style={styles.closureDateDay}>
                      {new Date(event.startDate + "T12:00:00").getDate()}
                    </ThemedText>
                  </View>
                  <View style={styles.closureDetails}>
                    <ThemedText style={styles.closureEventTitle} numberOfLines={1}>
                      {event.title}
                    </ThemedText>
                    <ThemedText secondary style={styles.closureEventDate}>
                      {formatDate(event.startDate, "medium")}
                      {event.endDate && event.endDate !== event.startDate 
                        ? ` - ${formatDate(event.endDate, "medium")}`
                        : ""}
                    </ThemedText>
                  </View>
                  <Feather name="chevron-right" size={18} color={theme.textSecondary} />
                </Pressable>
                {index < upcomingClosures.length - 1 ? (
                  <View style={[styles.divider, { backgroundColor: theme.border }]} />
                ) : null}
              </View>
            ))}
          </Card>
        </>
      ) : null}
    </ScreenScrollView>
  );
}

const styles = StyleSheet.create({
  statusBanner: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.xl,
    borderRadius: 16,
    marginBottom: Spacing.xl,
  },
  statusDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: "#FFFFFF",
    marginRight: Spacing.md,
  },
  statusTextContainer: {
    flex: 1,
  },
  statusMainText: {
    fontSize: 24,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  statusSubText: {
    fontSize: 16,
    color: "rgba(255, 255, 255, 0.9)",
    marginTop: 2,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  headerTitle: {
    marginBottom: 0,
  },
  closureCard: {
    marginBottom: Spacing.lg,
    borderWidth: 1,
  },
  closureRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.md,
  },
  closureContent: {
    flex: 1,
  },
  closureTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: Spacing.xs,
  },
  closureReason: {
    fontSize: 14,
  },
  hoursCard: {
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  hourRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  dayContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    minWidth: 120,
  },
  dayText: {
    fontSize: 16,
  },
  todayBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: 4,
  },
  todayText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "600",
  },
  hoursContainer: {
    alignItems: "flex-end",
    flex: 1,
  },
  hoursText: {
    fontSize: 15,
    textAlign: "right",
  },
  divider: {
    height: 1,
    marginLeft: Spacing.lg,
  },
  noteCard: {
    marginBottom: Spacing.xl,
  },
  noteRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.md,
    padding: Spacing.md,
  },
  noteText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  closuresCard: {
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  closureItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    gap: Spacing.md,
  },
  closureDateBox: {
    width: 50,
    alignItems: "center",
  },
  closureDateMonth: {
    fontSize: 12,
    fontWeight: "600",
  },
  closureDateDay: {
    fontSize: 22,
    fontWeight: "700",
  },
  closureDetails: {
    flex: 1,
    gap: 2,
  },
  closureEventTitle: {
    fontSize: 15,
    fontWeight: "600",
  },
  closureEventDate: {
    fontSize: 13,
  },
});
