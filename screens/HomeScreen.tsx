import React, { useCallback } from "react";
import { View, StyleSheet, ScrollView, RefreshControl, Dimensions } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useNavigation } from "@react-navigation/native";

import { ScreenScrollView } from "@/components/ScreenScrollView";
import { ThemedText } from "@/components/ThemedText";
import { AnnouncementBar } from "@/components/AnnouncementBar";
import { ProgramCard } from "@/components/ProgramCard";
import { CampTypeCard } from "@/components/CampTypeCard";
import { EventCard } from "@/components/EventCard";
import { QuickActionButton } from "@/components/QuickActionButton";
import { SectionHeader } from "@/components/SectionHeader";
import { CardSkeleton } from "@/components/SkeletonLoader";
import { ErrorState } from "@/components/ErrorState";
import { Card } from "@/components/Card";

const VacationCampImage = require("@/assets/images/vacation_camps_gymnastics_kids.png");
const SummerCampImage = require("@/assets/images/summer_camps_gymnastics_kids.png");
import { useTheme } from "@/hooks/useTheme";
import { useAppStore } from "@/stores/appStore";
import { usePrograms, useEvents, useAnnouncements, useJackrabbitClasses } from "@/hooks/useApi";
import { Spacing, Colors } from "@/constants/theme";
import type { HomeStackParamList } from "@/navigation/HomeStackNavigator";
import type { MainTabParamList } from "@/navigation/MainTabNavigator";

type HomeScreenProps = {
  navigation: NativeStackNavigationProp<HomeStackParamList, "Home">;
};

const { width } = Dimensions.get("window");

export default function HomeScreen({ navigation }: HomeScreenProps) {
  const { theme } = useTheme();
  const tabNavigation = useNavigation<any>();
  const setLeoOpen = useAppStore((state) => state.setLeoOpen);
  const dismissedAnnouncements = useAppStore((state) => state.dismissedAnnouncements);
  
  const { data: programs, isLoading: programsLoading, refetch: refetchPrograms, error: programsError } = usePrograms();
  const { data: events, isLoading: eventsLoading, refetch: refetchEvents, error: eventsError } = useEvents();
  const { data: announcements, refetch: refetchAnnouncements } = useAnnouncements();
  const { data: classes } = useJackrabbitClasses();

  const [refreshing, setRefreshing] = React.useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([
      refetchPrograms(),
      refetchEvents(),
      refetchAnnouncements(),
    ]);
    setRefreshing(false);
  }, []);

  const activeAnnouncements = announcements?.filter(
    (a) => !dismissedAnnouncements.includes(a.id)
  );

  const featuredPrograms = programs?.slice(0, 3) || [];
  
  const upcomingEvents = React.useMemo(() => {
    if (!events) return [];
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    
    return events
      .filter((event) => {
        const eventDate = new Date(event.startDate);
        return eventDate >= now;
      })
      .sort((a, b) => {
        const dateA = new Date(a.startDate).getTime();
        const dateB = new Date(b.startDate).getTime();
        return dateA - dateB;
      })
      .slice(0, 3);
  }, [events]);

  const handleProgramPress = (programId: string | number, programName: string) => {
    navigation.navigate("ProgramDetail", { programId: String(programId), programName });
  };

  const handleCampTypePress = (campType: "vacation" | "summer") => {
    tabNavigation.navigate("CampsTab", { filter: campType });
  };

  const handleEventPress = (eventId: string | number, eventTitle: string) => {
    navigation.navigate("EventDetail", { eventId: String(eventId), eventTitle });
  };

  const hasError = programsError && eventsError;

  return (
    <ScreenScrollView
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
      }
    >
      {activeAnnouncements && activeAnnouncements.length > 0 ? (
        <View style={styles.section}>
          <SectionHeader title="Latest News" />
          {activeAnnouncements.map((announcement) => (
            <View key={announcement.id} style={styles.cardContainer}>
              <Card>
                <ThemedText type="h4" style={styles.newsTitle}>
                  {announcement.title}
                </ThemedText>
                <ThemedText secondary numberOfLines={3}>
                  {announcement.message}
                </ThemedText>
              </Card>
            </View>
          ))}
        </View>
      ) : null}

      <View style={styles.quickActions}>
        <View style={styles.quickActionsRow}>
          <QuickActionButton
            icon="grid"
            label="Find Classes"
            onPress={() => tabNavigation.navigate("ProgramsTab")}
          />
          <QuickActionButton
            icon="sun"
            label="View Camps"
            onPress={() => tabNavigation.navigate("CampsTab")}
          />
        </View>
        <View style={styles.quickActionsRow}>
          <QuickActionButton
            icon="phone"
            label="Contact Us"
            onPress={() => tabNavigation.navigate("MoreTab", { screen: "Contact" })}
          />
          <QuickActionButton
            icon="message-circle"
            label="Chat with LEO"
            onPress={() => setLeoOpen(true)}
          />
        </View>
      </View>

      {hasError ? (
        <ErrorState onRetry={onRefresh} />
      ) : (
        <>
          <View style={styles.section}>
            <SectionHeader
              title="Featured Programs"
              actionLabel="See All"
              onAction={() => tabNavigation.navigate("ProgramsTab")}
            />
            {programsLoading ? (
              <>
                <CardSkeleton />
                <CardSkeleton />
              </>
            ) : programsError ? (
              <ThemedText style={styles.errorText}>Unable to load programs. Pull to refresh.</ThemedText>
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalScroll}
              >
                {featuredPrograms.map((program) => (
                  <View key={program.id} style={styles.horizontalCard}>
                    <ProgramCard
                      program={program}
                      classes={classes?.filter((c) => c.category1 === program.jackrabbitCat1)}
                      onPress={() => handleProgramPress(program.id, program.name)}
                    />
                  </View>
                ))}
              </ScrollView>
            )}
          </View>

          <View style={styles.section}>
            <SectionHeader
              title="Camps"
              actionLabel="See All"
              onAction={() => tabNavigation.navigate("CampsTab")}
            />
            <View style={styles.cardContainer}>
              <CampTypeCard
                title="Vacation Camps"
                subtitle="School break fun for ages 4+"
                imageSource={VacationCampImage}
                onPress={() => handleCampTypePress("vacation")}
              />
            </View>
            <View style={styles.cardContainer}>
              <CampTypeCard
                title="Summer Camps"
                subtitle="Weekly sessions all summer long"
                imageSource={SummerCampImage}
                onPress={() => handleCampTypePress("summer")}
              />
            </View>
          </View>

          <View style={styles.section}>
            <SectionHeader
              title="Upcoming Events"
              actionLabel="See All"
              onAction={() => tabNavigation.navigate("EventsTab")}
            />
            {eventsLoading ? (
              <>
                <CardSkeleton />
                <CardSkeleton />
              </>
            ) : eventsError ? (
              <ThemedText style={styles.errorText}>Unable to load events. Pull to refresh.</ThemedText>
            ) : (
              upcomingEvents.map((event) => (
                <View key={event.id} style={styles.cardContainer}>
                  <EventCard
                    event={event}
                    onPress={() => handleEventPress(event.id, event.title)}
                  />
                </View>
              ))
            )}
          </View>
        </>
      )}
    </ScreenScrollView>
  );
}

const styles = StyleSheet.create({
  announcementContainer: {
    marginBottom: Spacing.lg,
  },
  quickActions: {
    marginBottom: Spacing.xl,
    gap: Spacing.md,
  },
  quickActionsRow: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  section: {
    marginBottom: Spacing.xl,
  },
  horizontalScroll: {
    marginHorizontal: -Spacing.xl,
    paddingHorizontal: Spacing.xl,
  },
  horizontalCard: {
    width: width * 0.75,
    marginRight: Spacing.md,
  },
  cardContainer: {
    marginBottom: Spacing.md,
  },
  errorText: {
    textAlign: "center",
    color: Colors.light.textSecondary,
    paddingVertical: Spacing.lg,
  },
  newsTitle: {
    marginBottom: Spacing.xs,
  },
});
