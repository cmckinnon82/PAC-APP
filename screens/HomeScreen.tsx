import React, { useCallback } from "react";
import { View, StyleSheet, ScrollView, RefreshControl, Dimensions } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useNavigation } from "@react-navigation/native";
import { Image } from "expo-image";

import { ScreenScrollView } from "@/components/ScreenScrollView";
import { ThemedText } from "@/components/ThemedText";
import { AnnouncementBar } from "@/components/AnnouncementBar";
import { ProgramCard } from "@/components/ProgramCard";
import { CampCard } from "@/components/CampCard";
import { EventCard } from "@/components/EventCard";
import { QuickActionButton } from "@/components/QuickActionButton";
import { SectionHeader } from "@/components/SectionHeader";
import { CardSkeleton } from "@/components/SkeletonLoader";
import { ErrorState } from "@/components/ErrorState";
import { useTheme } from "@/hooks/useTheme";
import { useAppStore } from "@/stores/appStore";
import { usePrograms, useCamps, useEvents, useAnnouncements, useJackrabbitClasses } from "@/hooks/useApi";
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
  const { data: camps, isLoading: campsLoading, refetch: refetchCamps, error: campsError } = useCamps();
  const { data: events, isLoading: eventsLoading, refetch: refetchEvents, error: eventsError } = useEvents();
  const { data: announcements, refetch: refetchAnnouncements } = useAnnouncements();
  const { data: classes } = useJackrabbitClasses();

  const [refreshing, setRefreshing] = React.useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([
      refetchPrograms(),
      refetchCamps(),
      refetchEvents(),
      refetchAnnouncements(),
    ]);
    setRefreshing(false);
  }, []);

  const activeAnnouncements = announcements?.filter(
    (a) => !dismissedAnnouncements.includes(a.id)
  );

  const featuredPrograms = programs?.slice(0, 3) || [];
  const upcomingEvents = events?.slice(0, 3) || [];
  const featuredCamps = camps?.slice(0, 2) || [];

  const handleProgramPress = (programId: string | number, programName: string) => {
    navigation.navigate("ProgramDetail", { programId: String(programId), programName });
  };

  const handleCampPress = (campId: string | number, campName: string) => {
    navigation.navigate("CampDetail", { campId: String(campId), campName });
  };

  const handleEventPress = (eventId: string | number, eventTitle: string) => {
    navigation.navigate("EventDetail", { eventId: String(eventId), eventTitle });
  };

  const hasError = programsError && campsError && eventsError;

  return (
    <ScreenScrollView
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
      }
    >
      <View style={styles.heroBanner}>
        <Image
          source={require("@/assets/images/pac-logo.png")}
          style={styles.heroLogo}
          contentFit="contain"
        />
      </View>

      {activeAnnouncements?.map((announcement) => (
        <View key={announcement.id} style={styles.announcementContainer}>
          <AnnouncementBar announcement={announcement} />
        </View>
      ))}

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
                      classes={classes?.filter((c) => c.category1 === program.category1)}
                      onPress={() => handleProgramPress(program.id, program.name)}
                    />
                  </View>
                ))}
              </ScrollView>
            )}
          </View>

          {(featuredCamps.length > 0 || campsLoading) ? (
            <View style={styles.section}>
              <SectionHeader
                title="Camps"
                actionLabel="See All"
                onAction={() => tabNavigation.navigate("CampsTab")}
              />
              {campsLoading ? (
                <CardSkeleton />
              ) : campsError ? (
                <ThemedText style={styles.errorText}>Unable to load camps. Pull to refresh.</ThemedText>
              ) : (
                featuredCamps.map((camp) => (
                  <View key={camp.id} style={styles.cardContainer}>
                    <CampCard
                      camp={camp}
                      onPress={() => handleCampPress(camp.id, camp.name)}
                    />
                  </View>
                ))
              )}
            </View>
          ) : null}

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
  heroBanner: {
    alignItems: "center",
    marginBottom: Spacing.xl,
    marginTop: Spacing.md,
  },
  heroLogo: {
    width: width * 0.5,
    height: 80,
  },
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
});
