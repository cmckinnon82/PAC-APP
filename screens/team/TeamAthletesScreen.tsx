import React, { useState, useMemo } from "react";
import {
  View,
  StyleSheet,
  FlatList,
  TextInput,
  Pressable,
  ActivityIndicator,
  RefreshControl,
  Modal,
  TouchableWithoutFeedback,
  ScrollView,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import { useTheme } from "@/hooks/useTheme";
import { useScreenInsets } from "@/hooks/useScreenInsets";
import { useTeamAthletes, useAllTeamAthletes, useTeamGroups } from "@/hooks/useTeamApi";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { TeamAthlete } from "@/types/teamApi";

const LEVEL_COLORS: Record<string, string> = {
  "Level 1": "#EC4899",
  "Level 2": "#EC4899",
  "Level 3": "#EC4899",
  "Level 4": "#8B5CF6",
  "Level 5": "#8B5CF6",
  "Level 6": "#3B82F6",
  "Level 7": "#3B82F6",
  "Level 8": "#3B82F6",
  "Level 9": "#10B981",
  "Level 10": "#10B981",
  "Bronze": "#F59E0B",
  "Silver": "#6B7280",
  "Gold": "#F59E0B",
  "Platinum": "#8B5CF6",
  "Diamond": "#3B82F6",
};

export default function TeamAthletesScreen() {
  const { theme, isDark } = useTheme();
  const { paddingTop, paddingBottom } = useScreenInsets();
  const navigation = useNavigation<NativeStackNavigationProp<any>>();

  const [viewMode, setViewMode] = useState<"directory" | "my-athletes">("directory");
  
  const { data: myAthletes, isLoading: isLoadingMy, error: errorMy, refetch: refetchMy, isRefetching: isRefetchingMy } = useTeamAthletes();
  const { data: allAthletes, isLoading: isLoadingAll, error: errorAll, refetch: refetchAll, isRefetching: isRefetchingAll } = useAllTeamAthletes();
  const { data: groups } = useTeamGroups();

  const athletes = viewMode === "directory" ? allAthletes : myAthletes;
  const isLoading = viewMode === "directory" ? isLoadingAll : isLoadingMy;
  const error = viewMode === "directory" ? errorAll : errorMy;
  const refetch = viewMode === "directory" ? refetchAll : refetchMy;
  const isRefetching = viewMode === "directory" ? isRefetchingAll : isRefetchingMy;

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTeam, setSelectedTeam] = useState("All Teams");
  const [selectedLevel, setSelectedLevel] = useState("All Levels");
  const [activePicker, setActivePicker] = useState<"view" | "level" | null>(null);
  const [selectedAthlete, setSelectedAthlete] = useState<TeamAthlete | null>(null);

  const goBack = () => {
    navigation.goBack();
  };

  const teams = useMemo(() => {
    const teamNames = new Set<string>();
    athletes?.forEach(a => {
      a.accessGroupNames?.forEach(name => teamNames.add(name));
    });
    return ["All Teams", ...Array.from(teamNames).sort()];
  }, [athletes]);

  const levels = useMemo(() => {
    const levelNames = new Set<string>();
    
    athletes?.forEach(a => {
      if (a.level) {
        levelNames.add(a.level);
      }
      if (a.levelName) {
        levelNames.add(a.levelName);
      }
    });
    
    const sortedLevels = Array.from(levelNames).sort((a, b) => {
      const levelOrder = ["Level 1", "Level 2", "Level 3", "Level 4", "Level 5", 
        "Level 6", "Level 7", "Level 8", "Level 9", "Level 10",
        "Bronze", "Silver", "Gold", "Platinum", "Diamond"];
      const aIdx = levelOrder.findIndex(l => a.toLowerCase() === l.toLowerCase());
      const bIdx = levelOrder.findIndex(l => b.toLowerCase() === l.toLowerCase());
      if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx;
      if (aIdx !== -1) return -1;
      if (bIdx !== -1) return 1;
      return a.localeCompare(b);
    });
    return ["All Levels", ...sortedLevels];
  }, [athletes]);

  const filteredAthletes = useMemo(() => {
    if (!athletes) return [];
    return athletes.filter(athlete => {
      const matchesSearch = searchQuery === "" ||
        `${athlete.firstName} ${athlete.lastName}`.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesTeam = selectedTeam === "All Teams" || 
        athlete.accessGroupNames?.includes(selectedTeam);
      const matchesLevel = selectedLevel === "All Levels" || 
        athlete.level === selectedLevel ||
        athlete.levelName === selectedLevel;
      return matchesSearch && matchesTeam && matchesLevel;
    });
  }, [athletes, searchQuery, selectedTeam, selectedLevel]);

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  const getAvatarColor = (name: string) => {
    const colors = ["#EC4899", "#F59E0B", "#10B981", "#3B82F6", "#8B5CF6"];
    const index = name.charCodeAt(0) % colors.length;
    return colors[index];
  };

  const renderAthlete = ({ item }: { item: TeamAthlete }) => {
    const avatarColor = getAvatarColor(item.firstName);
    const athleteLevel = item.level || item.levelName;
    const levelColor = LEVEL_COLORS[athleteLevel || ""] || theme.primary;
    const teamDisplay = item.accessGroupNames?.join(", ") || "";

    return (
      <Pressable onPress={() => setSelectedAthlete(item)}>
        <Card style={styles.athleteCard}>
          {athleteLevel ? (
            <View style={[styles.levelBadge, { backgroundColor: `${levelColor}15` }]}>
              <ThemedText style={[styles.levelText, { color: levelColor }]}>
                {athleteLevel}
              </ThemedText>
            </View>
          ) : null}
          
          {item.photoUrl ? (
            <Image
              source={{ uri: item.photoUrl }}
              style={styles.avatarImage}
              contentFit="cover"
              transition={200}
            />
          ) : (
            <View style={[styles.avatar, { backgroundColor: avatarColor }]}>
              <ThemedText style={styles.avatarText}>
                {getInitials(item.firstName, item.lastName)}
              </ThemedText>
            </View>
          )}

          <ThemedText style={styles.athleteName} numberOfLines={1}>
            {item.firstName} {item.lastName}
          </ThemedText>
          <ThemedText secondary style={styles.teamName} numberOfLines={1}>
            {teamDisplay}
          </ThemedText>
        </Card>
      </Pressable>
    );
  };

  const renderAthleteDetailModal = () => {
    if (!selectedAthlete) return null;
    
    const avatarColor = getAvatarColor(selectedAthlete.firstName);
    const athleteLevel = selectedAthlete.level || selectedAthlete.levelName;
    const levelColor = LEVEL_COLORS[athleteLevel || ""] || theme.primary;
    const teamDisplay = selectedAthlete.accessGroupNames?.join(", ") || "";
    const guardianDisplay = selectedAthlete.guardianNames?.join(", ");

    return (
      <Modal
        visible={!!selectedAthlete}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedAthlete(null)}
      >
        <View style={styles.detailModalOverlay}>
          <Pressable style={styles.detailModalBackdrop} onPress={() => setSelectedAthlete(null)} />
          <View style={[styles.detailModalContent, { backgroundColor: theme.backgroundRoot }]}>
            <Pressable 
              onPress={() => setSelectedAthlete(null)} 
              style={[styles.detailCloseButton, { backgroundColor: theme.backgroundSecondary }]}
            >
              <Feather name="x" size={24} color={theme.text} />
            </Pressable>
            
            {selectedAthlete.photoUrl ? (
              <Image
                source={{ uri: selectedAthlete.photoUrl }}
                style={styles.detailAvatarImage}
                contentFit="cover"
                transition={300}
              />
            ) : (
              <View style={[styles.detailAvatar, { backgroundColor: avatarColor }]}>
                <ThemedText style={styles.detailAvatarText}>
                  {getInitials(selectedAthlete.firstName, selectedAthlete.lastName)}
                </ThemedText>
              </View>
            )}
            
            <ThemedText style={styles.detailName}>
              {selectedAthlete.firstName} {selectedAthlete.lastName}
            </ThemedText>
            
            {athleteLevel ? (
              <View style={[styles.detailLevelBadge, { backgroundColor: `${levelColor}20` }]}>
                <ThemedText style={[styles.detailLevelText, { color: levelColor }]}>
                  {athleteLevel}
                </ThemedText>
              </View>
            ) : null}
            
            {teamDisplay ? (
              <View style={styles.detailInfoRow}>
                <Feather name="users" size={16} color={theme.textSecondary} />
                <ThemedText secondary style={styles.detailInfoText}>
                  {teamDisplay}
                </ThemedText>
              </View>
            ) : null}
            
            {guardianDisplay ? (
              <View style={styles.detailInfoRow}>
                <Feather name="user" size={16} color={theme.textSecondary} />
                <ThemedText secondary style={styles.detailInfoText}>
                  Guardian: {guardianDisplay}
                </ThemedText>
              </View>
            ) : null}
          </View>
        </View>
      </Modal>
    );
  };

  const renderPickerModal = (
    title: string,
    options: string[],
    selected: string,
    onSelect: (value: string) => void,
    pickerType: "view" | "level"
  ) => (
    <Modal
      visible={activePicker === pickerType}
      transparent
      animationType="fade"
      onRequestClose={() => setActivePicker(null)}
    >
      <TouchableWithoutFeedback onPress={() => setActivePicker(null)}>
        <View style={styles.modalOverlay}>
          <TouchableWithoutFeedback>
            <View style={[styles.modalContent, { backgroundColor: theme.backgroundRoot }]}>
              <View style={styles.modalHeader}>
                <ThemedText style={styles.modalTitle}>{title}</ThemedText>
                <Pressable onPress={() => setActivePicker(null)} style={styles.modalCloseButton}>
                  <Feather name="x" size={24} color={theme.text} />
                </Pressable>
              </View>
              <ScrollView style={styles.modalOptions}>
                {options.map((option) => (
                  <Pressable
                    key={option}
                    style={[
                      styles.modalOption,
                      selected === option && { backgroundColor: `${theme.primary}15` },
                    ]}
                    onPress={() => {
                      onSelect(option);
                      setActivePicker(null);
                    }}
                  >
                    <ThemedText style={[styles.modalOptionText, selected === option && { color: theme.primary, fontWeight: "600" }]}>
                      {option}
                    </ThemedText>
                    {selected === option ? (
                      <Feather name="check" size={20} color={theme.primary} />
                    ) : null}
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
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
              onPress={() => setActivePicker("view")}
            >
              <ThemedText style={[styles.filterButtonText, { color: theme.primary }]}>
                {viewMode === "directory" ? "Team Directory" : "My Athletes"}
              </ThemedText>
              <Feather name="chevron-down" size={18} color={theme.primary} />
            </Pressable>
          </View>

          <View style={styles.filterContainer}>
            <Pressable
              style={[styles.filterButton, { borderColor: theme.border }]}
              onPress={() => setActivePicker("level")}
            >
              <ThemedText style={styles.filterButtonText}>
                {selectedLevel}
              </ThemedText>
              <Feather name="chevron-down" size={18} color={theme.textSecondary} />
            </Pressable>
          </View>
        </View>

        <View style={styles.listWrapper}>
          {isLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={theme.primary} />
              <ThemedText secondary style={styles.loadingText}>Loading athletes...</ThemedText>
            </View>
          ) : error ? (
            <View style={styles.emptyState}>
              <Feather name="alert-circle" size={48} color={theme.error} />
              <ThemedText style={styles.emptyTitle}>Unable to Load Athletes</ThemedText>
              <ThemedText secondary style={styles.emptyDescription}>
                Please check your connection and try again
              </ThemedText>
              <Pressable
                onPress={() => refetch()}
                style={[styles.retryButton, { backgroundColor: theme.primary }]}
              >
                <ThemedText style={styles.retryButtonText}>Retry</ThemedText>
              </Pressable>
            </View>
          ) : (
            <FlatList
              data={filteredAthletes}
              renderItem={renderAthlete}
              keyExtractor={(item) => String(item.id)}
              numColumns={2}
              contentContainerStyle={[styles.listContent, { paddingBottom }]}
              columnWrapperStyle={styles.row}
              refreshControl={
                <RefreshControl
                  refreshing={isRefetching}
                  onRefresh={refetch}
                  tintColor={theme.primary}
                  colors={[theme.primary]}
                />
              }
              ListEmptyComponent={
              <View style={styles.emptyState}>
                <Feather name="users" size={48} color={theme.textSecondary} />
                <ThemedText style={styles.emptyTitle}>No Athletes Found</ThemedText>
                <ThemedText secondary style={styles.emptyDescription}>
                  {searchQuery || selectedTeam !== "All Teams" || selectedLevel !== "All Levels"
                    ? "Try adjusting your search or filters"
                    : "No athletes are associated with your account"}
                </ThemedText>
              </View>
            }
          />
          )}
        </View>
      </View>

      {renderPickerModal(
        "View Athletes",
        ["Team Directory", "My Athletes"],
        viewMode === "directory" ? "Team Directory" : "My Athletes",
        (value) => setViewMode(value === "Team Directory" ? "directory" : "my-athletes"),
        "view"
      )}
      
      {renderPickerModal(
        "Filter by Level",
        levels,
        selectedLevel,
        setSelectedLevel,
        "level"
      )}

      {renderAthleteDetailModal()}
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
    zIndex: 100,
    position: "relative",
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
  listWrapper: {
    flex: 1,
    zIndex: 0,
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
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.md,
  },
  avatarImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
    marginBottom: Spacing.md,
  },
  avatarText: {
    color: "#FFFFFF",
    fontSize: 28,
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
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing["2xl"] * 2,
  },
  loadingText: {
    marginTop: Spacing.md,
    fontSize: 14,
  },
  retryButton: {
    marginTop: Spacing.lg,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  retryButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: Spacing.xl,
  },
  modalContent: {
    width: "100%",
    maxWidth: 360,
    maxHeight: "60%",
    borderRadius: BorderRadius.xl,
    overflow: "hidden",
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0, 0, 0, 0.1)",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "600",
  },
  modalCloseButton: {
    padding: Spacing.xs,
  },
  modalOptions: {
    maxHeight: 300,
  },
  modalOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0, 0, 0, 0.05)",
  },
  modalOptionText: {
    fontSize: 16,
  },
  detailModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.75)",
    justifyContent: "center",
    alignItems: "center",
  },
  detailModalBackdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  detailModalContent: {
    width: "85%",
    maxWidth: 340,
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
    alignItems: "center",
  },
  detailCloseButton: {
    position: "absolute",
    top: Spacing.md,
    right: Spacing.md,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },
  detailAvatarImage: {
    width: 160,
    height: 160,
    borderRadius: 80,
    marginBottom: Spacing.lg,
  },
  detailAvatar: {
    width: 160,
    height: 160,
    borderRadius: 80,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.lg,
  },
  detailAvatarText: {
    fontSize: 56,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  detailName: {
    fontSize: 24,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: Spacing.sm,
  },
  detailLevelBadge: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.lg,
  },
  detailLevelText: {
    fontSize: 16,
    fontWeight: "600",
  },
  detailInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  detailInfoText: {
    fontSize: 14,
  },
});
