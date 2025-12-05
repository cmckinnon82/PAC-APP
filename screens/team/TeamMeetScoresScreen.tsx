import React, { useState } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
  Alert,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import { useTheme } from "@/hooks/useTheme";
import { useScreenInsets } from "@/hooks/useScreenInsets";
import { useTeamAuthStore } from "@/stores/teamAuthStore";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { TeamStackParamList } from "@/navigation/TeamNavigator";

type RouteParams = RouteProp<TeamStackParamList, "TeamMeetScores">;

interface AthleteScore {
  athleteId: number;
  athleteName: string;
  levelName: string;
  vault?: string;
  bars?: string;
  beam?: string;
  floor?: string;
  allAround?: string;
  placement?: string;
}

const MOCK_ATHLETES: AthleteScore[] = [
  { athleteId: 1, athleteName: "Lilliana LaBarre", levelName: "Level 8" },
  { athleteId: 2, athleteName: "Gia McKinnon", levelName: "Level 8" },
];

export default function TeamMeetScoresScreen() {
  const { theme, isDark } = useTheme();
  const { paddingTop, paddingBottom } = useScreenInsets();
  const navigation = useNavigation<NativeStackNavigationProp<TeamStackParamList>>();
  const route = useRoute<RouteParams>();

  const [scores, setScores] = useState<Record<number, AthleteScore>>(
    MOCK_ATHLETES.reduce((acc, athlete) => {
      acc[athlete.athleteId] = { ...athlete };
      return acc;
    }, {} as Record<number, AthleteScore>)
  );

  const updateScore = (athleteId: number, field: keyof AthleteScore, value: string) => {
    setScores(prev => ({
      ...prev,
      [athleteId]: {
        ...prev[athleteId],
        [field]: value,
      },
    }));
  };

  const calculateAllAround = (athlete: AthleteScore) => {
    const vault = parseFloat(athlete.vault || "0") || 0;
    const bars = parseFloat(athlete.bars || "0") || 0;
    const beam = parseFloat(athlete.beam || "0") || 0;
    const floor = parseFloat(athlete.floor || "0") || 0;
    
    if (vault && bars && beam && floor) {
      return (vault + bars + beam + floor).toFixed(3);
    }
    return "";
  };

  const handleSave = () => {
    Alert.alert("Scores Saved", "Your scores have been submitted successfully.");
    navigation.goBack();
  };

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

      <ScrollView
        style={[styles.content, { backgroundColor: theme.backgroundRoot }]}
        contentContainerStyle={[styles.scrollContent, { paddingBottom }]}
      >
        <ThemedText type="h2" style={styles.title}>Enter Meet Scores</ThemedText>
        <ThemedText secondary style={styles.subtitle}>
          Enter scores for each apparatus (max 10.000)
        </ThemedText>

        {Object.values(scores).map((athlete) => (
          <Card key={athlete.athleteId} style={styles.athleteCard}>
            <View style={styles.athleteHeader}>
              <View style={[styles.athleteAvatar, { backgroundColor: theme.primary }]}>
                <ThemedText style={styles.avatarText}>
                  {athlete.athleteName.charAt(0)}
                </ThemedText>
              </View>
              <View>
                <ThemedText style={styles.athleteName}>{athlete.athleteName}</ThemedText>
                <ThemedText secondary style={styles.levelText}>{athlete.levelName}</ThemedText>
              </View>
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

              <View style={styles.scoreRow}>
                <View style={styles.scoreField}>
                  <ThemedText secondary style={styles.scoreLabel}>All-Around</ThemedText>
                  <View style={[styles.aaDisplay, { backgroundColor: `${theme.primary}10`, borderColor: theme.primary }]}>
                    <ThemedText style={[styles.aaValue, { color: theme.primary }]}>
                      {calculateAllAround(athlete) || "---"}
                    </ThemedText>
                  </View>
                </View>
                <View style={styles.scoreField}>
                  <ThemedText secondary style={styles.scoreLabel}>Placement</ThemedText>
                  <TextInput
                    style={[styles.scoreInput, { backgroundColor: theme.backgroundSecondary, color: theme.text, borderColor: theme.border }]}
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

        <Pressable
          onPress={handleSave}
          style={[styles.saveButton, { backgroundColor: theme.primary }]}
        >
          <Feather name="check" size={20} color="#FFFFFF" />
          <ThemedText style={styles.saveButtonText}>Save Scores</ThemedText>
        </Pressable>
      </ScrollView>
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
  scrollContent: {
    padding: Spacing.lg,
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
  athleteName: {
    fontSize: 16,
    fontWeight: "600",
  },
  levelText: {
    fontSize: 13,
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
