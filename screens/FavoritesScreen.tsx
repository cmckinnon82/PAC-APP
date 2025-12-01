import React, { useMemo } from "react";
import { View, StyleSheet } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useNavigation } from "@react-navigation/native";

import { ScreenFlatList } from "@/components/ScreenFlatList";
import { ProgramCard } from "@/components/ProgramCard";
import { CampCard } from "@/components/CampCard";
import { Card } from "@/components/Card";
import { ThemedText } from "@/components/ThemedText";
import { EmptyState } from "@/components/EmptyState";
import { useTheme } from "@/hooks/useTheme";
import { useAppStore } from "@/stores/appStore";
import { usePrograms, useCamps, useJackrabbitClasses } from "@/hooks/useApi";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { MoreStackParamList } from "@/navigation/MoreStackNavigator";
import type { Program, Camp } from "@/types/api";

type FavoritesScreenProps = {
  navigation: NativeStackNavigationProp<MoreStackParamList, "Favorites">;
};

type FavoriteItemDisplay = {
  id: string;
  type: "program" | "camp";
  data: Program | Camp;
};

export default function FavoritesScreen({ navigation }: FavoritesScreenProps) {
  const { theme } = useTheme();
  const rootNavigation = useNavigation<any>();
  const favorites = useAppStore((state) => state.favorites);
  
  const { data: programs } = usePrograms();
  const { data: camps } = useCamps();
  const { data: classes } = useJackrabbitClasses();

  const favoriteItems = useMemo((): FavoriteItemDisplay[] => {
    const items: FavoriteItemDisplay[] = [];
    
    favorites.forEach((fav) => {
      if (fav.type === "program") {
        const program = programs?.find((p) => p.id === fav.id);
        if (program) {
          items.push({ id: fav.id, type: "program", data: program });
        }
      } else if (fav.type === "camp") {
        const camp = camps?.find((c) => c.id === fav.id);
        if (camp) {
          items.push({ id: fav.id, type: "camp", data: camp });
        }
      }
    });
    
    return items;
  }, [favorites, programs, camps]);

  const handleProgramPress = (programId: string, programName: string) => {
    rootNavigation.navigate("Programs", {
      screen: "ProgramDetail",
      params: { programId, programName },
    });
  };

  const handleCampPress = (campId: string, campName: string) => {
    rootNavigation.navigate("Camps", {
      screen: "CampDetail",
      params: { campId, campName },
    });
  };

  const renderItem = ({ item }: { item: FavoriteItemDisplay }) => {
    if (item.type === "program") {
      const program = item.data as Program;
      const programClasses = classes?.filter(
        (c) =>
          (program.jackrabbitCat1 && c.category1.toLowerCase() === program.jackrabbitCat1.toLowerCase()) ||
          c.name.toLowerCase().includes(program.name.toLowerCase())
      );
      
      return (
        <View style={styles.cardContainer}>
          <ProgramCard
            program={program}
            classes={programClasses}
            onPress={() => handleProgramPress(String(program.id), program.name)}
          />
        </View>
      );
    } else {
      const camp = item.data as Camp;
      return (
        <View style={styles.cardContainer}>
          <CampCard
            camp={camp}
            onPress={() => handleCampPress(String(camp.id), camp.name)}
          />
        </View>
      );
    }
  };

  const renderHeader = () => {
    const programCount = favoriteItems.filter((i) => i.type === "program").length;
    const campCount = favoriteItems.filter((i) => i.type === "camp").length;
    
    return (
      <View style={styles.header}>
        <Card style={styles.statsCard}>
          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <ThemedText type="h2" style={{ color: theme.primary }}>
                {programCount}
              </ThemedText>
              <ThemedText secondary style={styles.statLabel}>
                Programs
              </ThemedText>
            </View>
            <View style={[styles.divider, { backgroundColor: theme.border }]} />
            <View style={styles.stat}>
              <ThemedText type="h2" style={{ color: theme.primary }}>
                {campCount}
              </ThemedText>
              <ThemedText secondary style={styles.statLabel}>
                Camps
              </ThemedText>
            </View>
          </View>
        </Card>
        <ThemedText type="h4" style={styles.sectionTitle}>
          Your Saved Items
        </ThemedText>
      </View>
    );
  };

  if (favorites.length === 0) {
    return (
      <EmptyState
        icon="heart"
        title="No favorites yet"
        message="Tap the heart icon on programs and camps to save them here for quick access."
      />
    );
  }

  return (
    <ScreenFlatList
      data={favoriteItems}
      renderItem={renderItem}
      keyExtractor={(item) => `${item.type}-${item.id}`}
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
  header: {
    marginBottom: Spacing.lg,
  },
  statsCard: {
    marginBottom: Spacing.xl,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  stat: {
    flex: 1,
    alignItems: "center",
    paddingVertical: Spacing.sm,
  },
  statLabel: {
    fontSize: 14,
    marginTop: Spacing.xs,
  },
  divider: {
    width: 1,
    height: 40,
  },
  sectionTitle: {
    marginBottom: Spacing.md,
  },
  cardContainer: {
    marginBottom: Spacing.md,
  },
});
