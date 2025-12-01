import React, { useMemo } from "react";
import { View, StyleSheet, ImageBackground, Pressable, Linking, Platform } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RouteProp } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import { Feather, Ionicons } from "@expo/vector-icons";
import * as WebBrowser from "expo-web-browser";

import { ScreenScrollView } from "@/components/ScreenScrollView";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { Badge } from "@/components/Badge";
import { CardSkeleton } from "@/components/SkeletonLoader";
import { ErrorState } from "@/components/ErrorState";
import { useTheme } from "@/hooks/useTheme";
import { useCamps, useJackrabbitClasses } from "@/hooks/useApi";
import { useAppStore } from "@/stores/appStore";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { CampsStackParamList } from "@/navigation/CampsStackNavigator";
import type { JackrabbitClass } from "@/types/api";

const JACKRABBIT_BASE_URL = "https://app.jackrabbitclass.com/regv2.asp";
const JACKRABBIT_ORG_ID = "507514";

type CampDetailScreenProps = {
  navigation: NativeStackNavigationProp<CampsStackParamList, "CampDetail">;
  route: RouteProp<CampsStackParamList, "CampDetail">;
};

export default function CampDetailScreen({ navigation, route }: CampDetailScreenProps) {
  const { theme, isDark } = useTheme();
  const { campId } = route.params;

  const { data: camps, isLoading, error, refetch } = useCamps();
  const { data: allClasses, isLoading: classesLoading } = useJackrabbitClasses();
  const addFavoriteClass = useAppStore((state) => state.addFavoriteClass);
  const removeFavoriteClass = useAppStore((state) => state.removeFavoriteClass);
  const isClassFavorite = useAppStore((state) => state.isClassFavorite);
  const timeFormat = useAppStore((state) => state.timeFormat);
  const use12Hour = timeFormat === "12h";

  const camp = useMemo(() => {
    return camps?.find((c) => String(c.id) === String(campId));
  }, [camps, campId]);

  const parseLocalDate = (dateString: string): Date => {
    if (!dateString) return new Date();
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
      const [year, month, day] = dateString.split("-").map(Number);
      return new Date(year, month - 1, day);
    }
    return new Date(dateString);
  };

  const campClasses = useMemo(() => {
    if (!allClasses || !camp) return [];
    return allClasses.filter((c) => {
      const category1Match = camp.jackrabbitCategory1 && 
        c.category1.toLowerCase() === camp.jackrabbitCategory1.toLowerCase();
      const category3Match = camp.jackrabbitCategory3 && 
        c.category3.toLowerCase() === camp.jackrabbitCategory3.toLowerCase();
      const nameMatch = c.name.toLowerCase().includes(camp.name.toLowerCase());
      const campKeyword = c.category1.toLowerCase().includes("camp") || 
        c.category3.toLowerCase().includes("camp");
      return category1Match || category3Match || nameMatch || campKeyword;
    }).sort((a, b) => {
      const dateA = parseLocalDate(a.start_date).getTime();
      const dateB = parseLocalDate(b.start_date).getTime();
      return dateA - dateB;
    });
  }, [allClasses, camp, parseLocalDate]);

  const handleToggleFavorite = (classId: string, className: string) => {
    if (isClassFavorite(classId)) {
      removeFavoriteClass(classId);
    } else {
      addFavoriteClass(classId, className, camp?.name || "Camp");
    }
  };

  const formatTime = (time24: string): string => {
    if (!time24 || !use12Hour) return time24;
    const [hours, minutes] = time24.split(":").map(Number);
    if (isNaN(hours) || isNaN(minutes)) return time24;
    const period = hours >= 12 ? "PM" : "AM";
    const hours12 = hours % 12 || 12;
    return `${hours12}:${minutes.toString().padStart(2, "0")} ${period}`;
  };

  const buildRegistrationUrl = (sessionId: string, isWaitlist: boolean = false) => {
    const params = new URLSearchParams({
      id: JACKRABBIT_ORG_ID,
      hc: "",
      initEmpty: "",
      hdrColor: "",
      WL: isWaitlist ? "1" : "0",
      preLoadClassID: sessionId,
      loc: "",
    });
    return `${JACKRABBIT_BASE_URL}?${params.toString()}`;
  };

  const handleRegister = async (sessionId: string, isWaitlist: boolean = false) => {
    try {
      const registrationUrl = buildRegistrationUrl(sessionId, isWaitlist);
      if (Platform.OS === "web") {
        Linking.openURL(registrationUrl);
      } else {
        await WebBrowser.openBrowserAsync(registrationUrl);
      }
    } catch (error) {
      console.error("Failed to open registration link:", error);
    }
  };

  const formatDate = (dateString: string) => {
    const date = parseLocalDate(dateString);
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  };

  if (error) {
    return (
      <ScreenScrollView>
        <ErrorState onRetry={refetch} />
      </ScreenScrollView>
    );
  }

  if (isLoading || !camp) {
    return (
      <ScreenScrollView>
        <View style={styles.heroSkeleton}>
          <CardSkeleton />
        </View>
        <CardSkeleton />
        <CardSkeleton />
      </ScreenScrollView>
    );
  }

  return (
    <ScreenScrollView contentContainerStyle={styles.container}>
      <View style={styles.heroContainer}>
        <ImageBackground
          source={{ uri: camp.imageUrl || `https://picsum.photos/seed/${camp.id}/800/400` }}
          style={styles.hero}
          imageStyle={styles.heroImage}
        >
          <LinearGradient
            colors={["transparent", "rgba(0,0,0,0.85)"]}
            style={styles.heroGradient}
          >
            <View style={styles.heroBadges}>
              <Badge label={camp.category} variant="primary" />
            </View>
            <ThemedText type="h1" style={styles.heroTitle}>
              {camp.name}
            </ThemedText>
            <ThemedText style={styles.heroSubtitle}>
              Ages {camp.ageRange}
            </ThemedText>
          </LinearGradient>
        </ImageBackground>
      </View>

      <View style={styles.section}>
        <ThemedText type="h3" style={styles.sectionTitle}>
          About This Camp
        </ThemedText>
        <ThemedText style={styles.description}>
          {camp.description || "Join us for an exciting camp experience! Our experienced staff provides a safe, fun environment where kids can learn new skills, make friends, and create lasting memories."}
        </ThemedText>
      </View>

      <View style={styles.section}>
        <ThemedText type="h3" style={styles.sectionTitle}>
          Available Sessions
        </ThemedText>
        {classesLoading ? (
          <>
            <CardSkeleton />
            <CardSkeleton />
          </>
        ) : campClasses.length > 0 ? (
          campClasses.map((classItem) => (
            <Card key={classItem.id} style={styles.sessionCard}>
              <View style={styles.sessionHeader}>
                <View style={styles.sessionInfo}>
                  <ThemedText type="h4">{classItem.name}</ThemedText>
                  <View style={styles.sessionMeta}>
                    <View style={styles.metaRow}>
                      <Feather name="calendar" size={14} color={theme.textSecondary} />
                      <ThemedText secondary style={styles.metaText}>
                        {formatDate(classItem.start_date)} - {formatDate(classItem.end_date)}
                      </ThemedText>
                    </View>
                    <View style={styles.metaRow}>
                      <Feather name="clock" size={14} color={theme.textSecondary} />
                      <ThemedText secondary style={styles.metaText}>
                        {formatTime(classItem.start_time)} - {formatTime(classItem.end_time)}
                      </ThemedText>
                    </View>
                  </View>
                </View>
                <Badge
                  label={classItem.openings.calculated_openings > 0 ? `${classItem.openings.calculated_openings} spots` : "Full"}
                  variant={classItem.openings.calculated_openings > 0 ? "success" : "error"}
                />
              </View>
              <View style={styles.sessionFooter}>
                <View style={styles.priceContainer}>
                  <ThemedText type="h3" style={{ color: theme.primary }}>
                    ${classItem.tuition.fee}
                  </ThemedText>
                </View>
                <View style={styles.actionRow}>
                  <Pressable
                    onPress={() => handleToggleFavorite(classItem.id, classItem.name)}
                    hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                    style={({ pressed }) => [
                      styles.favoriteButton,
                      { opacity: pressed ? 0.5 : 1 },
                    ]}
                  >
                    {isClassFavorite(classItem.id) ? (
                      <Ionicons name="heart" size={22} color={theme.error} />
                    ) : (
                      <Ionicons name="heart-outline" size={22} color={theme.textSecondary} />
                    )}
                  </Pressable>
                  <Pressable
                    onPress={() => handleRegister(classItem.id, classItem.openings.calculated_openings <= 0)}
                    style={({ pressed }) => [
                      styles.registerButton,
                      { 
                        backgroundColor: classItem.openings.calculated_openings > 0 ? theme.primary : theme.textSecondary,
                        opacity: pressed ? 0.8 : 1,
                      },
                    ]}
                    accessibilityLabel={classItem.openings.calculated_openings > 0 ? "Register for session" : "Join waitlist"}
                    accessibilityRole="button"
                  >
                    <ThemedText style={styles.registerButtonText}>
                      {classItem.openings.calculated_openings > 0 ? "Register" : "Waitlist"}
                    </ThemedText>
                  </Pressable>
                </View>
              </View>
            </Card>
          ))
        ) : (
          <Card>
            <View style={styles.noSessionsContainer}>
              <Feather name="calendar" size={24} color={theme.textSecondary} />
              <ThemedText secondary style={styles.noSessionsText}>
                No sessions currently available. Check back soon or contact us for more information.
              </ThemedText>
            </View>
          </Card>
        )}
      </View>

      <View style={styles.infoSection}>
        <Card>
          <View style={styles.infoRow}>
            <Feather name="info" size={20} color={theme.primary} />
            <ThemedText style={styles.infoText}>
              Multi-day discounts available! Register for 3+ days to save.
            </ThemedText>
          </View>
        </Card>
      </View>
    </ScreenScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: 0,
  },
  heroContainer: {
    marginHorizontal: -Spacing.xl,
    marginTop: -Spacing.xl,
    marginBottom: Spacing.xl,
  },
  hero: {
    height: 280,
    justifyContent: "flex-end",
  },
  heroImage: {
    resizeMode: "cover",
  },
  heroGradient: {
    padding: Spacing.xl,
    paddingTop: 100,
  },
  heroBadges: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  heroTitle: {
    color: "#FFFFFF",
    marginBottom: Spacing.xs,
  },
  heroSubtitle: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 16,
  },
  heroSkeleton: {
    height: 240,
    marginBottom: Spacing.xl,
  },
  section: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    marginBottom: Spacing.lg,
  },
  description: {
    lineHeight: 24,
  },
  sessionCard: {
    marginBottom: Spacing.md,
  },
  sessionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: Spacing.lg,
  },
  sessionInfo: {
    flex: 1,
    marginRight: Spacing.md,
  },
  sessionMeta: {
    marginTop: Spacing.sm,
    gap: Spacing.xs,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  metaText: {
    fontSize: 13,
  },
  sessionFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: "rgba(128,128,128,0.1)",
  },
  priceContainer: {
    flex: 1,
  },
  priceNote: {
    fontSize: 12,
    marginTop: 2,
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  favoriteButton: {
    padding: Spacing.xs,
  },
  registerButton: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
  registerButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
  noSessionsContainer: {
    alignItems: "center",
    gap: Spacing.md,
    paddingVertical: Spacing.md,
  },
  noSessionsText: {
    textAlign: "center",
  },
  infoSection: {
    marginBottom: Spacing.xl,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
  },
});
