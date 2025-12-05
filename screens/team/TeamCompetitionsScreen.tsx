import React, { useState } from "react";
import { View, StyleSheet, Pressable, RefreshControl } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";

import { ScreenFlatList } from "@/components/ScreenFlatList";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { teamCompetitionsApi } from "@/services/teamApi";
import { Spacing, BorderRadius, Colors, Shadows } from "@/constants/theme";
import { parseLocalDate, getDayOfMonth, getMonthAbbrev, formatDate } from "@/utils/date";
import type { TeamStackParamList } from "@/navigation/TeamStackNavigator";
import type { TeamEvent } from "@/types/team";

type Props = {
  navigation: NativeStackNavigationProp<TeamStackParamList, "TeamCompetitions">;
};

export default function TeamCompetitionsScreen({ navigation }: Props) {
  const { theme, isDark } = useTheme();
  const [refreshing, setRefreshing] = useState(false);

  const { data: competitions, refetch } = useQuery({
    queryKey: ["team-competitions"],
    queryFn: () => teamCompetitionsApi.list(),
    staleTime: 1000 * 60 * 5,
  });

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const renderItem = ({ item }: { item: TeamEvent }) => {
    const startDateStr = item.startDate.split("T")[0];
    const endDateStr = item.endDate.split("T")[0];
    const startDate = parseLocalDate(startDateStr);
    const endDate = parseLocalDate(endDateStr);
    const isMultiDay = startDateStr !== endDateStr;
    const scratchDateStr = item.scratchDate?.split("T")[0];
    const scratchDate = scratchDateStr ? parseLocalDate(scratchDateStr) : null;
    const isScratchSoon = scratchDate && scratchDate.getTime() - Date.now() < 7 * 24 * 60 * 60 * 1000;

    return (
      <Pressable
        onPress={() => navigation.navigate("TeamCompetitionDetail", { competitionId: item.id })}
        style={({ pressed }) => [
          styles.card,
          {
            backgroundColor: theme.backgroundDefault,
            opacity: pressed ? 0.8 : 1,
          },
          !isDark && Shadows.card,
          isDark && { borderWidth: 1, borderColor: theme.border },
        ]}
      >
        <View style={[styles.dateBox, { backgroundColor: `${theme.primary}15` }]}>
          <ThemedText style={[styles.dateDay, { color: theme.primary }]}>
            {getDayOfMonth(startDateStr)}
          </ThemedText>
          <ThemedText style={[styles.dateMonth, { color: theme.primary }]}>
            {getMonthAbbrev(startDateStr)}
          </ThemedText>
          {isMultiDay ? (
            <ThemedText style={[styles.dateRange, { color: theme.primary }]}>
              - {getDayOfMonth(endDateStr)}
            </ThemedText>
          ) : null}
        </View>

        <View style={styles.competitionInfo}>
          <ThemedText style={styles.competitionTitle} numberOfLines={2}>
            {item.title}
          </ThemedText>

          {item.location ? (
            <View style={styles.locationRow}>
              <Feather name="map-pin" size={12} color={theme.textSecondary} />
              <ThemedText secondary style={styles.locationText} numberOfLines={1}>
                {item.location}
              </ThemedText>
            </View>
          ) : null}

          <View style={styles.metaRow}>
            {item.distanceMiles ? (
              <View style={styles.metaItem}>
                <Feather name="navigation" size={12} color={theme.textSecondary} />
                <ThemedText secondary style={styles.metaText}>
                  {item.distanceMiles.toFixed(0)} mi
                </ThemedText>
              </View>
            ) : null}

            {item.schedulingType ? (
              <View style={[styles.scheduleBadge, { backgroundColor: `${theme.primary}10` }]}>
                <ThemedText style={[styles.scheduleText, { color: theme.primary }]}>
                  {item.schedulingType === "level" ? "By Level" : "By Session"}
                </ThemedText>
              </View>
            ) : null}
          </View>

          {scratchDate ? (
            <View style={styles.scratchRow}>
              <Feather
                name="alert-circle"
                size={12}
                color={isScratchSoon ? Colors.warning : theme.textSecondary}
              />
              <ThemedText
                style={[
                  styles.scratchText,
                  { color: isScratchSoon ? Colors.warning : theme.textSecondary },
                ]}
              >
                Scratch by{" "}
                {scratchDate.toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                })}
              </ThemedText>
            </View>
          ) : null}

          {item.athleteRsvps && item.athleteRsvps.length > 0 ? (
            <View style={styles.athletesRow}>
              <Feather name="users" size={12} color={Colors.success} />
              <ThemedText style={[styles.athletesText, { color: Colors.success }]}>
                {item.athleteRsvps.filter((r) => r.status === "yes").length} athletes registered
              </ThemedText>
            </View>
          ) : null}
        </View>

        <Feather name="chevron-right" size={18} color={theme.textSecondary} />
      </Pressable>
    );
  };

  return (
    <ScreenFlatList
      data={competitions || []}
      renderItem={renderItem}
      keyExtractor={(item) => String(item.id)}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
      }
      ListEmptyComponent={
        <View style={styles.emptyState}>
          <Feather name="award" size={48} color={theme.textSecondary} />
          <ThemedText secondary style={styles.emptyText}>
            No competitions scheduled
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
  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.md,
    gap: Spacing.md,
  },
  dateBox: {
    width: 60,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
  },
  dateDay: {
    fontSize: 24,
    fontWeight: "700",
  },
  dateMonth: {
    fontSize: 11,
    fontWeight: "600",
  },
  dateRange: {
    fontSize: 12,
    fontWeight: "500",
    marginTop: 2,
  },
  competitionInfo: {
    flex: 1,
  },
  competitionTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginBottom: 4,
  },
  locationText: {
    fontSize: 13,
    flex: 1,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    marginBottom: Spacing.xs,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  metaText: {
    fontSize: 12,
  },
  scheduleBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.sm,
  },
  scheduleText: {
    fontSize: 11,
    fontWeight: "500",
  },
  scratchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 4,
  },
  scratchText: {
    fontSize: 12,
    fontWeight: "500",
  },
  athletesRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 4,
  },
  athletesText: {
    fontSize: 12,
    fontWeight: "500",
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.xl * 2,
  },
  emptyText: {
    marginTop: Spacing.md,
    fontSize: 16,
  },
});
