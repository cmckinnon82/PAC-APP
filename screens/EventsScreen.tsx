import React, { useState, useMemo, useCallback } from "react";
import { View, StyleSheet, Pressable, RefreshControl } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";

import { ScreenFlatList } from "@/components/ScreenFlatList";
import { EventCard } from "@/components/EventCard";
import { ListItemSkeleton } from "@/components/SkeletonLoader";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { useEvents } from "@/hooks/useApi";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { EventsStackParamList } from "@/navigation/EventsStackNavigator";
import type { Event } from "@/types/api";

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

  const { data: events, isLoading, refetch, error } = useEvents();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, []);

  const groupedEvents = useMemo(() => {
    if (!events) return [];
    
    const groups: { [key: string]: Event[] } = {};
    
    events.forEach((event) => {
      const date = new Date(event.startDate);
      const monthKey = date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
      
      if (!groups[monthKey]) {
        groups[monthKey] = [];
      }
      groups[monthKey].push(event);
    });
    
    return Object.entries(groups).map(([month, events]) => ({
      month,
      events: events.sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime()),
    }));
  }, [events]);

  const handleEventPress = (eventId: string, eventTitle: string) => {
    navigation.navigate("EventDetail", { eventId, eventTitle });
  };

  const renderHeader = () => (
    <View style={styles.header}>
      <ThemedText type="body" secondary>
        {events?.length || 0} upcoming events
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
            onPress={() => handleEventPress(event.id, event.title)}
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
});
