import React, { useState, useMemo, useCallback } from "react";
import { View, StyleSheet, Pressable, RefreshControl, ScrollView } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";

import { ScreenFlatList } from "@/components/ScreenFlatList";
import { ScreenScrollView } from "@/components/ScreenScrollView";
import { EventCard } from "@/components/EventCard";
import { Card } from "@/components/Card";
import { ListItemSkeleton } from "@/components/SkeletonLoader";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { useEvents } from "@/hooks/useApi";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { EventsStackParamList } from "@/navigation/EventsStackNavigator";
import type { Event } from "@/types/api";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const parseLocalDate = (dateString: string) => {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(year, month - 1, day);
};

type EventsScreenProps = {
  navigation: NativeStackNavigationProp<EventsStackParamList, "Events">;
};

type ViewMode = "list" | "calendar";

interface MonthGroup {
  month: string;
  events: Event[];
}

export default function EventsScreen({ navigation }: EventsScreenProps) {
  const { theme, isDark } = useTheme();
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [refreshing, setRefreshing] = useState(false);
  const [calendarDate, setCalendarDate] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const { data: events, isLoading, refetch, error } = useEvents();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, []);

  const sortedEvents = useMemo(() => {
    if (!events) return [];
    return [...events].sort((a, b) => 
      parseLocalDate(a.startDate).getTime() - parseLocalDate(b.startDate).getTime()
    );
  }, [events]);

  const upcomingEvents = useMemo(() => {
    if (!sortedEvents.length) return [];
    
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    
    const upcoming: Event[] = [];
    let mostRecentPastEventThisMonth: Event | null = null;
    
    sortedEvents.forEach((event) => {
      const eventDate = parseLocalDate(event.startDate);
      const eventDay = new Date(eventDate.getFullYear(), eventDate.getMonth(), eventDate.getDate());
      
      if (eventDay >= today) {
        upcoming.push(event);
      } else if (
        eventDate.getMonth() === currentMonth && 
        eventDate.getFullYear() === currentYear
      ) {
        mostRecentPastEventThisMonth = event;
      }
    });
    
    if (mostRecentPastEventThisMonth && !upcoming.some(e => e.id === mostRecentPastEventThisMonth!.id)) {
      return [mostRecentPastEventThisMonth, ...upcoming];
    }
    
    return upcoming;
  }, [sortedEvents]);

  const groupedEvents = useMemo(() => {
    if (!upcomingEvents.length) return [];
    
    const groups: { [key: string]: { date: Date; events: Event[] } } = {};
    
    upcomingEvents.forEach((event) => {
      const date = parseLocalDate(event.startDate);
      const monthKey = date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
      
      if (!groups[monthKey]) {
        groups[monthKey] = { date: new Date(date.getFullYear(), date.getMonth(), 1), events: [] };
      }
      groups[monthKey].events.push(event);
    });
    
    return Object.entries(groups)
      .sort((a, b) => a[1].date.getTime() - b[1].date.getTime())
      .map(([month, data]) => ({
        month,
        events: data.events,
      }));
  }, [upcomingEvents]);

  const calendarEvents = useMemo(() => {
    if (!sortedEvents.length) return {};
    
    const calendar: { [dateKey: string]: Event[] } = {};
    sortedEvents.forEach((event) => {
      const dateKey = event.startDate;
      if (!calendar[dateKey]) {
        calendar[dateKey] = [];
      }
      calendar[dateKey].push(event);
    });
    return calendar;
  }, [sortedEvents]);

  const calendarGrid = useMemo(() => {
    const { year, month } = calendarDate;
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startDayOfWeek = firstDay.getDay();
    
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    
    const grid: { day: number; isCurrentMonth: boolean }[] = [];
    
    for (let i = startDayOfWeek - 1; i >= 0; i--) {
      grid.push({ day: prevMonthLastDay - i, isCurrentMonth: false });
    }
    
    for (let i = 1; i <= daysInMonth; i++) {
      grid.push({ day: i, isCurrentMonth: true });
    }
    
    let nextMonthDay = 1;
    while (grid.length % 7 !== 0) {
      grid.push({ day: nextMonthDay++, isCurrentMonth: false });
    }
    
    return grid;
  }, [calendarDate]);

  const calendarMonthLabel = useMemo(() => {
    const date = new Date(calendarDate.year, calendarDate.month, 1);
    return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  }, [calendarDate]);

  const navigateCalendar = (direction: "prev" | "next") => {
    setCalendarDate((prev) => {
      if (direction === "prev") {
        return prev.month === 0
          ? { year: prev.year - 1, month: 11 }
          : { year: prev.year, month: prev.month - 1 };
      } else {
        return prev.month === 11
          ? { year: prev.year + 1, month: 0 }
          : { year: prev.year, month: prev.month + 1 };
      }
    });
    setSelectedDate(null);
  };

  const getDateKey = (day: number) => {
    const { year, month } = calendarDate;
    const m = String(month + 1).padStart(2, "0");
    const d = String(day).padStart(2, "0");
    return `${year}-${m}-${d}`;
  };

  const selectedDateEvents = useMemo(() => {
    if (!selectedDate || !calendarEvents[selectedDate]) return [];
    return calendarEvents[selectedDate];
  }, [selectedDate, calendarEvents]);

  const handleEventPress = (event: Event) => {
    navigation.navigate("EventDetail", { 
      eventId: event.id, 
      eventTitle: event.title,
      event 
    });
  };

  const renderHeader = () => (
    <View style={styles.header}>
      <ThemedText type="body" secondary>
        {upcomingEvents.length} upcoming events
      </ThemedText>
      <View style={styles.viewToggle}>
        <Pressable
          onPress={() => setViewMode("list")}
          style={[
            styles.toggleButton,
            viewMode === "list" && { backgroundColor: theme.primary },
          ]}
          accessibilityLabel="List view"
          accessibilityRole="button"
          accessibilityState={{ selected: viewMode === "list" }}
        >
          <Feather
            name="list"
            size={18}
            color={viewMode === "list" ? "#FFFFFF" : theme.textSecondary}
          />
        </Pressable>
        <Pressable
          onPress={() => setViewMode("calendar")}
          style={[
            styles.toggleButton,
            viewMode === "calendar" && { backgroundColor: theme.primary },
          ]}
          accessibilityLabel="Calendar view"
          accessibilityRole="button"
          accessibilityState={{ selected: viewMode === "calendar" }}
        >
          <Feather
            name="calendar"
            size={18}
            color={viewMode === "calendar" ? "#FFFFFF" : theme.textSecondary}
          />
        </Pressable>
      </View>
    </View>
  );

  const renderMonthHeader = (month: string) => (
    <View style={styles.monthHeader}>
      <ThemedText type="h4">{month}</ThemedText>
    </View>
  );

  const renderItem = ({ item }: { item: MonthGroup }) => (
    <View style={styles.monthGroup}>
      {renderMonthHeader(item.month)}
      {item.events.map((event) => (
        <View key={event.id} style={styles.eventContainer}>
          <EventCard
            event={event}
            onPress={() => handleEventPress(event)}
          />
        </View>
      ))}
    </View>
  );

  if (error && !isLoading) {
    return (
      <ScreenFlatList
        data={[]}
        renderItem={() => null}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={<ErrorState onRetry={onRefresh} />}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
        }
      />
    );
  }

  if (isLoading) {
    return (
      <ScreenFlatList
        data={[1, 2, 3, 4]}
        renderItem={() => <ListItemSkeleton />}
        keyExtractor={(item) => String(item)}
        ListHeaderComponent={renderHeader}
      />
    );
  }

  if (viewMode === "calendar") {
    return (
      <ScreenScrollView
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
        }
      >
        {renderHeader()}
        
        <Card style={styles.calendarCard}>
          <View style={styles.calendarHeader}>
            <Pressable 
              onPress={() => navigateCalendar("prev")} 
              style={styles.calendarNavButton}
              accessibilityLabel="Previous month"
            >
              <Feather name="chevron-left" size={24} color={theme.text} />
            </Pressable>
            <ThemedText type="h4" style={styles.calendarTitle}>
              {calendarMonthLabel}
            </ThemedText>
            <Pressable 
              onPress={() => navigateCalendar("next")} 
              style={styles.calendarNavButton}
              accessibilityLabel="Next month"
            >
              <Feather name="chevron-right" size={24} color={theme.text} />
            </Pressable>
          </View>

          <View style={styles.weekdayRow}>
            {WEEKDAYS.map((day) => (
              <View key={day} style={styles.weekdayCell}>
                <ThemedText secondary style={styles.weekdayText}>{day}</ThemedText>
              </View>
            ))}
          </View>

          <View style={styles.calendarGrid}>
            {calendarGrid.map((cell, index) => {
              const dateKey = cell.isCurrentMonth ? getDateKey(cell.day) : null;
              const hasEvents = dateKey ? calendarEvents[dateKey]?.length > 0 : false;
              const isSelected = dateKey === selectedDate;
              
              return (
                <Pressable
                  key={index}
                  style={[
                    styles.dayCell,
                    isSelected && { backgroundColor: theme.primary },
                  ]}
                  onPress={() => {
                    if (cell.isCurrentMonth && dateKey) {
                      setSelectedDate(isSelected ? null : dateKey);
                    }
                  }}
                  disabled={!cell.isCurrentMonth}
                >
                  <ThemedText 
                    style={[
                      styles.dayText,
                      !cell.isCurrentMonth && styles.adjacentMonthDay,
                      isSelected && { color: "#FFFFFF" },
                    ]}
                  >
                    {cell.day}
                  </ThemedText>
                  {hasEvents ? (
                    <View 
                      style={[
                        styles.eventDot,
                        { backgroundColor: isSelected ? "#FFFFFF" : theme.primary },
                      ]} 
                    />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </Card>

        {selectedDate ? (
          <View style={styles.selectedDateEvents}>
            <ThemedText type="h4" style={styles.selectedDateTitle}>
              {new Date(selectedDate + "T12:00:00").toLocaleDateString("en-US", { 
                weekday: "long", 
                month: "long", 
                day: "numeric" 
              })}
            </ThemedText>
            {selectedDateEvents.length > 0 ? (
              selectedDateEvents.map((event) => (
                <View key={event.id} style={styles.eventContainer}>
                  <EventCard
                    event={event}
                    onPress={() => handleEventPress(event)}
                  />
                </View>
              ))
            ) : (
              <ThemedText secondary style={styles.noEventsText}>
                No events on this date
              </ThemedText>
            )}
          </View>
        ) : (
          <View style={styles.calendarHint}>
            <ThemedText secondary style={styles.hintText}>
              Tap a date to see events
            </ThemedText>
          </View>
        )}
      </ScreenScrollView>
    );
  }

  return (
    <ScreenFlatList
      data={groupedEvents}
      renderItem={renderItem}
      keyExtractor={(item) => item.month}
      ListHeaderComponent={renderHeader}
      ListEmptyComponent={
        <EmptyState
          icon="calendar"
          title="No upcoming events"
          message="Check back soon for new events and activities."
        />
      }
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
      }
    />
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  viewToggle: {
    flexDirection: "row",
    borderRadius: BorderRadius.sm,
    overflow: "hidden",
  },
  toggleButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  monthGroup: {
    marginBottom: Spacing.lg,
  },
  monthHeader: {
    marginBottom: Spacing.md,
  },
  eventContainer: {
    marginBottom: Spacing.md,
  },
  calendarCard: {
    marginBottom: Spacing.lg,
  },
  calendarHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  calendarNavButton: {
    padding: Spacing.sm,
  },
  calendarTitle: {
    textAlign: "center",
  },
  weekdayRow: {
    flexDirection: "row",
    marginBottom: Spacing.sm,
  },
  weekdayCell: {
    flex: 1,
    alignItems: "center",
  },
  weekdayText: {
    fontSize: 12,
    fontWeight: "600",
  },
  calendarGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  dayCell: {
    width: "14.28%",
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: BorderRadius.sm,
  },
  dayText: {
    fontSize: 14,
    fontWeight: "500",
  },
  adjacentMonthDay: {
    color: "#AAAAAA",
  },
  eventDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 2,
  },
  selectedDateEvents: {
    marginTop: Spacing.md,
  },
  selectedDateTitle: {
    marginBottom: Spacing.md,
  },
  noEventsText: {
    textAlign: "center",
    paddingVertical: Spacing.lg,
  },
  calendarHint: {
    alignItems: "center",
    paddingVertical: Spacing.xl,
  },
  hintText: {
    fontSize: 14,
  },
});
