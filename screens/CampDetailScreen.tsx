import React from "react";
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
import { useCamps, useCampOptions } from "@/hooks/useApi";
import { useAppStore } from "@/stores/appStore";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { CampsStackParamList } from "@/navigation/CampsStackNavigator";
import type { CampOption } from "@/types/api";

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
  const { data: campOptions, isLoading: optionsLoading, error: optionsError } = useCampOptions(campId);
  
  const addFavoriteClass = useAppStore((state) => state.addFavoriteClass);
  const removeFavoriteClass = useAppStore((state) => state.removeFavoriteClass);
  const isClassFavorite = useAppStore((state) => state.isClassFavorite);

  const camp = camps?.find((c) => String(c.id) === String(campId));

  const parseLocalDate = (dateString: string): Date => {
    if (!dateString) return new Date();
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
      const [year, month, day] = dateString.split("-").map(Number);
      return new Date(year, month - 1, day);
    }
    return new Date(dateString);
  };

  const handleToggleFavorite = (optionId: number, optionName: string) => {
    const favoriteId = `camp-option-${optionId}`;
    if (isClassFavorite(favoriteId)) {
      removeFavoriteClass(favoriteId);
    } else {
      addFavoriteClass(favoriteId, optionName, camp?.name || "Camp");
    }
  };

  const buildRegistrationUrl = (jackrabbitCategory: string, isWaitlist: boolean = false) => {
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

  const handleRegister = async (option: CampOption) => {
    try {
      const isWaitlist = option.spotsAvailable <= 0;
      const registrationUrl = buildRegistrationUrl(option.jackrabbitCategory, isWaitlist);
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

  if (campsError || optionsError) {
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
          Registration Options
        </ThemedText>
        {optionsLoading ? (
          <>
            <CardSkeleton />
            <CardSkeleton />
          </>
        ) : campOptions && campOptions.length > 0 ? (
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
                      onPress={() => handleToggleFavorite(option.id, option.name)}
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
                      onPress={() => handleRegister(option)}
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
