import React, { useState, useMemo, useCallback } from "react";
import { View, StyleSheet, ScrollView, RefreshControl } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";

import { ScreenFlatList } from "@/components/ScreenFlatList";
import { ProgramCard } from "@/components/ProgramCard";
import { FilterChip } from "@/components/FilterChip";
import { CardSkeleton } from "@/components/SkeletonLoader";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { useTheme } from "@/hooks/useTheme";
import { usePrograms, useJackrabbitClasses } from "@/hooks/useApi";
import { Spacing } from "@/constants/theme";
import type { ProgramsStackParamList } from "@/navigation/ProgramsStackNavigator";
import type { Program } from "@/types/api";

type ProgramsScreenProps = {
  navigation: NativeStackNavigationProp<ProgramsStackParamList, "Programs">;
};

export default function ProgramsScreen({ navigation }: ProgramsScreenProps) {
  const { theme } = useTheme();
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [refreshing, setRefreshing] = useState(false);

  const { data: programs, isLoading, refetch, error } = usePrograms();
  const { data: classes } = useJackrabbitClasses();

  const categories = useMemo(() => {
    if (!programs) return ["All"];
    const categorySet = new Set<string>();
    programs.forEach((p) => {
      if (p.programCategory?.name) {
        categorySet.add(p.programCategory.name);
      }
    });
    return ["All", ...Array.from(categorySet).sort()];
  }, [programs]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, []);

  const filteredPrograms = useMemo(() => {
    if (!programs) return [];
    if (selectedCategory === "All") return programs;
    return programs.filter(
      (p) =>
        p.jackrabbitCat1?.toLowerCase().includes(selectedCategory.toLowerCase()) ||
        p.programCategory?.name?.toLowerCase().includes(selectedCategory.toLowerCase())
    );
  }, [programs, selectedCategory]);

  const handleProgramPress = (programId: string | number, programName: string) => {
    navigation.navigate("ProgramDetail", { programId: String(programId), programName });
  };

  const resetFilters = () => {
    setSelectedCategory("All");
  };

  const renderHeader = () => (
    <View style={styles.filterContainer}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterScroll}
      >
        {categories.map((category) => (
          <FilterChip
            key={category}
            label={category}
            selected={selectedCategory === category}
            onPress={() => setSelectedCategory(category)}
          />
        ))}
      </ScrollView>
    </View>
  );

  const renderItem = ({ item }: { item: Program }) => (
    <View style={styles.cardContainer}>
      <ProgramCard
        program={item}
        classes={classes?.filter((c) => c.category1 === item.jackrabbitCat1)}
        onPress={() => handleProgramPress(item.id, item.name)}
      />
    </View>
  );

  if (error && !isLoading) {
    return (
      <ScreenFlatList
        data={[]}
        renderItem={() => null}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={<ErrorState onRetry={onRefresh} />}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
        }
      />
    );
  }

  if (isLoading) {
    return (
      <ScreenFlatList
        data={[1, 2, 3, 4]}
        renderItem={() => <CardSkeleton />}
        keyExtractor={(item) => String(item)}
        ListHeaderComponent={renderHeader}
      />
    );
  }

  return (
    <ScreenFlatList
      data={filteredPrograms}
      renderItem={renderItem}
      keyExtractor={(item) => String(item.id)}
      ListHeaderComponent={renderHeader}
      ListEmptyComponent={
        <EmptyState
          icon="search"
          title="No programs found"
          message="Try adjusting your filters to find what you're looking for."
          actionLabel="Reset Filters"
          onAction={resetFilters}
        />
      }
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
      }
    />
  );
}

const styles = StyleSheet.create({
  filterContainer: {
    marginBottom: Spacing.lg,
    marginHorizontal: -Spacing.xl,
  },
  filterScroll: {
    paddingHorizontal: Spacing.xl,
    gap: Spacing.sm,
  },
  cardContainer: {
    marginBottom: Spacing.md,
  },
});
