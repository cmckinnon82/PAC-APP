import React, { useMemo } from "react";
import { View, StyleSheet, ImageBackground, Pressable, Linking, Platform } from "react-native";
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
import { useCamps } from "@/hooks/useApi";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { CampsStackParamList } from "@/navigation/CampsStackNavigator";

const JACKRABBIT_BASE_URL = "https://app.jackrabbitclass.com/regv2.asp";
const JACKRABBIT_ORG_ID = "507514";

type CampDetailScreenProps = {
  navigation: NativeStackNavigationProp<CampsStackParamList, "CampDetail">;
  route: RouteProp<CampsStackParamList, "CampDetail">;
};

export default function CampDetailScreen({ navigation, route }: CampDetailScreenProps) {
  const { theme } = useTheme();
  const { campId } = route.params;

  const { data: camps, isLoading, error, refetch } = useCamps();

  const camp = useMemo(() => {
    return camps?.find((c) => String(c.id) === String(campId));
  }, [camps, campId]);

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
    const date = new Date(dateString);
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
        {camp.sessions && camp.sessions.length > 0 ? (
          camp.sessions.map((session) => (
            <Card key={session.id} style={styles.sessionCard}>
              <View style={styles.sessionHeader}>
                <View style={styles.sessionInfo}>
                  <ThemedText type="h4">{session.name}</ThemedText>
                  <View style={styles.sessionMeta}>
                    <View style={styles.metaRow}>
                      <Feather name="calendar" size={14} color={theme.textSecondary} />
                      <ThemedText secondary style={styles.metaText}>
                        {formatDate(session.startDate)} - {formatDate(session.endDate)}
                      </ThemedText>
                    </View>
                    <View style={styles.metaRow}>
                      <Feather name="check-circle" size={14} color={theme.textSecondary} />
                      <ThemedText secondary style={styles.metaText}>
                        {session.days.join(", ")}
                      </ThemedText>
                    </View>
                  </View>
                </View>
                <Badge
                  label={session.availability > 0 ? `${session.availability} spots` : "Full"}
                  variant={session.availability > 0 ? "success" : "error"}
                />
              </View>
              <View style={styles.sessionFooter}>
                <View style={styles.priceContainer}>
                  <ThemedText type="h3" style={{ color: theme.primary }}>
                    ${session.price}
                  </ThemedText>
                  {session.multiDayPrice ? (
                    <ThemedText secondary style={styles.priceNote}>
                      (${session.multiDayPrice} for full week)
                    </ThemedText>
                  ) : null}
                </View>
                <Pressable
                  onPress={() => handleRegister(session.id, session.availability <= 0)}
                  style={({ pressed }) => [
                    styles.registerButton,
                    { 
                      backgroundColor: session.availability > 0 ? theme.primary : theme.textSecondary,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}
                  accessibilityLabel={session.availability > 0 ? "Register for session" : "Join waitlist"}
                  accessibilityRole="button"
                >
                  <ThemedText style={styles.registerButtonText}>
                    {session.availability > 0 ? "Register" : "Waitlist"}
                  </ThemedText>
                </Pressable>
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
