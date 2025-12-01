import React, { useState, useMemo, useCallback, useEffect } from "react";
import { View, StyleSheet, ScrollView, RefreshControl } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RouteProp, useRoute } from "@react-navigation/native";

import { ScreenFlatList } from "@/components/ScreenFlatList";
import { CampCard } from "@/components/CampCard";
import { FilterChip } from "@/components/FilterChip";
import { CardSkeleton } from "@/components/SkeletonLoader";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { useTheme } from "@/hooks/useTheme";
import { useCamps } from "@/hooks/useApi";
import { Spacing } from "@/constants/theme";
import type { CampsStackParamList } from "@/navigation/CampsStackNavigator";
import type { Camp } from "@/types/api";

type CampsScreenProps = {
  navigation: NativeStackNavigationProp<CampsStackParamList, "Camps">;
};

const CATEGORIES = ["All", "Summer", "Vacation", "Holiday", "Sports"];

export default function CampsScreen({ navigation }: CampsScreenProps) {
  const { theme } = useTheme();
  const route = useRoute<RouteProp<CampsStackParamList, "Camps">>();
  const initialFilter = route.params?.filter;
  
  const [selectedCategory, setSelectedCategory] = useState(() => {
    if (initialFilter) {
      const matchedCategory = CATEGORIES.find(
        (c) => c.toLowerCase() === initialFilter.toLowerCase()
      );
      return matchedCategory || "All";
    }
    return "All";
  });
  const [refreshing, setRefreshing] = useState(false);
  
  useEffect(() => {
    if (initialFilter) {
      const matchedCategory = CATEGORIES.find(
        (c) => c.toLowerCase() === initialFilter.toLowerCase()
      );
      if (matchedCategory) {
        setSelectedCategory(matchedCategory);
      }
    }
  }, [initialFilter]);

  const { data: camps, isLoading, refetch, error } = useCamps();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, []);

  const filteredCamps = useMemo(() => {
    if (!camps) return [];
    if (selectedCategory === "All") return camps;
    return camps.filter((c) =>
      (c.category || "").toLowerCase().includes(selectedCategory.toLowerCase())
    );
  }, [camps, selectedCategory]);

  const handleCampPress = (campId: string | number, campName: string) => {
    navigation.navigate("CampDetail", { campId: String(campId), campName });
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
        {CATEGORIES.map((category) => (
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

  const renderItem = ({ item }: { item: Camp }) => (
    <View style={styles.cardContainer}>
      <CampCard
        camp={item}
        onPress={() => handleCampPress(item.id, item.name)}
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
        data={[1, 2, 3]}
        renderItem={() => <CardSkeleton />}
        keyExtractor={(item) => String(item)}
        ListHeaderComponent={renderHeader}
      />
    );
  }

  return (
    <ScreenFlatList
      data={filteredCamps}
      renderItem={renderItem}
      keyExtractor={(item) => String(item.id)}
      ListHeaderComponent={renderHeader}
      ListEmptyComponent={
        <EmptyState
          icon="sun"
          title="No camps found"
          message="Check back soon for upcoming camp sessions."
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
