import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  StyleSheet,
  TextInput,
  Pressable,
  Alert,
  ActivityIndicator,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { useTheme } from "@/hooks/useTheme";
import { useScreenInsets } from "@/hooks/useScreenInsets";
import { useTeamEventScores, useSubmitScore, useTeamAthletes } from "@/hooks/useTeamApi";
import type { TeamAthlete } from "@/types/teamApi";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { ScreenKeyboardAwareScrollView } from "@/components/ScreenKeyboardAwareScrollView";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { TeamStackParamList } from "@/navigation/TeamNavigator";

const SCORES_CACHE_PREFIX = "team_meet_scores_";

type RouteParams = RouteProp<TeamStackParamList, "TeamMeetScores">;

interface AthleteScoreEntry {
  athleteId: number;
  athleteName: string;
  levelName: string;
  vault: string;
  bars: string;
  beam: string;
  floor: string;
  placement: string;
}

export default function TeamMeetScoresScreen() {
  const { theme, isDark } = useTheme();
  const { paddingTop, paddingBottom } = useScreenInsets();
  const navigation = useNavigation<NativeStackNavigationProp<TeamStackParamList>>();
  const route = useRoute<RouteParams>();

  const { eventId } = route.params;
  
  const { data: scoresData, isLoading: scoresLoading } = useTeamEventScores(eventId);
  const { data: athletes, isLoading: athletesLoading } = useTeamAthletes();
  const submitScore = useSubmitScore(eventId);

  const [scores, setScores] = useState<Record<number, AthleteScoreEntry>>({});
  const [savingAthleteId, setSavingAthleteId] = useState<number | null>(null);
  const [initialized, setInitialized] = useState(false);
  const [currentEventId, setCurrentEventId] = useState<number | null>(null);

  useEffect(() => {
    if (eventId !== currentEventId) {
      setInitialized(false);
      setScores({});
      setCurrentEventId(eventId);
    }
  }, [eventId, currentEventId]);

  const getCacheKey = useCallback(() => `${SCORES_CACHE_PREFIX}${eventId}`, [eventId]);

  const loadCachedScores = useCallback(async (): Promise<Record<number, AthleteScoreEntry> | null> => {
    try {
      const cached = await AsyncStorage.getItem(getCacheKey());
      if (cached) {
        return JSON.parse(cached);
      }
    } catch (error) {
      console.log("[Scores] Failed to load cached scores:", error);
    }
    return null;
  }, [getCacheKey]);

  const saveCachedScores = useCallback(async (scoresToCache: Record<number, AthleteScoreEntry>) => {
    try {
      await AsyncStorage.setItem(getCacheKey(), JSON.stringify(scoresToCache));
      console.log("[Scores] Cached scores locally");
    } catch (error) {
      console.log("[Scores] Failed to cache scores:", error);
    }
  }, [getCacheKey]);

  useEffect(() => {
    const initializeScores = async () => {
      if (athletes && !scoresLoading && !initialized) {
        const cachedScores = await loadCachedScores();
        const newScores: Record<number, AthleteScoreEntry> = {};
        const existingScores = scoresData?.scores || [];
        
        console.log("[Scores] Athletes:", athletes.map(a => ({ id: a.id, name: `${a.firstName} ${a.lastName}` })));
        console.log("[Scores] Server scores:", JSON.stringify(existingScores, null, 2));
        console.log("[Scores] Local cached scores:", cachedScores);
        
        athletes.forEach((athlete: TeamAthlete) => {
          const existingScore = existingScores.find(
            (s) => s.athleteId === athlete.id
          );
          const cachedScore = cachedScores?.[athlete.id];
          
          console.log(`[Scores] Athlete ${athlete.firstName} ${athlete.lastName} (id: ${athlete.id}): server=${JSON.stringify(existingScore)}, cached=${!!cachedScore}`);
          
          if (existingScore) {
            newScores[athlete.id] = {
              athleteId: athlete.id,
              athleteName: `${athlete.firstName} ${athlete.lastName}`,
              levelName: athlete.level || athlete.levelName || "",
              vault: existingScore.vault?.toString() || "",
              bars: existingScore.bars?.toString() || "",
              beam: existingScore.beam?.toString() || "",
              floor: existingScore.floor?.toString() || "",
              placement: existingScore.placement?.toString() || "",
            };
          } else if (cachedScore) {
            newScores[athlete.id] = cachedScore;
          } else {
            newScores[athlete.id] = {
              athleteId: athlete.id,
              athleteName: `${athlete.firstName} ${athlete.lastName}`,
              levelName: athlete.level || athlete.levelName || "",
              vault: "",
              bars: "",
              beam: "",
              floor: "",
              placement: "",
            };
          }
        });
        setScores(newScores);
        setInitialized(true);
      }
    };
    initializeScores();
  }, [athletes, scoresData, scoresLoading, initialized, loadCachedScores]);

  const updateScore = (athleteId: number, field: keyof AthleteScoreEntry, value: string) => {
    setScores(prev => ({
      ...prev,
      [athleteId]: {
        ...prev[athleteId],
        [field]: value,
      },
    }));
  };

  const calculateAllAround = (athlete: AthleteScoreEntry) => {
    const vault = parseFloat(athlete.vault) || 0;
    const bars = parseFloat(athlete.bars) || 0;
    const beam = parseFloat(athlete.beam) || 0;
    const floor = parseFloat(athlete.floor) || 0;
    
    const total = vault + bars + beam + floor;
    if (total > 0) {
      return total.toFixed(3);
    }
    return "";
  };

  const handleSaveAthlete = async (athlete: AthleteScoreEntry) => {
    setSavingAthleteId(athlete.athleteId);
    const scoreData = {
      athleteId: athlete.athleteId,
      vault: athlete.vault ? parseFloat(athlete.vault) : undefined,
      bars: athlete.bars ? parseFloat(athlete.bars) : undefined,
      beam: athlete.beam ? parseFloat(athlete.beam) : undefined,
      floor: athlete.floor ? parseFloat(athlete.floor) : undefined,
      placement: athlete.placement ? parseInt(athlete.placement, 10) : undefined,
    };
    console.log("[Scores] Saving score for athlete:", athlete.athleteName, scoreData);
    
    await saveCachedScores(scores);
    
    try {
      const result = await submitScore.mutateAsync(scoreData);
      console.log("[Scores] Save result:", result);
      Alert.alert("Success", `Scores saved for ${athlete.athleteName}`);
    } catch (error: any) {
      console.error("[Scores] Save error:", error);
      Alert.alert("Saved Locally", `Scores cached locally for ${athlete.athleteName}. Server sync may have failed.`);
    } finally {
      setSavingAthleteId(null);
    }
  };

  const handleSaveAll = async () => {
    const athleteList = Object.values(scores);
    for (const athlete of athleteList) {
      await handleSaveAthlete(athlete);
    }
  };

  const isLoading = scoresLoading || athletesLoading;

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.primary }]}>
        <View style={[styles.header, { paddingTop: paddingTop + Spacing.sm }]}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
            <Feather name="arrow-left" size={24} color="#FFFFFF" />
            <ThemedText style={styles.backText} lightColor="#FFFFFF" darkColor="#FFFFFF">
              Back
            </ThemedText>
          </Pressable>
        </View>
        <View style={[styles.content, styles.loadingContent, { backgroundColor: theme.backgroundRoot }]}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      </View>
    );
  }

  const athleteList = Object.values(scores);

  return (
    <View style={[styles.container, { backgroundColor: theme.primary }]}>
      <View style={[styles.header, { paddingTop: paddingTop + Spacing.sm }]}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
          <Feather name="arrow-left" size={24} color="#FFFFFF" />
          <ThemedText style={styles.backText} lightColor="#FFFFFF" darkColor="#FFFFFF">
            Back
          </ThemedText>
        </Pressable>
      </View>

      <ScreenKeyboardAwareScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom }]}
        style={[styles.content, { backgroundColor: theme.backgroundRoot }]}
      >
        <ThemedText type="h2" style={styles.title}>
          {scoresData?.event?.title || "Enter Meet Scores"}
        </ThemedText>
        <ThemedText secondary style={styles.subtitle}>
          Enter scores for each apparatus (max 10.000)
        </ThemedText>

        {athleteList.length === 0 ? (
          <View style={styles.emptyState}>
            <Feather name="users" size={48} color={theme.textSecondary} />
            <ThemedText secondary style={styles.emptyText}>
              No athletes found to enter scores for.
            </ThemedText>
          </View>
        ) : null}

        {athleteList.map((athlete) => (
          <Card key={athlete.athleteId} style={styles.athleteCard}>
            <View style={styles.athleteHeader}>
              <View style={[styles.athleteAvatar, { backgroundColor: theme.primary }]}>
                <ThemedText style={styles.avatarText}>
                  {athlete.athleteName.charAt(0)}
                </ThemedText>
              </View>
              <View style={styles.athleteHeaderInfo}>
                <ThemedText style={styles.athleteName}>{athlete.athleteName}</ThemedText>
                <ThemedText secondary style={styles.levelText}>{athlete.levelName}</ThemedText>
              </View>
              <Pressable
                onPress={() => handleSaveAthlete(athlete)}
                disabled={savingAthleteId === athlete.athleteId}
                style={[styles.saveAthleteButton, { backgroundColor: `${theme.primary}15` }]}
              >
                {savingAthleteId === athlete.athleteId ? (
                  <ActivityIndicator size="small" color={theme.primary} />
                ) : (
                  <Feather name="save" size={18} color={theme.primary} />
                )}
              </Pressable>
            </View>

            <View style={styles.scoresGrid}>
              <View style={styles.scoreRow}>
                <View style={styles.scoreField}>
                  <ThemedText secondary style={styles.scoreLabel}>Vault</ThemedText>
                  <TextInput
                    style={[styles.scoreInput, { backgroundColor: theme.backgroundSecondary, color: theme.text, borderColor: theme.border }]}
                    value={athlete.vault}
                    onChangeText={(v) => updateScore(athlete.athleteId, "vault", v)}
                    keyboardType="decimal-pad"
                    placeholder="0.000"
                    placeholderTextColor={theme.textSecondary}
                  />
                </View>
                <View style={styles.scoreField}>
                  <ThemedText secondary style={styles.scoreLabel}>Bars</ThemedText>
                  <TextInput
                    style={[styles.scoreInput, { backgroundColor: theme.backgroundSecondary, color: theme.text, borderColor: theme.border }]}
                    value={athlete.bars}
                    onChangeText={(v) => updateScore(athlete.athleteId, "bars", v)}
                    keyboardType="decimal-pad"
                    placeholder="0.000"
                    placeholderTextColor={theme.textSecondary}
                  />
                </View>
              </View>

              <View style={styles.scoreRow}>
                <View style={styles.scoreField}>
                  <ThemedText secondary style={styles.scoreLabel}>Beam</ThemedText>
                  <TextInput
                    style={[styles.scoreInput, { backgroundColor: theme.backgroundSecondary, color: theme.text, borderColor: theme.border }]}
                    value={athlete.beam}
                    onChangeText={(v) => updateScore(athlete.athleteId, "beam", v)}
                    keyboardType="decimal-pad"
                    placeholder="0.000"
                    placeholderTextColor={theme.textSecondary}
                  />
                </View>
                <View style={styles.scoreField}>
                  <ThemedText secondary style={styles.scoreLabel}>Floor</ThemedText>
                  <TextInput
                    style={[styles.scoreInput, { backgroundColor: theme.backgroundSecondary, color: theme.text, borderColor: theme.border }]}
                    value={athlete.floor}
                    onChangeText={(v) => updateScore(athlete.athleteId, "floor", v)}
                    keyboardType="decimal-pad"
                    placeholder="0.000"
                    placeholderTextColor={theme.textSecondary}
                  />
                </View>
              </View>

              <View style={styles.allAroundSection}>
                <ThemedText secondary style={styles.scoreLabel}>All-Around</ThemedText>
                <View style={[styles.aaDisplay, { backgroundColor: `${theme.primary}10`, borderColor: theme.primary }]}>
                  <ThemedText style={[styles.aaValue, { color: theme.primary }]}>
                    {calculateAllAround(athlete) || "---"}
                  </ThemedText>
                </View>
                {calculateAllAround(athlete) ? (
                  <ThemedText secondary style={styles.aaBreakdown}>
                    {athlete.vault || "0"} + {athlete.bars || "0"} + {athlete.beam || "0"} + {athlete.floor || "0"}
                  </ThemedText>
                ) : null}
              </View>

              <View style={styles.placementRow}>
                <View style={styles.placementField}>
                  <ThemedText secondary style={styles.scoreLabel}>Placement</ThemedText>
                  <TextInput
                    style={[styles.scoreInput, styles.placementInput, { backgroundColor: theme.backgroundSecondary, color: theme.text, borderColor: theme.border }]}
                    value={athlete.placement}
                    onChangeText={(v) => updateScore(athlete.athleteId, "placement", v)}
                    keyboardType="number-pad"
                    placeholder="#"
                    placeholderTextColor={theme.textSecondary}
                  />
                </View>
              </View>
            </View>
          </Card>
        ))}

        {athleteList.length > 0 ? (
          <Pressable
            onPress={handleSaveAll}
            style={[styles.saveButton, { backgroundColor: theme.primary }]}
            disabled={savingAthleteId !== null}
          >
            {savingAthleteId !== null ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Feather name="check" size={20} color="#FFFFFF" />
            )}
            <ThemedText style={styles.saveButtonText}>Save All Scores</ThemedText>
          </Pressable>
        ) : null}
      </ScreenKeyboardAwareScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
  },
  backText: {
    fontSize: 16,
    marginLeft: Spacing.sm,
  },
  content: {
    flex: 1,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
  },
  loadingContent: {
    alignItems: "center",
    justifyContent: "center",
  },
  scrollContent: {
    padding: Spacing.lg,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing["2xl"] * 2,
  },
  emptyText: {
    fontSize: 14,
    textAlign: "center",
    marginTop: Spacing.md,
  },
  title: {
    marginBottom: Spacing.xs,
  },
  subtitle: {
    fontSize: 14,
    marginBottom: Spacing.lg,
  },
  athleteCard: {
    marginBottom: Spacing.lg,
  },
  athleteHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.lg,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.05)",
  },
  athleteAvatar: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.full,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  avatarText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "600",
  },
  athleteHeaderInfo: {
    flex: 1,
  },
  athleteName: {
    fontSize: 16,
    fontWeight: "600",
  },
  levelText: {
    fontSize: 13,
  },
  saveAthleteButton: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  scoresGrid: {
    gap: Spacing.md,
  },
  scoreRow: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  scoreField: {
    flex: 1,
  },
  scoreLabel: {
    fontSize: 12,
    marginBottom: Spacing.xs,
  },
  scoreInput: {
    height: 44,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    fontSize: 16,
    textAlign: "center",
  },
  aaDisplay: {
    height: 44,
    borderRadius: BorderRadius.md,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  aaValue: {
    fontSize: 18,
    fontWeight: "700",
  },
  aaBreakdown: {
    fontSize: 11,
    textAlign: "center",
    marginTop: Spacing.xs,
  },
  allAroundSection: {
    alignItems: "center",
    paddingVertical: Spacing.sm,
  },
  placementRow: {
    flexDirection: "row",
    justifyContent: "center",
  },
  placementField: {
    width: "50%",
  },
  placementInput: {
    width: "100%",
  },
  saveButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginTop: Spacing.md,
  },
  saveButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: Spacing.sm,
  },
});
