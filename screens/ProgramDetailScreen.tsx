import React, { useMemo, useRef, useState } from "react";
import { View, StyleSheet, ImageBackground, Pressable, Linking, Platform, ScrollView, Dimensions } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RouteProp } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";
import * as WebBrowser from "expo-web-browser";

import { ScreenScrollView } from "@/components/ScreenScrollView";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { Badge } from "@/components/Badge";
import { CardSkeleton } from "@/components/SkeletonLoader";
import { ErrorState } from "@/components/ErrorState";
import { useTheme } from "@/hooks/useTheme";
import { usePrograms, useJackrabbitClasses } from "@/hooks/useApi";
import { useAppStore } from "@/stores/appStore";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { ProgramsStackParamList } from "@/navigation/ProgramsStackNavigator";
import type { JackrabbitClass } from "@/types/api";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const CARD_WIDTH = SCREEN_WIDTH * 0.7;
const DAYS_ORDER = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
const JACKRABBIT_BASE_URL = "https://app.jackrabbitclass.com/regv2.asp";
const JACKRABBIT_ORG_ID = "507514";
type DayKey = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

const formatTime = (time24: string, use12Hour: boolean): string => {
  if (!time24 || !use12Hour) return time24;
  const [hours, minutes] = time24.split(":").map(Number);
  if (isNaN(hours) || isNaN(minutes)) return time24;
  const period = hours >= 12 ? "PM" : "AM";
  const hours12 = hours % 12 || 12;
  return `${hours12}:${minutes.toString().padStart(2, "0")} ${period}`;
};

type ProgramDetailScreenProps = {
  navigation: NativeStackNavigationProp<ProgramsStackParamList, "ProgramDetail">;
  route: RouteProp<ProgramsStackParamList, "ProgramDetail">;
};

interface DayGroup {
  day: string;
  classes: JackrabbitClass[];
}

export default function ProgramDetailScreen({ navigation, route }: ProgramDetailScreenProps) {
  const { theme, isDark } = useTheme();
  const { programId } = route.params;
  const [hideFullClasses, setHideFullClasses] = useState(false);

  const { data: programs, isLoading: programsLoading, error: programsError, refetch } = usePrograms();
  const { data: allClasses, isLoading: classesLoading } = useJackrabbitClasses();
  const addFavoriteClass = useAppStore((state) => state.addFavoriteClass);
  const removeFavoriteClass = useAppStore((state) => state.removeFavoriteClass);
  const isClassFavorite = useAppStore((state) => state.isClassFavorite);
  const timeFormat = useAppStore((state) => state.timeFormat);
  const use12Hour = timeFormat === "12h";

  const program = useMemo(() => {
    return programs?.find((p) => String(p.id) === String(programId));
  }, [programs, programId]);

  const classes = useMemo(() => {
    if (!allClasses || !program) return [];
    return allClasses.filter(
      (c) =>
        (program.jackrabbitCat1 && c.category1.toLowerCase() === program.jackrabbitCat1.toLowerCase()) ||
        c.name.toLowerCase().includes(program.name.toLowerCase())
    );
  }, [allClasses, program]);

  const classesByDay = useMemo(() => {
    const dayGroups: DayGroup[] = [];
    
    DAYS_ORDER.forEach((day) => {
      const dayKey = day.toLowerCase() as DayKey;
      const dayClasses = classes
        .filter((c) => c.meeting_days[dayKey])
        .filter((c) => !hideFullClasses || c.openings.calculated_openings > 0)
        .sort((a, b) => {
          const timeA = a.start_time.replace(":", "");
          const timeB = b.start_time.replace(":", "");
          return parseInt(timeA) - parseInt(timeB);
        });
      if (dayClasses.length > 0) {
        dayGroups.push({ day, classes: dayClasses });
      }
    });
    
    return dayGroups;
  }, [classes, hideFullClasses]);

  const buildRegistrationUrl = (classId: string, isWaitlist: boolean = false) => {
    const params = new URLSearchParams({
      id: JACKRABBIT_ORG_ID,
      hc: "",
      initEmpty: "",
      hdrColor: "",
      WL: isWaitlist ? "1" : "0",
      preLoadClassID: classId,
      loc: "",
    });
    return `${JACKRABBIT_BASE_URL}?${params.toString()}`;
  };

  const handleRegister = async (classId: string, isWaitlist: boolean = false) => {
    try {
      const registrationUrl = buildRegistrationUrl(classId, isWaitlist);
      if (Platform.OS === "web") {
        Linking.openURL(registrationUrl);
      } else {
        await WebBrowser.openBrowserAsync(registrationUrl);
      }
    } catch (error) {
      console.error("Failed to open registration link:", error);
    }
  };

  const handleEvaluationRequest = () => {
    navigation.navigate("EvaluationRequest" as any, { programId, programName: program?.name });
  };

  const handleToggleFavorite = (classId: string, className: string) => {
    if (isClassFavorite(classId)) {
      removeFavoriteClass(classId);
    } else {
      addFavoriteClass(classId, className, program?.name || "");
    }
  };

  const isInviteOnly = (className: string) => {
    return className.toLowerCase().includes("invite only");
  };

  const formatMeetingDays = (meetingDays: any) => {
    const days = [];
    if (meetingDays.mon) days.push("Mon");
    if (meetingDays.tue) days.push("Tue");
    if (meetingDays.wed) days.push("Wed");
    if (meetingDays.thu) days.push("Thu");
    if (meetingDays.fri) days.push("Fri");
    if (meetingDays.sat) days.push("Sat");
    if (meetingDays.sun) days.push("Sun");
    return days.join(", ");
  };

  if (programsError) {
    return (
      <ScreenScrollView>
        <ErrorState onRetry={refetch} />
      </ScreenScrollView>
    );
  }

  if (programsLoading || !program) {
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
          source={{ uri: program.imageUrl || `https://picsum.photos/seed/${program.id}/800/400` }}
          style={styles.hero}
          imageStyle={styles.heroImage}
        >
          <LinearGradient
            colors={["transparent", "rgba(0,0,0,0.8)"]}
            style={styles.heroGradient}
          >
            <View style={styles.heroBadges}>
              <Badge label={program.programCategory?.name || program.jackrabbitCat1 || "Program"} variant="primary" />
            </View>
            <ThemedText type="h1" style={styles.heroTitle}>
              {program.name}
            </ThemedText>
            <ThemedText style={styles.heroSubtitle}>
              Ages {program.ageRange}
            </ThemedText>
          </LinearGradient>
        </ImageBackground>
      </View>

      <View style={styles.section}>
        <ThemedText type="h3" style={styles.sectionTitle}>
          About This Program
        </ThemedText>
        <ThemedText style={styles.description}>
          {program.description || "Join us for this exciting program designed to help athletes develop their skills in a fun and supportive environment. Our experienced coaches provide personalized instruction for all skill levels."}
        </ThemedText>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <ThemedText type="h3" style={styles.sectionTitle}>
            Available Classes
          </ThemedText>
          <Pressable
            onPress={() => setHideFullClasses(!hideFullClasses)}
            style={[
              styles.filterChip,
              hideFullClasses && { backgroundColor: theme.primary },
            ]}
            accessibilityLabel={hideFullClasses ? "Show full classes" : "Hide full classes"}
            accessibilityRole="button"
          >
            <Feather 
              name={hideFullClasses ? "eye-off" : "eye"} 
              size={14} 
              color={hideFullClasses ? "#FFFFFF" : theme.textSecondary} 
            />
            <ThemedText 
              style={[
                styles.filterChipText, 
                hideFullClasses && { color: "#FFFFFF" },
              ]}
            >
              {hideFullClasses ? "Full hidden" : "Hide full"}
            </ThemedText>
          </Pressable>
        </View>
        
        {classesLoading ? (
          <>
            <CardSkeleton />
            <CardSkeleton />
          </>
        ) : classesByDay.length > 0 ? (
          classesByDay.map((dayGroup) => (
            <Card key={dayGroup.day} style={styles.dayCard}>
              <View style={styles.dayHeader}>
                <View style={styles.dayBadge}>
                  <ThemedText style={styles.dayBadgeText}>{dayGroup.day.toUpperCase()}</ThemedText>
                </View>
                <ThemedText type="h4" style={styles.dayTitle}>
                  {dayGroup.day === "Mon" ? "Monday" : 
                   dayGroup.day === "Tue" ? "Tuesday" :
                   dayGroup.day === "Wed" ? "Wednesday" :
                   dayGroup.day === "Thu" ? "Thursday" :
                   dayGroup.day === "Fri" ? "Friday" :
                   dayGroup.day === "Sat" ? "Saturday" : "Sunday"}
                </ThemedText>
                <ThemedText secondary style={styles.dayClassCount}>
                  {dayGroup.classes.length} {dayGroup.classes.length === 1 ? "class" : "classes"}
                </ThemedText>
              </View>
              
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                decelerationRate="fast"
                snapToInterval={CARD_WIDTH + Spacing.md}
                snapToAlignment="start"
                contentContainerStyle={styles.carouselContainer}
              >
                {dayGroup.classes.map((classItem) => (
                  <View key={classItem.id} style={[styles.carouselCard, { width: CARD_WIDTH }]}>
                    <View style={styles.classInnerCard}>
                      <View style={styles.classHeader}>
                        <View style={styles.classInfo}>
                          <ThemedText type="body" style={styles.classTitle}>
                            {classItem.category1 || classItem.name.split("|")[0].trim()}
                          </ThemedText>
                          <View style={styles.classMeta}>
                            <View style={styles.metaRow}>
                              <Feather name="clock" size={14} color={theme.textSecondary} />
                              <ThemedText secondary style={styles.metaText}>
                                {formatTime(classItem.start_time, use12Hour)} - {formatTime(classItem.end_time, use12Hour)}
                              </ThemedText>
                            </View>
                          </View>
                        </View>
                        <Badge
                          label={
                            classItem.openings.calculated_openings > 0
                              ? `${classItem.openings.calculated_openings} spots`
                              : "Waitlist"
                          }
                          variant={classItem.openings.calculated_openings > 0 ? "success" : "warning"}
                        />
                      </View>
                      <View style={styles.classFooter}>
                        <View style={styles.priceContainer}>
                          <ThemedText type="h4" style={{ color: theme.primary }}>
                            ${classItem.tuition.fee}
                          </ThemedText>
                          <ThemedText secondary style={styles.priceNote}>
                            /month
                          </ThemedText>
                        </View>
                        <View style={styles.footerActions}>
                          <Pressable
                            onPress={() => handleToggleFavorite(classItem.id, classItem.name)}
                            hitSlop={8}
                            style={styles.favoriteButton}
                          >
                            <Feather
                              name="heart"
                              size={20}
                              color={isClassFavorite(classItem.id) ? theme.error : theme.textSecondary}
                              style={{ opacity: isClassFavorite(classItem.id) ? 1 : 0.5 }}
                            />
                          </Pressable>
                          {isInviteOnly(classItem.name) ? (
                            <Pressable
                              onPress={handleEvaluationRequest}
                              style={({ pressed }) => [
                                styles.registerButton,
                                styles.evaluationButton,
                                { opacity: pressed ? 0.8 : 1 },
                              ]}
                              accessibilityLabel="Request evaluation"
                              accessibilityRole="button"
                            >
                              <ThemedText style={styles.registerButtonText}>Request Eval</ThemedText>
                            </Pressable>
                          ) : classItem.openings.calculated_openings <= 0 ? (
                            <Pressable
                              onPress={() => handleRegister(classItem.id, true)}
                              style={({ pressed }) => [
                                styles.registerButton,
                                styles.waitlistButton,
                                { opacity: pressed ? 0.8 : 1 },
                              ]}
                              accessibilityLabel="Join waitlist"
                              accessibilityRole="button"
                            >
                              <ThemedText style={styles.waitlistButtonText}>Join Waitlist</ThemedText>
                            </Pressable>
                          ) : (
                            <Pressable
                              onPress={() => handleRegister(classItem.id, false)}
                              style={({ pressed }) => [
                                styles.registerButton,
                                { backgroundColor: theme.primary, opacity: pressed ? 0.8 : 1 },
                              ]}
                              accessibilityLabel="Register for class"
                              accessibilityRole="button"
                            >
                              <ThemedText style={styles.registerButtonText}>Register</ThemedText>
                            </Pressable>
                          )}
                        </View>
                      </View>
                    </View>
                  </View>
                ))}
              </ScrollView>
              
              {dayGroup.classes.length > 1 ? (
                <ThemedText secondary style={styles.swipeHint}>
                  Swipe to see {dayGroup.classes.length} classes
                </ThemedText>
              ) : null}
            </Card>
          ))
        ) : hideFullClasses && classes.length > 0 ? (
          <Card>
            <View style={styles.noClassesContainer}>
              <Feather name="eye-off" size={24} color={theme.textSecondary} />
              <ThemedText secondary style={styles.noClassesText}>
                All classes are currently full. Tap "Full hidden" above to see waitlist options.
              </ThemedText>
            </View>
          </Card>
        ) : (
          <Card>
            <View style={styles.noClassesContainer}>
              <Feather name="calendar" size={24} color={theme.textSecondary} />
              <ThemedText secondary style={styles.noClassesText}>
                No classes currently available. Check back soon or contact us for more information.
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
              Family discounts available! Contact us for multi-child pricing.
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
    marginTop: Spacing.md,
    marginBottom: Spacing.xl,
  },
  hero: {
    height: 260,
    justifyContent: "flex-end",
  },
  heroImage: {
    resizeMode: "cover",
  },
  heroGradient: {
    padding: Spacing.xl,
    paddingTop: 80,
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
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    flex: 1,
  },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    backgroundColor: "rgba(128,128,128,0.1)",
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: "500",
  },
  description: {
    lineHeight: 24,
  },
  dayCard: {
    marginBottom: Spacing.lg,
  },
  dayHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.md,
    gap: Spacing.sm,
  },
  dayBadge: {
    backgroundColor: "#0297db",
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.xs,
  },
  dayBadgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  dayTitle: {
    flex: 1,
  },
  dayClassCount: {
    fontSize: 13,
  },
  carouselContainer: {
    marginHorizontal: -Spacing.md,
    paddingHorizontal: Spacing.md,
  },
  carouselCard: {
    marginRight: Spacing.md,
  },
  classInnerCard: {
    backgroundColor: "rgba(128,128,128,0.05)",
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
  },
  classHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: Spacing.md,
  },
  classInfo: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  classTitle: {
    fontWeight: "600",
  },
  classMeta: {
    marginTop: Spacing.xs,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  metaText: {
    fontSize: 13,
  },
  classFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: "rgba(128,128,128,0.1)",
  },
  priceContainer: {
    flexDirection: "row",
    alignItems: "baseline",
  },
  priceNote: {
    fontSize: 12,
    marginLeft: Spacing.xs,
  },
  footerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  favoriteButton: {
    padding: Spacing.xs,
  },
  registerButton: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
  },
  evaluationButton: {
    backgroundColor: "#FF6B35",
  },
  waitlistButton: {
    backgroundColor: "#9CA3AF",
  },
  registerButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 13,
  },
  waitlistButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 13,
  },
  swipeHint: {
    textAlign: "center",
    fontSize: 12,
    marginTop: Spacing.sm,
  },
  noClassesContainer: {
    alignItems: "center",
    gap: Spacing.md,
    paddingVertical: Spacing.md,
  },
  noClassesText: {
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
