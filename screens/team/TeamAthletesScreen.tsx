import React, { useState } from "react";
import { View, StyleSheet, Pressable, RefreshControl } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";

import { ScreenFlatList } from "@/components/ScreenFlatList";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { teamAthletesApi } from "@/services/teamApi";
import { Spacing, BorderRadius, Colors, Shadows } from "@/constants/theme";
import { parseLocalDate } from "@/utils/date";
import type { TeamStackParamList } from "@/navigation/TeamStackNavigator";
import type { Athlete } from "@/types/team";

type Props = {
  navigation: NativeStackNavigationProp<TeamStackParamList, "TeamAthletes">;
};

export default function TeamAthletesScreen({ navigation }: Props) {
  const { theme, isDark } = useTheme();
  const [refreshing, setRefreshing] = useState(false);

  const { data: athletes, refetch } = useQuery({
    queryKey: ["team-my-athletes"],
    queryFn: () => teamAthletesApi.getMyAthletes(),
    staleTime: 1000 * 60 * 5,
  });

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const calculateAge = (birthDate: string): number => {
    const today = new Date();
    const birthDateStr = birthDate.split("T")[0];
    const birth = parseLocalDate(birthDateStr);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  };

  const renderItem = ({ item }: { item: Athlete }) => (
    <Pressable
      style={({ pressed }) => [
        styles.athleteCard,
        {
          backgroundColor: theme.backgroundDefault,
          opacity: pressed ? 0.8 : 1,
        },
        !isDark && Shadows.card,
        isDark && { borderWidth: 1, borderColor: theme.border },
      ]}
    >
      {item.photoUrl ? (
        <Image source={{ uri: item.photoUrl }} style={styles.athletePhoto} contentFit="cover" />
      ) : (
        <View style={[styles.athletePhoto, { backgroundColor: `${theme.primary}20` }]}>
          <ThemedText style={[styles.photoInitials, { color: theme.primary }]}>
            {item.firstName?.[0]}
            {item.lastName?.[0]}
          </ThemedText>
        </View>
      )}

      <View style={styles.athleteInfo}>
        <ThemedText style={styles.athleteName}>
          {item.firstName} {item.lastName}
        </ThemedText>

        <View style={styles.athleteDetails}>
          {item.levelName ? (
            <View style={[styles.levelBadge, { backgroundColor: `${theme.primary}15` }]}>
              <ThemedText style={[styles.levelText, { color: theme.primary }]}>
                {item.levelName}
              </ThemedText>
            </View>
          ) : null}

          {item.birthDate ? (
            <ThemedText secondary style={styles.ageText}>
              Age {calculateAge(item.birthDate)}
            </ThemedText>
          ) : null}
        </View>

        {item.accessGroupNames.length > 0 ? (
          <ThemedText secondary style={styles.groupsText} numberOfLines={1}>
            {item.accessGroupNames.join(", ")}
          </ThemedText>
        ) : null}
      </View>

      <Feather name="chevron-right" size={18} color={theme.textSecondary} />
    </Pressable>
  );

  return (
    <ScreenFlatList
      data={athletes || []}
      renderItem={renderItem}
      keyExtractor={(item) => String(item.id)}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
      }
      ListEmptyComponent={
        <View style={styles.emptyState}>
          <Feather name="users" size={48} color={theme.textSecondary} />
          <ThemedText secondary style={styles.emptyTitle}>
            No Athletes Yet
          </ThemedText>
          <ThemedText secondary style={styles.emptyText}>
            Add your athletes to view their information and manage their team activities.
          </ThemedText>
        </View>
      }
      contentContainerStyle={styles.container}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.lg,
  },
  athleteCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.md,
    gap: Spacing.md,
  },
  athletePhoto: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  photoInitials: {
    fontSize: 20,
    fontWeight: "700",
  },
  athleteInfo: {
    flex: 1,
  },
  athleteName: {
    fontSize: 17,
    fontWeight: "600",
    marginBottom: 4,
  },
  athleteDetails: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: 4,
  },
  levelBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.sm,
  },
  levelText: {
    fontSize: 12,
    fontWeight: "600",
  },
  ageText: {
    fontSize: 13,
  },
  groupsText: {
    fontSize: 12,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.xl * 2,
    paddingHorizontal: Spacing.xl,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginTop: Spacing.md,
    marginBottom: Spacing.xs,
  },
  emptyText: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
  },
});
