import React from "react";
import { View, StyleSheet, Pressable, ActivityIndicator, Linking } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RouteProp } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import { ScreenScrollView } from "@/components/ScreenScrollView";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { useTheme } from "@/hooks/useTheme";
import { teamCompetitionsApi, teamAthletesApi } from "@/services/teamApi";
import { Spacing, BorderRadius, Colors, Shadows } from "@/constants/theme";
import { parseLocalDate, getDayOfMonth, getMonthAbbrev, formatDate } from "@/utils/date";
import type { TeamStackParamList } from "@/navigation/TeamStackNavigator";

type Props = {
  navigation: NativeStackNavigationProp<TeamStackParamList, "TeamCompetitionDetail">;
  route: RouteProp<TeamStackParamList, "TeamCompetitionDetail">;
};

export default function TeamCompetitionDetailScreen({ navigation, route }: Props) {
  const { theme, isDark } = useTheme();
  const { competitionId } = route.params;
  const queryClient = useQueryClient();

  const { data: competition, isLoading } = useQuery({
    queryKey: ["team-competition", competitionId],
    queryFn: () => teamCompetitionsApi.get(competitionId),
  });

  const { data: athletes } = useQuery({
    queryKey: ["team-my-athletes"],
    queryFn: () => teamAthletesApi.getMyAthletes(),
  });

  const rsvpMutation = useMutation({
    mutationFn: ({ athleteId, status }: { athleteId: number; status: "yes" | "no" | "maybe" }) =>
      teamCompetitionsApi.rsvp(competitionId, athleteId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["team-competition", competitionId] });
      queryClient.invalidateQueries({ queryKey: ["team-competitions"] });
    },
  });

  const handleOpenMap = () => {
    if (competition?.address) {
      const url = `https://maps.google.com/?q=${encodeURIComponent(competition.address)}`;
      Linking.openURL(url);
    }
  };

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.backgroundRoot }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  if (!competition) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.backgroundRoot }]}>
        <ThemedText>Competition not found</ThemedText>
      </View>
    );
  }

  const startDateStr = competition.startDate.split("T")[0];
  const endDateStr = competition.endDate.split("T")[0];
  const isMultiDay = startDateStr !== endDateStr;

  return (
    <ScreenScrollView contentContainerStyle={styles.container}>
      <View style={[styles.header, { backgroundColor: theme.primary }]}>
        <View style={styles.headerContent}>
          <View style={styles.awardIcon}>
            <Feather name="award" size={28} color="#fff" />
          </View>
          <ThemedText style={styles.title}>{competition.title}</ThemedText>
          <ThemedText style={styles.dateText}>
            {formatDate(startDateStr, "medium")}
            {isMultiDay ? ` - ${formatDate(endDateStr, "medium")}` : ""}
          </ThemedText>
        </View>
      </View>

      <View style={styles.content}>
        <Card style={styles.infoCard}>
          {competition.location ? (
            <Pressable onPress={handleOpenMap} style={styles.infoRow}>
              <Feather name="map-pin" size={18} color={theme.primary} />
              <View style={styles.infoContent}>
                <ThemedText style={styles.infoLabel}>Location</ThemedText>
                <ThemedText style={[styles.infoValue, { color: theme.primary }]}>
                  {competition.location}
                </ThemedText>
                {competition.address ? (
                  <ThemedText secondary style={styles.addressText}>
                    {competition.address}
                  </ThemedText>
                ) : null}
              </View>
              <Feather name="external-link" size={16} color={theme.textSecondary} />
            </Pressable>
          ) : null}

          {competition.distanceMiles ? (
            <View style={styles.infoRow}>
              <Feather name="navigation" size={18} color={theme.primary} />
              <View style={styles.infoContent}>
                <ThemedText style={styles.infoLabel}>Travel</ThemedText>
                <ThemedText style={styles.infoValue}>
                  {competition.distanceMiles.toFixed(1)} miles
                  {competition.durationMinutes
                    ? ` (~${Math.round(competition.durationMinutes)} min)`
                    : ""}
                </ThemedText>
              </View>
            </View>
          ) : null}

          {competition.scratchDate ? (
            <View style={styles.infoRow}>
              <Feather name="alert-circle" size={18} color={Colors.warning} />
              <View style={styles.infoContent}>
                <ThemedText style={styles.infoLabel}>Scratch Deadline</ThemedText>
                <ThemedText style={[styles.infoValue, { color: Colors.warning }]}>
                  {formatDate(competition.scratchDate.split("T")[0], "medium")}
                </ThemedText>
              </View>
            </View>
          ) : null}
        </Card>

        {competition.schedulingType === "level" && competition.levelSchedules?.length ? (
          <Card style={styles.scheduleCard}>
            <ThemedText style={styles.sectionTitle}>Schedule by Level</ThemedText>
            {competition.levelSchedules.map((schedule) => (
              <View key={schedule.levelId} style={styles.scheduleRow}>
                <View style={[styles.levelBadge, { backgroundColor: `${theme.primary}15` }]}>
                  <ThemedText style={[styles.levelText, { color: theme.primary }]}>
                    {schedule.levelName}
                  </ThemedText>
                </View>
                <View style={styles.scheduleTimesColumn}>
                  <View style={styles.scheduleTimeRow}>
                    <ThemedText secondary style={styles.scheduleLabel}>Warm-up:</ThemedText>
                    <ThemedText style={styles.scheduleTime}>{schedule.warmUpTime}</ThemedText>
                  </View>
                  <View style={styles.scheduleTimeRow}>
                    <ThemedText secondary style={styles.scheduleLabel}>Compete:</ThemedText>
                    <ThemedText style={styles.scheduleTime}>{schedule.competeTime}</ThemedText>
                  </View>
                </View>
                {schedule.notes ? (
                  <ThemedText secondary style={styles.scheduleNotes}>
                    {schedule.notes}
                  </ThemedText>
                ) : null}
              </View>
            ))}
          </Card>
        ) : null}

        {competition.schedulingType === "session" && competition.sessionSchedules?.length ? (
          <Card style={styles.scheduleCard}>
            <ThemedText style={styles.sectionTitle}>Session Schedule</ThemedText>
            {competition.sessionSchedules.map((session) => (
              <View key={session.id} style={styles.sessionRow}>
                <View style={[styles.sessionHeader, { backgroundColor: `${theme.primary}10` }]}>
                  <ThemedText style={styles.sessionName}>
                    {session.sessionName || `Session ${session.sessionNumber}`}
                  </ThemedText>
                  <ThemedText secondary style={styles.sessionTime}>
                    Warm-up: {session.warmUpTime} | Compete: {session.competeTime}
                  </ThemedText>
                </View>
                {session.athletes?.length ? (
                  <View style={styles.sessionAthletes}>
                    {session.athletes.map((athlete) => (
                      <ThemedText key={athlete.id} style={styles.sessionAthlete}>
                        {athlete.firstName} {athlete.lastName} - {athlete.levelName}
                      </ThemedText>
                    ))}
                  </View>
                ) : null}
              </View>
            ))}
          </Card>
        ) : null}

        {competition.rsvpEnabled && athletes && athletes.length > 0 ? (
          <Card style={styles.rsvpCard}>
            <ThemedText style={styles.sectionTitle}>Register Athletes</ThemedText>
            {competition.rsvpDeadline ? (
              <ThemedText secondary style={styles.deadline}>
                Register by {formatDate(competition.rsvpDeadline.split("T")[0], "short")}
              </ThemedText>
            ) : null}

            {athletes.map((athlete) => {
              const rsvp = competition.athleteRsvps?.find((r) => r.athleteId === athlete.id);
              return (
                <View key={athlete.id} style={styles.athleteRsvp}>
                  <View style={styles.athleteInfo}>
                    <ThemedText style={styles.athleteName}>
                      {athlete.firstName} {athlete.lastName}
                    </ThemedText>
                    {athlete.levelName ? (
                      <ThemedText secondary style={styles.athleteLevel}>
                        {athlete.levelName}
                      </ThemedText>
                    ) : null}
                  </View>
                  <View style={styles.rsvpButtons}>
                    {(["yes", "no"] as const).map((status) => (
                      <Pressable
                        key={status}
                        onPress={() => rsvpMutation.mutate({ athleteId: athlete.id, status })}
                        disabled={rsvpMutation.isPending}
                        style={[
                          styles.rsvpButton,
                          {
                            backgroundColor:
                              rsvp?.status === status
                                ? status === "yes"
                                  ? Colors.success
                                  : Colors.error
                                : theme.backgroundAlt,
                            borderColor: status === "yes" ? Colors.success : Colors.error,
                          },
                        ]}
                      >
                        <ThemedText
                          style={[
                            styles.rsvpButtonText,
                            { color: rsvp?.status === status ? "#fff" : theme.text },
                          ]}
                        >
                          {status === "yes" ? "Competing" : "Not Competing"}
                        </ThemedText>
                      </Pressable>
                    ))}
                  </View>
                </View>
              );
            })}
          </Card>
        ) : null}
      </View>
    </ScreenScrollView>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  container: {
    paddingBottom: Spacing.xl,
  },
  header: {
    padding: Spacing.xl,
    alignItems: "center",
  },
  headerContent: {
    alignItems: "center",
  },
  awardIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.md,
  },
  title: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "700",
    textAlign: "center",
  },
  dateText: {
    color: "rgba(255,255,255,0.9)",
    fontSize: 15,
    marginTop: Spacing.xs,
  },
  content: {
    padding: Spacing.lg,
  },
  infoCard: {
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    fontWeight: "500",
    opacity: 0.7,
  },
  infoValue: {
    fontSize: 15,
    fontWeight: "500",
    marginTop: 2,
  },
  addressText: {
    fontSize: 13,
    marginTop: 2,
  },
  scheduleCard: {
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: Spacing.md,
  },
  scheduleRow: {
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.05)",
  },
  levelBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.xs,
  },
  levelText: {
    fontSize: 13,
    fontWeight: "600",
  },
  scheduleTimesColumn: {
    gap: 2,
  },
  scheduleTimeRow: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  scheduleLabel: {
    fontSize: 13,
    width: 70,
  },
  scheduleTime: {
    fontSize: 13,
    fontWeight: "500",
  },
  scheduleNotes: {
    fontSize: 12,
    fontStyle: "italic",
    marginTop: 4,
  },
  sessionRow: {
    marginBottom: Spacing.md,
  },
  sessionHeader: {
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
  sessionName: {
    fontSize: 15,
    fontWeight: "600",
  },
  sessionTime: {
    fontSize: 13,
    marginTop: 2,
  },
  sessionAthletes: {
    paddingLeft: Spacing.md,
    paddingTop: Spacing.sm,
  },
  sessionAthlete: {
    fontSize: 13,
    paddingVertical: 2,
  },
  rsvpCard: {
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  deadline: {
    fontSize: 13,
    marginBottom: Spacing.md,
  },
  athleteRsvp: {
    paddingVertical: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.05)",
  },
  athleteInfo: {
    marginBottom: Spacing.sm,
  },
  athleteName: {
    fontSize: 15,
    fontWeight: "500",
  },
  athleteLevel: {
    fontSize: 12,
    marginTop: 2,
  },
  rsvpButtons: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  rsvpButton: {
    flex: 1,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    alignItems: "center",
  },
  rsvpButtonText: {
    fontSize: 13,
    fontWeight: "500",
  },
});
