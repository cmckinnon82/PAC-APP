import React, { useMemo } from "react";
import { View, StyleSheet, Pressable, Linking, Platform } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RouteProp } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";

import { ScreenScrollView } from "@/components/ScreenScrollView";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { Badge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { CardSkeleton } from "@/components/SkeletonLoader";
import { ErrorState } from "@/components/ErrorState";
import { useTheme } from "@/hooks/useTheme";
import { useEvents } from "@/hooks/useApi";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { EventsStackParamList } from "@/navigation/EventsStackNavigator";

type EventDetailScreenProps = {
  navigation: NativeStackNavigationProp<EventsStackParamList, "EventDetail">;
  route: RouteProp<EventsStackParamList, "EventDetail">;
};

export default function EventDetailScreen({ navigation, route }: EventDetailScreenProps) {
  const { theme } = useTheme();
  const { eventId, event: passedEvent } = route.params;

  const { data: events, isLoading, error, refetch } = useEvents();

  const event = useMemo(() => {
    if (passedEvent) return passedEvent;
    return events?.find((e) => String(e.id) === String(eventId));
  }, [passedEvent, events, eventId]);

  const parseLocalDate = (dateString: string) => {
    const [year, month, day] = dateString.split("-").map(Number);
    return new Date(year, month - 1, day);
  };

  const formatDate = (dateString: string) => {
    const date = parseLocalDate(dateString);
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatTime = (timeString?: string) => {
    if (!timeString) return "";
    const [hours, minutes] = timeString.split(":").map(Number);
    const date = new Date();
    date.setHours(hours, minutes);
    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const getTimeDisplay = () => {
    if (!event?.startTime) return "";
    const startFormatted = formatTime(event.startTime);
    if (event.endTime && event.endTime !== event.startTime) {
      const endFormatted = formatTime(event.endTime);
      return `${startFormatted} - ${endFormatted}`;
    }
    return startFormatted;
  };

  const isMultiDay = event?.endDate && event?.startDate !== event?.endDate;

  const handleAddToCalendar = () => {
    if (!event) return;
    
    const startDate = new Date(event.startDate);
    const endDate = event.endDate ? new Date(event.endDate) : startDate;
    
    const calendarUrl = Platform.select({
      ios: `calshow:${startDate.getTime() / 1000}`,
      android: `content://com.android.calendar/events`,
      default: `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(event.title)}&dates=${startDate.toISOString().replace(/[-:]/g, "").split(".")[0]}Z/${endDate.toISOString().replace(/[-:]/g, "").split(".")[0]}Z&details=${encodeURIComponent(event.description)}`,
    });
    
    Linking.openURL(calendarUrl);
  };

  if (error) {
    return (
      <ScreenScrollView>
        <ErrorState onRetry={refetch} />
      </ScreenScrollView>
    );
  }

  if (!event && isLoading) {
    return (
      <ScreenScrollView>
        <CardSkeleton />
        <CardSkeleton />
      </ScreenScrollView>
    );
  }

  if (!event) {
    return (
      <ScreenScrollView>
        <ErrorState onRetry={refetch} />
      </ScreenScrollView>
    );
  }

  return (
    <ScreenScrollView>
      <View style={styles.header}>
        <View style={styles.badges}>
          <Badge label={event.category} variant="primary" />
          {isMultiDay ? <Badge label="Multi-day Event" variant="info" /> : null}
          {event.isAllDay ? <Badge label="All Day" variant="default" /> : null}
        </View>
        <ThemedText type="h1" style={styles.title}>
          {event.title}
        </ThemedText>
      </View>

      <Card style={styles.infoCard}>
        <View style={styles.infoRow}>
          <View style={[styles.iconContainer, { backgroundColor: `${theme.primary}15` }]}>
            <Feather name="calendar" size={20} color={theme.primary} />
          </View>
          <View style={styles.infoContent}>
            <ThemedText type="body" style={styles.infoLabel}>
              Date
            </ThemedText>
            <ThemedText secondary>
              {formatDate(event.startDate)}
              {isMultiDay ? ` - ${formatDate(event.endDate!)}` : ""}
            </ThemedText>
          </View>
        </View>

        {!event.isAllDay && !isMultiDay && event.startTime ? (
          <View style={styles.infoRow}>
            <View style={[styles.iconContainer, { backgroundColor: `${theme.primary}15` }]}>
              <Feather name="clock" size={20} color={theme.primary} />
            </View>
            <View style={styles.infoContent}>
              <ThemedText type="body" style={styles.infoLabel}>
                Time
              </ThemedText>
              <ThemedText secondary>
                {getTimeDisplay()}
              </ThemedText>
            </View>
          </View>
        ) : null}

        {event.location ? (
          <View style={styles.infoRow}>
            <View style={[styles.iconContainer, { backgroundColor: `${theme.primary}15` }]}>
              <Feather name="map-pin" size={20} color={theme.primary} />
            </View>
            <View style={styles.infoContent}>
              <ThemedText type="body" style={styles.infoLabel}>
                Location
              </ThemedText>
              <ThemedText secondary>{event.location}</ThemedText>
            </View>
          </View>
        ) : null}
      </Card>

      <View style={styles.section}>
        <ThemedText type="h3" style={styles.sectionTitle}>
          About This Event
        </ThemedText>
        <ThemedText style={styles.description}>
          {event.description || "Join us for this exciting event! Check back for more details or contact us for more information."}
        </ThemedText>
      </View>

      <View style={styles.buttonContainer}>
        <Button onPress={handleAddToCalendar} style={styles.button}>
          Add to Calendar
        </Button>
      </View>
    </ScreenScrollView>
  );
}

const styles = StyleSheet.create({
  header: {
    marginBottom: Spacing.xl,
  },
  badges: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  title: {
    marginBottom: Spacing.sm,
  },
  infoCard: {
    marginBottom: Spacing.xl,
    gap: Spacing.lg,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.lg,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontWeight: "600",
    marginBottom: 2,
  },
  section: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    marginBottom: Spacing.md,
  },
  description: {
    lineHeight: 24,
  },
  buttonContainer: {
    marginBottom: Spacing.xl,
  },
  button: {
    paddingHorizontal: Spacing.xl,
  },
});
