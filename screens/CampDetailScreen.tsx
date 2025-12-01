import React, { useMemo } from "react";
import { View, StyleSheet, ImageBackground, Pressable, Linking, Platform, ScrollView } from "react-native";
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
import { useCamps, useCampOptions, useJackrabbitClasses } from "@/hooks/useApi";
import { useAppStore } from "@/stores/appStore";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { CampsStackParamList } from "@/navigation/CampsStackNavigator";
import type { CampOption, JackrabbitClass } from "@/types/api";

const JACKRABBIT_BASE_URL = "https://app.jackrabbitclass.com/regv2.asp";
const JACKRABBIT_ORG_ID = "507514";

type CampDetailScreenProps = {
  navigation: NativeStackNavigationProp<CampsStackParamList, "CampDetail">;
  route: RouteProp<CampsStackParamList, "CampDetail">;
};

export default function CampDetailScreen({ navigation, route }: CampDetailScreenProps) {
  const { theme } = useTheme();
  const { campId } = route.params;

  const { data: camps, isLoading: campsLoading, error: campsError, refetch } = useCamps();
  const { data: campOptions, isLoading: optionsLoading } = useCampOptions(campId);
  const { data: allClasses, isLoading: classesLoading } = useJackrabbitClasses();
  
  const addFavoriteClass = useAppStore((state) => state.addFavoriteClass);
  const removeFavoriteClass = useAppStore((state) => state.removeFavoriteClass);
  const isClassFavorite = useAppStore((state) => state.isClassFavorite);
  const timeFormat = useAppStore((state) => state.timeFormat);
  const use12Hour = timeFormat === "12h";

  const camp = camps?.find((c) => String(c.id) === String(campId));

  const parseLocalDate = (dateString: string): Date => {
    if (!dateString) return new Date();
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
      const [year, month, day] = dateString.split("-").map(Number);
      return new Date(year, month - 1, day);
    }
    return new Date(dateString);
  };

  const getDaysBetween = (startDate: string, endDate: string): Date[] => {
    const start = parseLocalDate(startDate);
    const end = parseLocalDate(endDate);
    const days: Date[] = [];
    const current = new Date(start);
    while (current <= end) {
      days.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }
    return days;
  };

  const getPerDayOpenings = (totalOpenings: number, numDays: number): number => {
    if (numDays <= 0) return totalOpenings;
    return Math.round(totalOpenings / numDays);
  };

  const matchedClasses = useMemo(() => {
    if (!allClasses || !camp) return [];
    
    const cat1 = camp.jackrabbitCategory1?.toLowerCase();
    const cat2 = camp.jackrabbitCategory2?.toLowerCase();
    const cat3 = camp.jackrabbitCategory3?.toLowerCase();
    
    if (!cat1 && !cat3) return [];
    
    return allClasses.filter((c) => {
      const classCategory1 = c.category1?.toLowerCase() || "";
      const classCategory2 = c.category2?.toLowerCase() || "";
      const classCategory3 = c.category3?.toLowerCase() || "";
      
      const cat1Match = cat1 ? classCategory1 === cat1 : true;
      const cat2Match = cat2 ? classCategory2 === cat2 : true;
      const cat3Match = cat3 ? classCategory3 === cat3 : true;
      
      if (cat1 && cat3) {
        return cat1Match && cat3Match;
      } else if (cat1) {
        return cat1Match;
      } else if (cat3) {
        return cat3Match;
      }
      return false;
    }).sort((a, b) => {
      const dateA = parseLocalDate(a.start_date).getTime();
      const dateB = parseLocalDate(b.start_date).getTime();
      return dateA - dateB;
    });
  }, [allClasses, camp]);

  const hasOptions = campOptions && campOptions.length > 0;
  const hasClasses = matchedClasses.length > 0;
  const isLoadingData = optionsLoading || classesLoading;

  const parseIsoAge = (ageString: string | undefined): number | null => {
    if (!ageString) return null;
    const match = ageString.match(/P(\d+)Y(\d+)?M?/);
    if (match) {
      const years = parseInt(match[1], 10);
      return years;
    }
    const numericMatch = ageString.match(/^(\d+)$/);
    if (numericMatch) {
      return parseInt(numericMatch[1], 10);
    }
    return null;
  };

  const computedAgeRange = useMemo(() => {
    if (!matchedClasses || matchedClasses.length === 0) {
      return camp?.ageRange || "All Ages";
    }
    
    let minAge: number | null = null;
    let maxAge: number | null = null;
    
    matchedClasses.forEach((c) => {
      const parsedMin = parseIsoAge(c.min_age);
      const parsedMax = parseIsoAge(c.max_age);
      
      if (parsedMin !== null) {
        if (minAge === null || parsedMin < minAge) {
          minAge = parsedMin;
        }
      }
      if (parsedMax !== null) {
        if (maxAge === null || parsedMax > maxAge) {
          maxAge = parsedMax;
        }
      }
    });
    
    if (minAge !== null && maxAge !== null) {
      return `${minAge}-${maxAge}`;
    } else if (minAge !== null) {
      return `${minAge}+`;
    } else if (maxAge !== null) {
      return `Up to ${maxAge}`;
    }
    
    return camp?.ageRange || "All Ages";
  }, [matchedClasses, camp?.ageRange]);

  const handleToggleFavoriteOption = (optionId: number, optionName: string) => {
    const favoriteId = `camp-option-${optionId}`;
    if (isClassFavorite(favoriteId)) {
      removeFavoriteClass(favoriteId);
    } else {
      addFavoriteClass(favoriteId, optionName, camp?.name || "Camp");
    }
  };

  const handleToggleFavoriteClass = (classId: string, className: string) => {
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

  const buildRegistrationUrlForOption = (jackrabbitCategory: string, isWaitlist: boolean = false) => {
    const params = new URLSearchParams({
      id: JACKRABBIT_ORG_ID,
      hc: "",
      initEmpty: "",
      hdrColor: "",
      WL: isWaitlist ? "1" : "0",
      cat1: jackrabbitCategory,
      loc: "",
    });
    return `${JACKRABBIT_BASE_URL}?${params.toString()}`;
  };

  const buildRegistrationUrlForClass = (classId: string, isWaitlist: boolean = false) => {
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

  const handleRegisterOption = async (option: CampOption) => {
    try {
      const isWaitlist = option.spotsAvailable <= 0;
      const registrationUrl = buildRegistrationUrlForOption(option.jackrabbitCategory, isWaitlist);
      if (Platform.OS === "web") {
        Linking.openURL(registrationUrl);
      } else {
        await WebBrowser.openBrowserAsync(registrationUrl);
      }
    } catch (error) {
      console.error("Failed to open registration link:", error);
    }
  };

  const handleRegisterClass = async (classItem: JackrabbitClass) => {
    try {
      const isWaitlist = classItem.openings.calculated_openings <= 0;
      const registrationUrl = buildRegistrationUrlForClass(classItem.id, isWaitlist);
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

  const formatDateRange = (startDate: string, endDate: string) => {
    const start = parseLocalDate(startDate);
    const end = parseLocalDate(endDate);
    
    if (start.getMonth() === end.getMonth()) {
      return `${start.toLocaleDateString("en-US", { month: "short", day: "numeric" })} - ${end.getDate()}`;
    }
    return `${formatDate(startDate)} - ${formatDate(endDate)}`;
  };

  if (campsError) {
    return (
      <ScreenScrollView>
        <ErrorState onRetry={refetch} />
      </ScreenScrollView>
    );
  }

  if (campsLoading || !camp) {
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
              <Badge label={camp.type === "summer" ? "Summer Camp" : "Vacation Camp"} variant="primary" />
            </View>
            <ThemedText type="h1" style={styles.heroTitle}>
              {camp.name}
            </ThemedText>
            {camp.startDate && camp.endDate ? (
              <ThemedText style={styles.heroDate}>
                {formatDateRange(camp.startDate, camp.endDate)}
              </ThemedText>
            ) : null}
            <ThemedText style={styles.heroSubtitle}>
              Ages {computedAgeRange}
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
          Registration Options
        </ThemedText>
        
        {isLoadingData ? (
          <>
            <CardSkeleton />
            <CardSkeleton />
          </>
        ) : hasOptions ? (
          campOptions.map((option) => {
            const favoriteId = `camp-option-${option.id}`;
            const isFavorite = isClassFavorite(favoriteId);
            
            return (
              <Card key={option.id} style={styles.sessionCard}>
                <View style={styles.sessionHeader}>
                  <View style={styles.sessionInfo}>
                    <ThemedText type="h4">{option.name}</ThemedText>
                    <View style={styles.sessionMeta}>
                      <View style={styles.metaRow}>
                        <Feather name="calendar" size={14} color={theme.textSecondary} />
                        <ThemedText secondary style={styles.metaText}>
                          {formatDateRange(option.startDate, option.endDate)}
                        </ThemedText>
                      </View>
                      <View style={styles.metaRow}>
                        <Feather name="clock" size={14} color={theme.textSecondary} />
                        <ThemedText secondary style={styles.metaText}>
                          {option.totalDays} day{option.totalDays !== 1 ? "s" : ""}
                        </ThemedText>
                      </View>
                    </View>
                  </View>
                  <Badge
                    label={option.spotsAvailable > 0 ? `${option.spotsAvailable} spots` : "Full"}
                    variant={option.spotsAvailable > 0 ? "success" : "error"}
                  />
                </View>
                <View style={styles.sessionFooter}>
                  <View style={styles.priceContainer}>
                    <ThemedText type="h3" style={{ color: theme.primary }}>
                      ${option.price}
                    </ThemedText>
                    {option.pricePerDay > 0 ? (
                      <ThemedText secondary style={styles.priceNote}>
                        (${option.pricePerDay}/day)
                      </ThemedText>
                    ) : null}
                  </View>
                  <View style={styles.actionRow}>
                    <Pressable
                      onPress={() => handleToggleFavoriteOption(option.id, option.name)}
                      hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                      style={({ pressed }) => [
                        styles.favoriteButton,
                        { opacity: pressed ? 0.5 : 1 },
                      ]}
                    >
                      {isFavorite ? (
                        <Ionicons name="heart" size={22} color={theme.error} />
                      ) : (
                        <Ionicons name="heart-outline" size={22} color={theme.textSecondary} />
                      )}
                    </Pressable>
                    <Pressable
                      onPress={() => handleRegisterOption(option)}
                      style={({ pressed }) => [
                        styles.registerButton,
                        { 
                          backgroundColor: option.spotsAvailable > 0 ? theme.primary : theme.textSecondary,
                          opacity: pressed ? 0.8 : 1,
                        },
                      ]}
                      accessibilityLabel={option.spotsAvailable > 0 ? "Register for camp" : "Join waitlist"}
                      accessibilityRole="button"
                    >
                      <ThemedText style={styles.registerButtonText}>
                        {option.spotsAvailable > 0 ? "Register" : "Waitlist"}
                      </ThemedText>
                    </Pressable>
                  </View>
                </View>
              </Card>
            );
          })
        ) : hasClasses ? (
          matchedClasses.map((classItem) => {
            const isFavorite = isClassFavorite(classItem.id);
            const totalOpenings = classItem.openings.calculated_openings;
            const days = getDaysBetween(classItem.start_date, classItem.end_date);
            const perDayOpenings = getPerDayOpenings(totalOpenings, days.length);
            const displayTitle = classItem.category2 || classItem.name;
            
            return (
              <Card key={classItem.id} style={styles.sessionCard}>
                <View style={styles.sessionHeader}>
                  <View style={styles.sessionInfo}>
                    <ThemedText type="h4">{displayTitle}</ThemedText>
                    <View style={styles.sessionMeta}>
                      <View style={styles.metaRow}>
                        <Feather name="clock" size={14} color={theme.textSecondary} />
                        <ThemedText secondary style={styles.metaText}>
                          {formatTime(classItem.start_time)} - {formatTime(classItem.end_time)}
                        </ThemedText>
                      </View>
                    </View>
                  </View>
                </View>
                
                <View style={styles.daysCarouselContainer}>
                  <ThemedText secondary style={styles.swipeHint}>
                    Swipe to see daily availability
                  </ThemedText>
                  <ScrollView 
                    horizontal 
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.daysCarousel}
                  >
                    {days.map((day, index) => {
                      const dayName = day.toLocaleDateString("en-US", { weekday: "short" });
                      const dayDate = day.toLocaleDateString("en-US", { month: "short", day: "numeric" });
                      const hasSpots = perDayOpenings > 0;
                      
                      return (
                        <View 
                          key={index} 
                          style={[
                            styles.dayCard,
                            { 
                              backgroundColor: hasSpots 
                                ? "rgba(40, 167, 69, 0.1)" 
                                : "rgba(220, 53, 69, 0.1)",
                              borderColor: hasSpots ? theme.success : theme.error,
                            }
                          ]}
                        >
                          <ThemedText style={styles.dayName}>{dayName}</ThemedText>
                          <ThemedText style={styles.dayDate}>{dayDate}</ThemedText>
                          <ThemedText 
                            style={[
                              styles.daySpots,
                              { color: hasSpots ? theme.success : theme.error }
                            ]}
                          >
                            {hasSpots ? `${perDayOpenings}` : "Full"}
                          </ThemedText>
                          <ThemedText secondary style={styles.spotsLabel}>
                            {hasSpots ? "spots" : ""}
                          </ThemedText>
                        </View>
                      );
                    })}
                  </ScrollView>
                </View>

                <View style={styles.sessionFooter}>
                  <View style={styles.priceContainer}>
                    {(() => {
                      const category2Lower = (classItem.category2 || "").toLowerCase();
                      const classNameLower = (classItem.name || "").toLowerCase();
                      const isFullSummer = category2Lower.includes("10 full weeks") || 
                                           category2Lower.includes("full summer") ||
                                           classNameLower.includes("10 full weeks") ||
                                           classNameLower.includes("full summer");
                      
                      if (isFullSummer) {
                        return (
                          <ThemedText type="h3" style={{ color: theme.primary }}>
                            ${classItem.tuition.fee}
                          </ThemedText>
                        );
                      }
                      
                      const isFullOrHalfDay = category2Lower.includes("full day") || category2Lower.includes("half day");
                      const multiplier = isFullOrHalfDay ? 4 : days.length;
                      const weeklyPrice = classItem.tuition.fee * multiplier;
                      return (
                        <>
                          <ThemedText type="h3" style={{ color: theme.primary }}>
                            ${weeklyPrice.toFixed(2)}
                          </ThemedText>
                          <ThemedText secondary style={styles.priceNote}>
                            (${classItem.tuition.fee}/day)
                          </ThemedText>
                        </>
                      );
                    })()}
                  </View>
                  <View style={styles.actionRow}>
                    <Pressable
                      onPress={() => handleToggleFavoriteClass(classItem.id, classItem.name)}
                      hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                      style={({ pressed }) => [
                        styles.favoriteButton,
                        { opacity: pressed ? 0.5 : 1 },
                      ]}
                    >
                      {isFavorite ? (
                        <Ionicons name="heart" size={22} color={theme.error} />
                      ) : (
                        <Ionicons name="heart-outline" size={22} color={theme.textSecondary} />
                      )}
                    </Pressable>
                    <Pressable
                      onPress={() => handleRegisterClass(classItem)}
                      style={({ pressed }) => [
                        styles.registerButton,
                        { 
                          backgroundColor: perDayOpenings > 0 ? theme.primary : theme.textSecondary,
                          opacity: pressed ? 0.8 : 1,
                        },
                      ]}
                      accessibilityLabel={perDayOpenings > 0 ? "Register for camp" : "Join waitlist"}
                      accessibilityRole="button"
                    >
                      <ThemedText style={styles.registerButtonText}>
                        {perDayOpenings > 0 ? "Register" : "Waitlist"}
                      </ThemedText>
                    </Pressable>
                  </View>
                </View>
              </Card>
            );
          })
        ) : (
          <Card>
            <View style={styles.noSessionsContainer}>
              <Feather name="calendar" size={24} color={theme.textSecondary} />
              <ThemedText secondary style={styles.noSessionsText}>
                No registration options currently available. Check back soon or contact us for more information.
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
              Multi-day discounts available! Register for a full week to save.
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
  heroDate: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "600",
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
    marginBottom: Spacing.md,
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
  daysCarouselContainer: {
    marginBottom: Spacing.md,
  },
  swipeHint: {
    fontSize: 12,
    marginBottom: Spacing.sm,
  },
  daysCarousel: {
    gap: Spacing.sm,
    paddingRight: Spacing.md,
  },
  dayCard: {
    width: 70,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    alignItems: "center",
  },
  dayName: {
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 2,
  },
  dayDate: {
    fontSize: 11,
    marginBottom: Spacing.xs,
  },
  daySpots: {
    fontSize: 18,
    fontWeight: "700",
  },
  spotsLabel: {
    fontSize: 10,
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
