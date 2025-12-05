import React, { useState, useMemo } from "react";
import {
  View,
  StyleSheet,
  FlatList,
  TextInput,
  Pressable,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import { useTheme } from "@/hooks/useTheme";
import { useScreenInsets } from "@/hooks/useScreenInsets";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { Spacing, BorderRadius } from "@/constants/theme";

interface Athlete {
  id: number;
  firstName: string;
  lastName: string;
  levelName?: string;
  teamName?: string;
  photoUrl?: string;
}

const MOCK_ATHLETES: Athlete[] = [
  { id: 1, firstName: "Giodayah", lastName: "Abellard", levelName: "Level 1", teamName: "Girls DP Team" },
  { id: 2, firstName: "Gionayah", lastName: "Abellard", levelName: "Level 1", teamName: "Girls DP Team" },
  { id: 3, firstName: "Daisy", lastName: "Agustynowicz", levelName: "Bronze", teamName: "Xcel Program" },
  { id: 4, firstName: "Orion", lastName: "Almeida", levelName: "Bronze", teamName: "Xcel Program" },
  { id: 5, firstName: "Emma", lastName: "Johnson", levelName: "Gold", teamName: "Xcel Program" },
  { id: 6, firstName: "Sophia", lastName: "Williams", levelName: "Level 6", teamName: "Girls DP Team" },
];

const TEAMS = ["All Teams", "Girls DP Team", "Xcel Program", "Boys Team"];
const LEVELS = ["All Levels", "Level 1", "Level 2", "Bronze", "Silver", "Gold", "Level 6"];

const LEVEL_COLORS: Record<string, string> = {
  "Level 1": "#EC4899",
  "Level 2": "#EC4899",
  "Bronze": "#F59E0B",
  "Silver": "#6B7280",
  "Gold": "#F59E0B",
  "Level 6": "#3B82F6",
};

export default function TeamAthletesScreen() {
  const { theme, isDark } = useTheme();
  const { paddingTop, paddingBottom } = useScreenInsets();
  const navigation = useNavigation<NativeStackNavigationProp<any>>();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTeam, setSelectedTeam] = useState("All Teams");
  const [selectedLevel, setSelectedLevel] = useState("All Levels");
  const [showTeamDropdown, setShowTeamDropdown] = useState(false);
  const [showLevelDropdown, setShowLevelDropdown] = useState(false);

  const goBack = () => {
    navigation.goBack();
  };

  const filteredAthletes = useMemo(() => {
    return MOCK_ATHLETES.filter(athlete => {
      const matchesSearch = searchQuery === "" ||
        `${athlete.firstName} ${athlete.lastName}`.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesTeam = selectedTeam === "All Teams" || athlete.teamName === selectedTeam;
      const matchesLevel = selectedLevel === "All Levels" || athlete.levelName === selectedLevel;
      return matchesSearch && matchesTeam && matchesLevel;
    });
  }, [searchQuery, selectedTeam, selectedLevel]);

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  const getAvatarColor = (name: string) => {
    const colors = ["#EC4899", "#F59E0B", "#10B981", "#3B82F6", "#8B5CF6"];
    const index = name.charCodeAt(0) % colors.length;
    return colors[index];
  };

  const renderAthlete = ({ item }: { item: Athlete }) => {
    const avatarColor = getAvatarColor(item.firstName);
    const levelColor = LEVEL_COLORS[item.levelName || ""] || theme.primary;

    return (
      <Card style={styles.athleteCard}>
        {item.levelName ? (
          <View style={[styles.levelBadge, { backgroundColor: `${levelColor}15` }]}>
            <ThemedText style={[styles.levelText, { color: levelColor }]}>
              {item.levelName}
            </ThemedText>
          </View>
        ) : null}
        
        <View style={[styles.avatar, { backgroundColor: avatarColor }]}>
          <ThemedText style={styles.avatarText}>
            {getInitials(item.firstName, item.lastName)}
          </ThemedText>
        </View>

        <ThemedText style={styles.athleteName} numberOfLines={1}>
          {item.firstName} {item.lastName}
        </ThemedText>
        <ThemedText secondary style={styles.teamName} numberOfLines={1}>
          {item.teamName}
        </ThemedText>
      </Card>
    );
  };

  const renderDropdown = (
    options: string[],
    selected: string,
    onSelect: (value: string) => void,
    onClose: () => void
  ) => (
    <View style={[styles.dropdown, { backgroundColor: theme.backgroundRoot, borderColor: theme.border }]}>
      {options.map((option) => (
        <Pressable
          key={option}
          style={[
            styles.dropdownItem,
            selected === option && { backgroundColor: `${theme.primary}10` },
          ]}
          onPress={() => {
            onSelect(option);
            onClose();
          }}
        >
          <ThemedText style={[styles.dropdownText, selected === option && { color: theme.primary }]}>
            {option}
          </ThemedText>
          {selected === option ? (
            <Feather name="check" size={16} color={theme.primary} />
          ) : null}
        </Pressable>
      ))}
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.primary }]}>
      <View style={[styles.header, { paddingTop: paddingTop + Spacing.sm }]}>
        <View style={styles.headerContent}>
          <Pressable onPress={goBack} style={styles.backButton}>
            <Feather name="arrow-left" size={24} color="#FFFFFF" />
          </Pressable>
          <ThemedText style={styles.headerTitle} lightColor="#FFFFFF" darkColor="#FFFFFF">
            Athletes
          </ThemedText>
          <View style={styles.placeholderButton} />
        </View>
      </View>

      <View style={[styles.content, { backgroundColor: theme.backgroundRoot }]}>
        <View style={styles.searchContainer}>
          <View style={[styles.searchInput, { backgroundColor: theme.backgroundSecondary, borderColor: theme.border }]}>
            <Feather name="search" size={18} color={theme.textSecondary} />
            <TextInput
              style={[styles.searchTextInput, { color: theme.text }]}
              placeholder="Search by name..."
              placeholderTextColor={theme.textSecondary}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
        </View>

        <View style={styles.filterRow}>
          <View style={styles.filterContainer}>
            <Pressable
              style={[styles.filterButton, { borderColor: theme.primary }]}
              onPress={() => {
                setShowTeamDropdown(!showTeamDropdown);
                setShowLevelDropdown(false);
              }}
            >
              <ThemedText style={[styles.filterButtonText, { color: theme.primary }]}>
                {selectedTeam === "All Teams" ? "Team Directory" : selectedTeam}
              </ThemedText>
              <Feather name="chevron-down" size={18} color={theme.primary} />
            </Pressable>
            {showTeamDropdown ? renderDropdown(TEAMS, selectedTeam, setSelectedTeam, () => setShowTeamDropdown(false)) : null}
          </View>

          <View style={styles.filterContainer}>
            <Pressable
              style={[styles.filterButton, { borderColor: theme.border }]}
              onPress={() => {
                setShowLevelDropdown(!showLevelDropdown);
                setShowTeamDropdown(false);
              }}
            >
              <ThemedText style={styles.filterButtonText}>
                {selectedLevel}
              </ThemedText>
              <Feather name="chevron-down" size={18} color={theme.textSecondary} />
            </Pressable>
            {showLevelDropdown ? renderDropdown(LEVELS, selectedLevel, setSelectedLevel, () => setShowLevelDropdown(false)) : null}
          </View>
        </View>

        <FlatList
          data={filteredAthletes}
          renderItem={renderAthlete}
          keyExtractor={(item) => String(item.id)}
          numColumns={2}
          contentContainerStyle={[styles.listContent, { paddingBottom }]}
          columnWrapperStyle={styles.row}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Feather name="users" size={48} color={theme.textSecondary} />
              <ThemedText style={styles.emptyTitle}>No Athletes Found</ThemedText>
              <ThemedText secondary style={styles.emptyDescription}>
                Try adjusting your search or filters
              </ThemedText>
            </View>
          }
        />
      </View>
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
  headerContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backButton: {
    padding: Spacing.xs,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "600",
  },
  placeholderButton: {
    width: 32,
  },
  menuButton: {
    padding: Spacing.xs,
  },
  content: {
    flex: 1,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
  },
  searchContainer: {
    padding: Spacing.lg,
    paddingBottom: Spacing.sm,
  },
  searchInput: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  searchTextInput: {
    flex: 1,
    fontSize: 16,
    marginLeft: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  filterRow: {
    flexDirection: "row",
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
    gap: Spacing.sm,
  },
  filterContainer: {
    flex: 1,
    position: "relative",
    zIndex: 10,
  },
  filterButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: "500",
  },
  dropdown: {
    position: "absolute",
    top: "100%",
    left: 0,
    right: 0,
    marginTop: Spacing.xs,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    zIndex: 100,
  },
  dropdownItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
  },
  dropdownText: {
    fontSize: 14,
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
  },
  row: {
    justifyContent: "space-between",
    marginBottom: Spacing.md,
  },
  athleteCard: {
    width: "48%",
    alignItems: "center",
    padding: Spacing.lg,
    position: "relative",
  },
  levelBadge: {
    position: "absolute",
    top: Spacing.sm,
    right: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.sm,
  },
  levelText: {
    fontSize: 10,
    fontWeight: "600",
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: BorderRadius.full,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.md,
  },
  avatarText: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "600",
  },
  athleteName: {
    fontSize: 14,
    fontWeight: "600",
    textAlign: "center",
    marginBottom: 2,
  },
  teamName: {
    fontSize: 12,
    textAlign: "center",
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing["2xl"] * 2,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  emptyDescription: {
    fontSize: 14,
    textAlign: "center",
  },
});
