import React, { ReactNode, useCallback } from "react";
import { View, StyleSheet, ScrollView, RefreshControl, Dimensions, Pressable } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useNavigation } from "@react-navigation/native";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Image } from "expo-image";

const PacLogoLight = require("@/assets/pac-logo-full.png");
const PacLogoDark = require("@/assets/pac-logo-dark.png");

import { ThemedText } from "@/components/ThemedText";
import { ProgramCard } from "@/components/ProgramCard";
import { EventCard } from "@/components/EventCard";
import { SectionHeader } from "@/components/SectionHeader";
import { CardSkeleton } from "@/components/SkeletonLoader";
import { ErrorState } from "@/components/ErrorState";
import { Card } from "@/components/Card";
import { CartwheelIcon } from "@/components/CartwheelIcon";

const VacationCampImage = require("@/assets/images/vacation_camps_gymnastics_kids.png");
const SummerCampImage = require("@/assets/images/summer_camps_gymnastics_kids.png");
import { useTheme } from "@/hooks/useTheme";
import { useAppStore } from "@/stores/appStore";
import { usePrograms, useEvents, useAnnouncements, useJackrabbitClasses } from "@/hooks/useApi";
import { Spacing, BorderRadius, Colors, Shadows } from "@/constants/theme";
import type { HomeStackParamList } from "@/navigation/HomeStackNavigator";
import type { MainTabParamList } from "@/navigation/MainTabNavigator";
import type { Event } from "@/types/api";

type HomeScreenProps = {
  navigation: NativeStackNavigationProp<HomeStackParamList, "Home">;
};

const { width } = Dimensions.get("window");

const parseLocalDate = (dateString: string) => {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(year, month - 1, day);
};

interface QuickActionItemProps {
  icon?: keyof typeof Feather.glyphMap;
  customIcon?: ReactNode;
  label: string;
  onPress: () => void;
  theme: any;
  isDark: boolean;
}

function QuickActionItem({ icon, customIcon, label, onPress, theme, isDark }: QuickActionItemProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.quickActionItem,
        {
          backgroundColor: theme.backgroundDefault,
          opacity: pressed ? 0.8 : 1,
          transform: [{ scale: pressed ? 0.96 : 1 }],
        },
        !isDark && Shadows.card,
        isDark && styles.darkBorder,
      ]}
      accessibilityLabel={label}
      accessibilityRole="button"
    >
      <View style={[styles.quickActionIcon, { backgroundColor: `${theme.primary}15` }]}>
        {customIcon ? customIcon : <Feather name={icon!} size={20} color={theme.primary} />}
      </View>
      <ThemedText style={styles.quickActionLabel} numberOfLines={1}>
        {label}
      </ThemedText>
      <Feather name="chevron-right" size={16} color={theme.textSecondary} />
    </Pressable>
  );
}

export default function HomeScreen({ navigation }: HomeScreenProps) {
  const { theme, isDark } = useTheme();
  const tabNavigation = useNavigation<any>();
  const setLeoOpen = useAppStore((state) => state.setLeoOpen);
  const dismissedAnnouncements = useAppStore((state) => state.dismissedAnnouncements);
  const insets = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();
  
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

  const emergencyAnnouncements = activeAnnouncements?.filter(
    (a) => a.type === "emergency" || a.type === "closure" || a.isEmergency === true
  );

  const regularAnnouncements = activeAnnouncements?.filter(
    (a) => a.type !== "emergency" && a.type !== "closure" && a.isEmergency !== true
  );

  const featuredPrograms = programs?.slice(0, 4) || [];
  
  const upcomingEvents = React.useMemo(() => {
    if (!events) return [];
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    
    return events
      .filter((event) => {
        const eventDate = parseLocalDate(event.startDate);
        return eventDate >= now;
      })
      .sort((a, b) => {
        const dateA = parseLocalDate(a.startDate).getTime();
        const dateB = parseLocalDate(b.startDate).getTime();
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

  const handleEventPress = (event: Event) => {
    navigation.navigate("EventDetail", { 
      eventId: String(event.id), 
      eventTitle: event.title,
      event 
    });
  };

  const hasError = programsError && eventsError;

  return (
    <ScrollView
      style={[styles.scrollView, { backgroundColor: theme.backgroundRoot }]}
      contentContainerStyle={[
        styles.contentContainer,
        { 
          paddingTop: insets.top + Spacing.md,
          paddingBottom: tabBarHeight + Spacing.xl,
        }
      ]}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
      }
    >
      <View style={styles.logoContainer}>
        <Image
          source={isDark ? PacLogoDark : PacLogoLight}
          style={styles.logo}
          contentFit="contain"
        />
      </View>

      {emergencyAnnouncements && emergencyAnnouncements.length > 0 ? (
        <View style={styles.emergencyBanner}>
          <View style={styles.emergencyIconContainer}>
            <Feather name="alert-triangle" size={20} color="#FFFFFF" />
          </View>
          <View style={styles.emergencyContent}>
            <ThemedText style={styles.emergencyTitle}>
              {emergencyAnnouncements[0].title}
            </ThemedText>
            <ThemedText style={styles.emergencyMessage} numberOfLines={2}>
              {emergencyAnnouncements[0].message}
            </ThemedText>
          </View>
        </View>
      ) : null}

      {regularAnnouncements && regularAnnouncements.length > 0 ? (
        <Pressable 
          style={[styles.announcementBanner, { backgroundColor: theme.primary }]}
          onPress={() => {}}
        >
          <Feather name="bell" size={16} color="#FFFFFF" />
          <ThemedText style={styles.announcementText} numberOfLines={1}>
            {regularAnnouncements[0].title}
          </ThemedText>
          <Feather name="chevron-right" size={16} color="#FFFFFF" />
        </Pressable>
      ) : null}

      <View style={styles.quickActionsGrid}>
        <QuickActionItem
          icon="star"
          label="Classes"
          onPress={() => tabNavigation.navigate("ProgramsTab")}
          theme={theme}
          isDark={isDark}
        />
        <QuickActionItem
          icon="sun"
          label="Camps"
          onPress={() => tabNavigation.navigate("CampsTab")}
          theme={theme}
          isDark={isDark}
        />
        <QuickActionItem
          icon="phone"
          label="Contact"
          onPress={() => tabNavigation.navigate("MoreTab", { screen: "Contact" })}
          theme={theme}
          isDark={isDark}
        />
        <QuickActionItem
          icon="message-circle"
          label="Ask LEO"
          onPress={() => setLeoOpen(true)}
          theme={theme}
          isDark={isDark}
        />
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
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalScroll}
              >
                <View style={styles.programCard}><CardSkeleton /></View>
                <View style={styles.programCard}><CardSkeleton /></View>
              </ScrollView>
            ) : programsError ? (
              <ThemedText style={styles.errorText}>Unable to load programs. Pull to refresh.</ThemedText>
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalScroll}
                decelerationRate="fast"
                snapToInterval={width * 0.72 + Spacing.md}
              >
                {featuredPrograms.map((program) => (
                  <View key={program.id} style={styles.programCard}>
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
            <View style={styles.campsRow}>
              <Pressable
                onPress={() => handleCampTypePress("vacation")}
                style={({ pressed }) => [
                  styles.campCard,
                  { opacity: pressed ? 0.9 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
                ]}
              >
                <Image
                  source={VacationCampImage}
                  style={styles.campImage}
                  contentFit="cover"
                />
                <LinearGradient
                  colors={["transparent", "rgba(0,0,0,0.8)"]}
                  style={styles.campGradient}
                />
                <View style={styles.campContent}>
                  <ThemedText style={styles.campTitle}>Vacation</ThemedText>
                  <ThemedText style={styles.campSubtitle}>School breaks</ThemedText>
                </View>
              </Pressable>
              
              <Pressable
                onPress={() => handleCampTypePress("summer")}
                style={({ pressed }) => [
                  styles.campCard,
                  { opacity: pressed ? 0.9 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
                ]}
              >
                <Image
                  source={SummerCampImage}
                  style={styles.campImage}
                  contentFit="cover"
                />
                <LinearGradient
                  colors={["transparent", "rgba(0,0,0,0.8)"]}
                  style={styles.campGradient}
                />
                <View style={styles.campContent}>
                  <ThemedText style={styles.campTitle}>Summer</ThemedText>
                  <ThemedText style={styles.campSubtitle}>Weekly sessions</ThemedText>
                </View>
              </Pressable>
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
            ) : upcomingEvents.length === 0 ? (
              <Card>
                <View style={styles.emptyEvents}>
                  <Feather name="calendar" size={32} color={theme.textSecondary} />
                  <ThemedText secondary style={styles.emptyText}>No upcoming events</ThemedText>
                </View>
              </Card>
            ) : (
              upcomingEvents.map((event) => (
                <View key={event.id} style={styles.cardContainer}>
                  <EventCard
                    event={event}
                    onPress={() => handleEventPress(event)}
                  />
                </View>
              ))
            )}
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: Spacing.xl,
  },
  logoContainer: {
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  logo: {
    width: width * 0.6,
    height: width * 0.4,
  },
  announcementBanner: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.lg,
    gap: Spacing.sm,
  },
  announcementText: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "500",
  },
  emergencyBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "#DC3545",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.md,
    gap: Spacing.md,
  },
  emergencyIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  emergencyContent: {
    flex: 1,
    gap: Spacing.xs,
  },
  emergencyTitle: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  emergencyMessage: {
    color: "rgba(255,255,255,0.9)",
    fontSize: 14,
    lineHeight: 20,
  },
  quickActionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  quickActionItem: {
    flexDirection: "row",
    alignItems: "center",
    width: "48.5%",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
    gap: Spacing.sm,
  },
  quickActionIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  quickActionLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
  },
  section: {
    marginBottom: Spacing.xl,
  },
  horizontalScroll: {
    paddingLeft: 0,
    paddingRight: Spacing.xl,
  },
  programCard: {
    width: width * 0.72,
    marginRight: Spacing.md,
  },
  campsRow: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  campCard: {
    flex: 1,
    height: 140,
    borderRadius: BorderRadius.md,
    overflow: "hidden",
  },
  campImage: {
    width: "100%",
    height: "100%",
  },
  campGradient: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: "70%",
  },
  campContent: {
    position: "absolute",
    bottom: Spacing.md,
    left: Spacing.md,
    right: Spacing.md,
  },
  campTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "700",
  },
  campSubtitle: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 12,
    fontWeight: "500",
  },
  cardContainer: {
    marginBottom: Spacing.sm,
  },
  errorText: {
    textAlign: "center",
    color: Colors.light.textSecondary,
    paddingVertical: Spacing.lg,
  },
  emptyEvents: {
    alignItems: "center",
    paddingVertical: Spacing.xl,
    gap: Spacing.sm,
  },
  emptyText: {
    fontSize: 14,
  },
  darkBorder: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
});
