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
import { usePrograms, useEvents, useAnnouncements, useJackrabbitClasses, useFooterSettings } from "@/hooks/useApi";
import { Spacing, BorderRadius, Colors, Shadows } from "@/constants/theme";
import { parseLocalDate, getTodayMidnight, formatDateRange } from "@/utils/date";
import type { HomeStackParamList } from "@/navigation/HomeStackNavigator";
import type { MainTabParamList } from "@/navigation/MainTabNavigator";
import type { Event } from "@/types/api";

type HomeScreenProps = {
  navigation: NativeStackNavigationProp<HomeStackParamList, "Home">;
};

const { width } = Dimensions.get("window");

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
  const { data: footerSettings } = useFooterSettings();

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
  
  const { closureAlerts, upcomingEvents } = React.useMemo(() => {
    if (!events) return { closureAlerts: [], upcomingEvents: [] };
    const today = getTodayMidnight();
    
    const upcoming = events
      .filter((event) => {
        const eventDate = parseLocalDate(event.startDate);
        return eventDate >= today;
      })
      .sort((a, b) => {
        const dateA = parseLocalDate(a.startDate).getTime();
        const dateB = parseLocalDate(b.startDate).getTime();
        return dateA - dateB;
      });
    
    const closureCategories = ["closure", "closing", "weather", "emergency", "alert", "holiday"];
    const oneWeekFromNow = new Date(today);
    oneWeekFromNow.setDate(oneWeekFromNow.getDate() + 7);
    
    const closures = upcoming.filter((event) => {
      const categoryLower = event.category?.toLowerCase() || "";
      const isClosure = closureCategories.some(keyword => categoryLower.includes(keyword));
      if (!isClosure) return false;
      
      const eventDate = parseLocalDate(event.startDate);
      return eventDate <= oneWeekFromNow;
    });
    
    const regularEvents = upcoming
      .filter((event) => !closures.includes(event))
      .slice(0, 3);
    
    return { closureAlerts: closures, upcomingEvents: regularEvents };
  }, [events]);

  const todayHoursInfo = React.useMemo(() => {
    if (!footerSettings?.businessHours) return null;
    
    const dayNames = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] as const;
    const todayKey = dayNames[new Date().getDay()];
    const todayHours = footerSettings.businessHours[todayKey] || [];
    
    if (todayHours.length === 0 || todayHours[0]?.toUpperCase() === "CLOSED") {
      return { isOpen: false, isClosed: true, hoursText: "Closed today", nextOpenInfo: null };
    }
    
    if (todayHours[0]?.toUpperCase() === "EVENTS ONLY") {
      return { isOpen: false, isClosed: false, hoursText: "Events only today", nextOpenInfo: null };
    }
    
    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    
    const parseTime = (timeStr: string): number => {
      const match = timeStr.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
      if (!match) return -1;
      let hours = parseInt(match[1], 10);
      const minutes = parseInt(match[2], 10);
      const isPM = match[3].toUpperCase() === "PM";
      if (isPM && hours !== 12) hours += 12;
      if (!isPM && hours === 12) hours = 0;
      return hours * 60 + minutes;
    };
    
    let isCurrentlyOpen = false;
    let nextCloseTime = "";
    let nextOpenTime = "";
    
    for (const slot of todayHours) {
      const parts = slot.split(" - ");
      if (parts.length !== 2) continue;
      
      const openMinutes = parseTime(parts[0].trim());
      const closeMinutes = parseTime(parts[1].trim());
      
      if (openMinutes === -1 || closeMinutes === -1) continue;
      
      if (currentMinutes >= openMinutes && currentMinutes < closeMinutes) {
        isCurrentlyOpen = true;
        nextCloseTime = parts[1].trim();
        break;
      } else if (currentMinutes < openMinutes && !nextOpenTime) {
        nextOpenTime = parts[0].trim();
      }
    }
    
    const hoursText = todayHours.join(", ");
    
    if (isCurrentlyOpen) {
      return { 
        isOpen: true, 
        isClosed: false, 
        hoursText, 
        statusText: `We're Open until ${nextCloseTime}` 
      };
    } else if (nextOpenTime) {
      return { 
        isOpen: false, 
        isClosed: false, 
        hoursText, 
        statusText: `We're Closed, We open at ${nextOpenTime}` 
      };
    } else {
      return { 
        isOpen: false, 
        isClosed: false, 
        hoursText, 
        statusText: "We're Closed for today" 
      };
    }
  }, [footerSettings]);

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
          icon="gift"
          label="Parties"
          onPress={() => tabNavigation.navigate("MoreTab", { screen: "PartiesHome" })}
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

      {todayHoursInfo ? (
        <Pressable
          onPress={() => tabNavigation.navigate("MoreTab", { screen: "Hours" })}
          style={({ pressed }) => [
            styles.hoursCard,
            {
              backgroundColor: theme.backgroundDefault,
              opacity: pressed ? 0.8 : 1,
            },
            !isDark && Shadows.card,
            isDark && styles.darkBorder,
          ]}
        >
          <View style={styles.hoursLeft}>
            <View style={[
              styles.hoursStatusDot,
              { backgroundColor: todayHoursInfo.isOpen ? "#0297db" : "#DC3545" }
            ]} />
            <View style={styles.hoursTextContainer}>
              <ThemedText style={[
                styles.hoursStatusText,
                { color: todayHoursInfo.isOpen ? "#0297db" : "#DC3545" }
              ]}>
                {todayHoursInfo.statusText || (todayHoursInfo.isClosed ? "Closed" : "Check hours")}
              </ThemedText>
              <ThemedText secondary style={styles.hoursDetailText} numberOfLines={1}>
                {todayHoursInfo.hoursText}
              </ThemedText>
            </View>
          </View>
          <Feather name="chevron-right" size={16} color={theme.textSecondary} />
        </Pressable>
      ) : null}

      {closureAlerts.length > 0 ? (
        <Pressable
          onPress={() => handleEventPress(closureAlerts[0])}
          style={({ pressed }) => [
            styles.closureAlertBanner,
            { opacity: pressed ? 0.9 : 1 },
          ]}
        >
          <View style={styles.closureAlertIconContainer}>
            <Feather name="alert-circle" size={22} color="#FFFFFF" />
          </View>
          <View style={styles.closureAlertContent}>
            <ThemedText style={styles.closureAlertTitle}>
              {closureAlerts[0].title}
            </ThemedText>
            <ThemedText style={styles.closureAlertDate}>
              {formatDateRange(closureAlerts[0].startDate, closureAlerts[0].endDate)}
            </ThemedText>
          </View>
          <Feather name="chevron-right" size={20} color="rgba(255,255,255,0.7)" />
        </Pressable>
      ) : null}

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
  closureAlertBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#0297db",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.xl,
    gap: Spacing.md,
  },
  closureAlertIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  closureAlertContent: {
    flex: 1,
    gap: Spacing.xs,
  },
  closureAlertTitle: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  closureAlertDate: {
    color: "rgba(255,255,255,0.9)",
    fontSize: 14,
    fontWeight: "500",
  },
  closureAlertMessage: {
    color: "rgba(255,255,255,0.9)",
    fontSize: 13,
    lineHeight: 18,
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
  hoursCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.xl,
  },
  hoursLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    flex: 1,
  },
  hoursStatusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  hoursTextContainer: {
    flex: 1,
  },
  hoursStatusText: {
    fontSize: 15,
    fontWeight: "600",
  },
  hoursDetailText: {
    fontSize: 13,
    marginTop: 2,
  },
});
