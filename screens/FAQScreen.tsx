import React, { useState, useMemo, useCallback } from "react";
import { View, StyleSheet, ScrollView, RefreshControl, TextInput, FlatList } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";

import { FAQAccordion } from "@/components/FAQAccordion";
import { FilterChip } from "@/components/FilterChip";
import { ListItemSkeleton } from "@/components/SkeletonLoader";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { useTheme } from "@/hooks/useTheme";
import { useScreenInsets } from "@/hooks/useScreenInsets";
import { useFaqs } from "@/hooks/useApi";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { MoreStackParamList } from "@/navigation/MoreStackNavigator";
import type { FAQ } from "@/types/api";

type FAQScreenProps = {
  navigation: NativeStackNavigationProp<MoreStackParamList, "FAQ">;
};

export default function FAQScreen({ navigation }: FAQScreenProps) {
  const { theme, isDark } = useTheme();
  const { paddingTop, paddingBottom, scrollInsetBottom } = useScreenInsets();
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const { data: faqs, isLoading, refetch, error } = useFaqs();

  const categories = useMemo(() => {
    if (!faqs || faqs.length === 0) return ["All"];
    
    const categoryCount: Record<string, number> = {};
    faqs.forEach((faq) => {
      if (faq.category) {
        categoryCount[faq.category] = (categoryCount[faq.category] || 0) + 1;
      }
    });
    
    const sortedCategories = Object.entries(categoryCount)
      .sort((a, b) => b[1] - a[1])
      .map(([category]) => category);
    
    return ["All", ...sortedCategories];
  }, [faqs]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, []);

  const filteredFaqs = useMemo(() => {
    if (!faqs) return [];
    
    let filtered = faqs;
    
    if (selectedCategory !== "All") {
      filtered = filtered.filter((f) =>
        f.category === selectedCategory
      );
    }
    
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (f) =>
          f.question.toLowerCase().includes(query) ||
          f.answer.toLowerCase().includes(query)
      );
    }
    
    return filtered;
  }, [faqs, selectedCategory, searchQuery]);

  const resetFilters = () => {
    setSelectedCategory("All");
    setSearchQuery("");
  };

  const renderItem = ({ item }: { item: FAQ }) => (
    <View style={styles.faqContainer}>
      <FAQAccordion faq={item} />
    </View>
  );

  const renderListContent = () => {
    if (error && !isLoading) {
      return (
        <FlatList
          data={[]}
          renderItem={() => null}
          style={[styles.list, { backgroundColor: theme.backgroundRoot }]}
          contentContainerStyle={[styles.listContent, { paddingBottom }]}
          scrollIndicatorInsets={{ bottom: scrollInsetBottom }}
          ListEmptyComponent={<ErrorState onRetry={onRefresh} />}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
          }
        />
      );
    }

    if (isLoading) {
      return (
        <FlatList
          data={[1, 2, 3, 4, 5]}
          renderItem={() => <ListItemSkeleton />}
          keyExtractor={(item) => String(item)}
          style={[styles.list, { backgroundColor: theme.backgroundRoot }]}
          contentContainerStyle={[styles.listContent, { paddingBottom }]}
          scrollIndicatorInsets={{ bottom: scrollInsetBottom }}
        />
      );
    }

    return (
      <FlatList
        data={filteredFaqs}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        style={[styles.list, { backgroundColor: theme.backgroundRoot }]}
        contentContainerStyle={[styles.listContent, { paddingBottom }]}
        scrollIndicatorInsets={{ bottom: scrollInsetBottom }}
        ListEmptyComponent={
          <EmptyState
            icon="help-circle"
            title="No FAQs found"
            message="Try adjusting your search or filters."
            actionLabel="Reset Filters"
            onAction={resetFilters}
          />
        }
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
        }
      />
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
      <View style={[styles.headerContainer, { paddingTop }]}>
        <View
          style={[
            styles.searchContainer,
            {
              backgroundColor: theme.backgroundDefault,
            },
            isDark && styles.darkBorder,
          ]}
        >
          <Feather name="search" size={18} color={theme.textSecondary} />
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            placeholder="Search FAQs..."
            placeholderTextColor={theme.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
            autoCorrect={false}
          />
        </View>
        
        <View style={styles.filterContainer}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterScroll}
            keyboardShouldPersistTaps="handled"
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
      </View>
      
      {renderListContent()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerContainer: {
    paddingHorizontal: Spacing.xl,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    height: 48,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.md,
    gap: Spacing.sm,
  },
  darkBorder: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    height: "100%",
  },
  filterContainer: {
    marginHorizontal: -Spacing.xl,
    marginBottom: Spacing.lg,
  },
  filterScroll: {
    paddingHorizontal: Spacing.xl,
    gap: Spacing.sm,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: Spacing.xl,
  },
  faqContainer: {
    marginBottom: Spacing.md,
  },
});
