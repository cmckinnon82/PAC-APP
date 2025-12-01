import React, { useState, useMemo, useCallback } from "react";
import { View, StyleSheet, ScrollView, RefreshControl } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useNavigation } from "@react-navigation/native";

import { ScreenFlatList } from "@/components/ScreenFlatList";
import { ProgramCard } from "@/components/ProgramCard";
import { CampCard } from "@/components/CampCard";
import { FilterChip } from "@/components/FilterChip";
import { CardSkeleton } from "@/components/SkeletonLoader";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { useTheme } from "@/hooks/useTheme";
import { usePrograms, useJackrabbitClasses, useCamps } from "@/hooks/useApi";
import { Spacing } from "@/constants/theme";
import type { ProgramsStackParamList } from "@/navigation/ProgramsStackNavigator";
import type { CampsStackParamList } from "@/navigation/CampsStackNavigator";
import type { Program, Camp } from "@/types/api";

type ProgramsScreenProps = {
  navigation: NativeStackNavigationProp<ProgramsStackParamList, "Programs">;
};

type ListItem = 
  | { type: "program"; data: Program }
  | { type: "camp"; data: Camp };

export default function ProgramsScreen({ navigation }: ProgramsScreenProps) {
  const { theme } = useTheme();
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [refreshing, setRefreshing] = useState(false);

  const { data: programs, isLoading: programsLoading, refetch: refetchPrograms, error: programsError } = usePrograms();
  const { data: classes } = useJackrabbitClasses();
  const { data: camps, isLoading: campsLoading, refetch: refetchCamps } = useCamps();

  const isLoading = programsLoading || campsLoading;
  const error = programsError;

  const categories = useMemo(() => {
    if (!programs) return ["All"];
    const categorySet = new Set<string>();
    programs.forEach((p) => {
      if (p.programCategory?.name) {
        categorySet.add(p.programCategory.name);
      }
    });
    
    const priorityOrder = ["Gymnastics", "Ninja", "Martial Arts"];
    const allCategories = Array.from(categorySet);
    
    const prioritized = priorityOrder.filter((cat) => allCategories.includes(cat));
    const remaining = allCategories
      .filter((cat) => !priorityOrder.includes(cat))
      .sort();
    
    return ["All", ...prioritized, ...remaining];
  }, [programs]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refetchPrograms(), refetchCamps()]);
    setRefreshing(false);
  }, []);

  const gymnasticsOrder = [
    "Tiny Stars",
    "Mini Stars", 
    "Open Gym",
    "Shining Stars",
    "Shooting Stars",
    "Future Stars",
    "Super Stars",
    "Tumbling",
  ];

  const filteredItems = useMemo(() => {
    const items: ListItem[] = [];
    
    if (selectedCategory === "All") {
      programs?.forEach((p) => items.push({ type: "program", data: p }));
    } else if (selectedCategory.toLowerCase() === "camps") {
      programs?.forEach((p) => {
        if (
          p.jackrabbitCat1?.toLowerCase().includes("camps") ||
          p.programCategory?.name?.toLowerCase().includes("camps")
        ) {
          items.push({ type: "program", data: p });
        }
      });
      camps?.forEach((c) => items.push({ type: "camp", data: c }));
    } else {
      programs?.forEach((p) => {
        if (
          p.jackrabbitCat1?.toLowerCase().includes(selectedCategory.toLowerCase()) ||
          p.programCategory?.name?.toLowerCase().includes(selectedCategory.toLowerCase())
        ) {
          items.push({ type: "program", data: p });
        }
      });
    }
    
    if (selectedCategory === "Gymnastics") {
      items.sort((a, b) => {
        if (a.type !== "program" || b.type !== "program") return 0;
        const aIndex = gymnasticsOrder.findIndex((name) => 
          a.data.name.toLowerCase().includes(name.toLowerCase())
        );
        const bIndex = gymnasticsOrder.findIndex((name) => 
          b.data.name.toLowerCase().includes(name.toLowerCase())
        );
        const aOrder = aIndex === -1 ? 999 : aIndex;
        const bOrder = bIndex === -1 ? 999 : bIndex;
        return aOrder - bOrder;
      });
    }
    
    return items;
  }, [programs, camps, selectedCategory]);

  const handleProgramPress = (programId: string | number, programName: string) => {
    navigation.navigate("ProgramDetail", { programId: String(programId), programName });
  };

  const handleCampPress = (campId: string | number, campName: string) => {
    (navigation as any).navigate("CampsTab", {
      screen: "CampDetail",
      params: { campId: String(campId), campName },
    });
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

  const renderItem = ({ item }: { item: ListItem }) => {
    if (item.type === "program") {
      return (
        <View style={styles.cardContainer}>
          <ProgramCard
            program={item.data}
            classes={classes?.filter((c) => c.category1 === item.data.jackrabbitCat1)}
            onPress={() => handleProgramPress(item.data.id, item.data.name)}
          />
        </View>
      );
    } else {
      return (
        <View style={styles.cardContainer}>
          <CampCard
            camp={item.data}
            onPress={() => handleCampPress(item.data.id, item.data.name)}
          />
        </View>
      );
    }
  };

  const getItemKey = (item: ListItem) => {
    if (item.type === "program") {
      return `program-${item.data.id}`;
    }
    return `camp-${item.data.id}`;
  };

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
      data={filteredItems}
      renderItem={renderItem}
      keyExtractor={getItemKey}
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
