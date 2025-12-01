import React, { useMemo } from "react";
import { View, StyleSheet, Pressable } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import * as WebBrowser from "expo-web-browser";
import { Platform, Linking } from "react-native";

import { ScreenFlatList } from "@/components/ScreenFlatList";
import { Card } from "@/components/Card";
import { Badge } from "@/components/Badge";
import { ThemedText } from "@/components/ThemedText";
import { EmptyState } from "@/components/EmptyState";
import { CardSkeleton } from "@/components/SkeletonLoader";
import { useTheme } from "@/hooks/useTheme";
import { useAppStore } from "@/stores/appStore";
import { useJackrabbitClasses } from "@/hooks/useApi";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { MoreStackParamList } from "@/navigation/MoreStackNavigator";
import type { JackrabbitClass } from "@/types/api";

const JACKRABBIT_BASE_URL = "https://app.jackrabbitclass.com/regv2.asp";
const JACKRABBIT_ORG_ID = "507514";

type FavoritesScreenProps = {
  navigation: NativeStackNavigationProp<MoreStackParamList, "Favorites">;
};

export default function FavoritesScreen({ navigation }: FavoritesScreenProps) {
  const { theme } = useTheme();
  const favoriteClasses = useAppStore((state) => state.favoriteClasses);
  const removeFavoriteClass = useAppStore((state) => state.removeFavoriteClass);
  const { data: allClasses, isLoading } = useJackrabbitClasses();

  const favoriteClassesWithData = useMemo(() => {
    if (!allClasses) return [];
    return favoriteClasses
      .map((fav) => {
        const classData = allClasses.find((c) => c.id === fav.classId);
        return classData ? { ...classData, programName: fav.programName } : null;
      })
      .filter((c): c is JackrabbitClass & { programName: string } => c !== null);
  }, [favoriteClasses, allClasses]);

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

  const handleRemoveFavorite = (classId: string) => {
    removeFavoriteClass(classId);
  };

  const renderItem = ({ item }: { item: JackrabbitClass & { programName: string } }) => {
    const isWaitlist = item.openings.calculated_openings <= 0;

    return (
      <Card style={styles.classCard}>
        <View style={styles.classHeader}>
          <View style={styles.classInfo}>
            <View style={styles.titleRow}>
              <ThemedText type="h4" style={styles.className}>{item.name}</ThemedText>
              <Pressable
                onPress={() => handleRemoveFavorite(item.id)}
                hitSlop={8}
                style={styles.removeButton}
              >
                <Feather name="heart" size={20} color={theme.error} />
              </Pressable>
            </View>
            <ThemedText secondary style={styles.programName}>{item.programName}</ThemedText>
            <View style={styles.classMeta}>
              <View style={styles.metaRow}>
                <Feather name="calendar" size={14} color={theme.textSecondary} />
                <ThemedText secondary style={styles.metaText}>
                  {formatMeetingDays(item.meeting_days)}
                </ThemedText>
              </View>
              <View style={styles.metaRow}>
                <Feather name="clock" size={14} color={theme.textSecondary} />
                <ThemedText secondary style={styles.metaText}>
                  {item.start_time} - {item.end_time}
                </ThemedText>
              </View>
            </View>
          </View>
          <Badge
            label={
              item.openings.calculated_openings > 0
                ? `${item.openings.calculated_openings} spots`
                : "Waitlist"
            }
            variant={item.openings.calculated_openings > 0 ? "success" : "warning"}
          />
        </View>
        <View style={styles.classFooter}>
          <View style={styles.priceContainer}>
            <ThemedText type="h3" style={{ color: theme.primary }}>
              ${item.tuition.fee}
            </ThemedText>
            <ThemedText secondary style={styles.priceNote}>
              /month
            </ThemedText>
          </View>
          <Pressable
            onPress={() => handleRegister(item.id, isWaitlist)}
            style={({ pressed }) => [
              styles.registerButton,
              {
                backgroundColor: isWaitlist ? "#9CA3AF" : theme.primary,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
            accessibilityLabel={isWaitlist ? "Join waitlist" : "Register for class"}
            accessibilityRole="button"
          >
            <ThemedText style={styles.registerButtonText}>
              {isWaitlist ? "Join Waitlist" : "Register"}
            </ThemedText>
          </Pressable>
        </View>
      </Card>
    );
  };

  const renderHeader = () => (
    <View style={styles.header}>
      <Card style={styles.statsCard}>
        <View style={styles.statsRow}>
          <Feather name="heart" size={24} color={theme.primary} />
          <ThemedText type="h2" style={{ color: theme.primary, marginLeft: Spacing.md }}>
            {favoriteClasses.length}
          </ThemedText>
          <ThemedText secondary style={styles.statLabel}>
            Saved Classes
          </ThemedText>
        </View>
      </Card>
      <ThemedText type="h4" style={styles.sectionTitle}>
        Your Favorite Classes
      </ThemedText>
    </View>
  );

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
      </View>
    );
  }

  if (favoriteClasses.length === 0) {
    return (
      <EmptyState
        icon="heart"
        title="No favorites yet"
        message="Tap the heart icon on classes to save them here for quick access and registration."
      />
    );
  }

  return (
    <ScreenFlatList
      data={favoriteClassesWithData}
      renderItem={renderItem}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={renderHeader}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: Spacing.xl,
  },
  loadingContainer: {
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  header: {
    marginBottom: Spacing.lg,
  },
  statsCard: {
    marginBottom: Spacing.xl,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.sm,
  },
  statLabel: {
    fontSize: 16,
    marginLeft: Spacing.sm,
  },
  sectionTitle: {
    marginBottom: Spacing.md,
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
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  className: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  removeButton: {
    padding: Spacing.xs,
  },
  programName: {
    fontSize: 13,
    marginTop: Spacing.xs,
    marginBottom: Spacing.sm,
  },
  classMeta: {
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
  registerButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
});
