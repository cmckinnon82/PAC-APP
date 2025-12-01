import React, { useMemo, useState, useRef } from "react";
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
import { Button } from "@/components/Button";
import { FilterChip } from "@/components/FilterChip";
import { CardSkeleton } from "@/components/SkeletonLoader";
import { ErrorState } from "@/components/ErrorState";
import { useTheme } from "@/hooks/useTheme";
import { usePrograms, useJackrabbitClasses } from "@/hooks/useApi";
import { useAppStore } from "@/stores/appStore";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { ProgramsStackParamList } from "@/navigation/ProgramsStackNavigator";
import type { JackrabbitClass } from "@/types/api";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const CARD_WIDTH = SCREEN_WIDTH - Spacing.xl * 2;
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
type DayKey = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

type ProgramDetailScreenProps = {
  navigation: NativeStackNavigationProp<ProgramsStackParamList, "ProgramDetail">;
  route: RouteProp<ProgramsStackParamList, "ProgramDetail">;
};

export default function ProgramDetailScreen({ navigation, route }: ProgramDetailScreenProps) {
  const { theme, isDark } = useTheme();
  const { programId } = route.params;
  const [selectedDay, setSelectedDay] = useState<string>("All");
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const scrollViewRef = useRef<ScrollView>(null);

  const { data: programs, isLoading: programsLoading, error: programsError, refetch } = usePrograms();
  const { data: allClasses, isLoading: classesLoading } = useJackrabbitClasses();
  const addFavoriteClass = useAppStore((state) => state.addFavoriteClass);
  const removeFavoriteClass = useAppStore((state) => state.removeFavoriteClass);
  const isClassFavorite = useAppStore((state) => state.isClassFavorite);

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

  const availableDays = useMemo(() => {
    const daysSet = new Set<string>();
    classes.forEach((c) => {
      DAYS.forEach((day) => {
        const dayKey = day.toLowerCase() as DayKey;
        if (c.meeting_days[dayKey]) {
          daysSet.add(day);
        }
      });
    });
    return ["All", ...DAYS.filter((d) => daysSet.has(d))];
  }, [classes]);

  const filteredClasses = useMemo(() => {
    if (selectedDay === "All") return classes;
    const dayKey = selectedDay.toLowerCase() as DayKey;
    return classes.filter((c) => c.meeting_days[dayKey]);
  }, [classes, selectedDay]);

  const handleDayChange = (day: string) => {
    setSelectedDay(day);
    setCurrentCardIndex(0);
    scrollViewRef.current?.scrollTo({ x: 0, animated: true });
  };

  const handleScroll = (event: any) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / (CARD_WIDTH + Spacing.md));
    setCurrentCardIndex(index);
  };

  const handleRegister = async (registrationLink: string) => {
    try {
      if (Platform.OS === "web") {
        Linking.openURL(registrationLink);
      } else {
        await WebBrowser.openBrowserAsync(registrationLink);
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
        <ThemedText type="h3" style={styles.sectionTitle}>
          Available Classes
        </ThemedText>
        
        {classes.length > 0 ? (
          <View style={styles.dayFilterContainer}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.dayFilterScroll}
            >
              {availableDays.map((day) => (
                <FilterChip
                  key={day}
                  label={day}
                  selected={selectedDay === day}
                  onPress={() => handleDayChange(day)}
                />
              ))}
            </ScrollView>
          </View>
        ) : null}
        
        {classesLoading ? (
          <>
            <CardSkeleton />
            <CardSkeleton />
          </>
        ) : filteredClasses.length > 0 ? (
          <>
            <ScrollView
              ref={scrollViewRef}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onScroll={handleScroll}
              scrollEventThrottle={16}
              decelerationRate="fast"
              snapToInterval={CARD_WIDTH + Spacing.md}
              snapToAlignment="start"
              contentContainerStyle={styles.carouselContainer}
            >
              {filteredClasses.map((classItem, index) => (
                <View key={classItem.id} style={[styles.carouselCard, { width: CARD_WIDTH }]}>
                  <Card style={styles.classCard}>
                    <View style={styles.classHeader}>
                      <View style={styles.classInfo}>
                        <View style={styles.classTitleRow}>
                          <ThemedText type="h4" style={styles.classTitle}>{classItem.name}</ThemedText>
                          <Pressable
                            onPress={() => handleToggleFavorite(classItem.id, classItem.name)}
                            hitSlop={8}
                            style={styles.favoriteButton}
                          >
                            <Feather
                              name={isClassFavorite(classItem.id) ? "heart" : "heart"}
                              size={20}
                              color={isClassFavorite(classItem.id) ? theme.error : theme.textSecondary}
                              style={{ opacity: isClassFavorite(classItem.id) ? 1 : 0.5 }}
                            />
                          </Pressable>
                        </View>
                        <View style={styles.classMeta}>
                          <View style={styles.metaRow}>
                            <Feather name="calendar" size={14} color={theme.textSecondary} />
                            <ThemedText secondary style={styles.metaText}>
                              {formatMeetingDays(classItem.meeting_days)}
                            </ThemedText>
                          </View>
                          <View style={styles.metaRow}>
                            <Feather name="clock" size={14} color={theme.textSecondary} />
                            <ThemedText secondary style={styles.metaText}>
                              {classItem.start_time} - {classItem.end_time}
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
                        <ThemedText type="h3" style={{ color: theme.primary }}>
                          ${classItem.tuition.fee}
                        </ThemedText>
                        <ThemedText secondary style={styles.priceNote}>
                          /month
                        </ThemedText>
                      </View>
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
                          onPress={() => handleRegister(classItem.online_reg_link)}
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
                          onPress={() => handleRegister(classItem.online_reg_link)}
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
                  </Card>
                </View>
              ))}
            </ScrollView>
            
            {filteredClasses.length > 1 ? (
              <View style={styles.paginationContainer}>
                {filteredClasses.map((_, index) => (
                  <View
                    key={index}
                    style={[
                      styles.paginationDot,
                      {
                        backgroundColor: index === currentCardIndex ? theme.primary : theme.border,
                      },
                    ]}
                  />
                ))}
              </View>
            ) : null}
            
            <ThemedText secondary style={styles.swipeHint}>
              {filteredClasses.length > 1 ? `Swipe to see ${filteredClasses.length} classes` : "1 class available"}
            </ThemedText>
          </>
        ) : classes.length > 0 ? (
          <Card>
            <View style={styles.noClassesContainer}>
              <Feather name="calendar" size={24} color={theme.textSecondary} />
              <ThemedText secondary style={styles.noClassesText}>
                No classes on {selectedDay}. Try another day.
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
  sectionTitle: {
    marginBottom: Spacing.lg,
  },
  description: {
    lineHeight: 24,
  },
  classCard: {
    marginBottom: Spacing.md,
  },
  classHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: Spacing.lg,
  },
  classInfo: {
    flex: 1,
    marginRight: Spacing.md,
  },
  classTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  classTitle: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  favoriteButton: {
    padding: Spacing.xs,
  },
  classMeta: {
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
  classFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: "rgba(128,128,128,0.1)",
  },
  priceContainer: {
    flexDirection: "row",
    alignItems: "baseline",
  },
  priceNote: {
    fontSize: 14,
    marginLeft: Spacing.xs,
  },
  registerButton: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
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
  },
  waitlistButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
  dayFilterContainer: {
    marginBottom: Spacing.lg,
    marginHorizontal: -Spacing.xl,
  },
  dayFilterScroll: {
    paddingHorizontal: Spacing.xl,
    gap: Spacing.sm,
  },
  carouselContainer: {
    paddingRight: Spacing.md,
  },
  carouselCard: {
    marginRight: Spacing.md,
  },
  paginationContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: Spacing.md,
    gap: Spacing.xs,
  },
  paginationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  swipeHint: {
    textAlign: "center",
    fontSize: 13,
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
