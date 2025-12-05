import React, { useState } from "react";
import { View, StyleSheet, Pressable, RefreshControl } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import * as WebBrowser from "expo-web-browser";

import { ScreenFlatList } from "@/components/ScreenFlatList";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { teamDocumentsApi } from "@/services/teamApi";
import { Spacing, BorderRadius, Colors, Shadows } from "@/constants/theme";
import type { TeamStackParamList } from "@/navigation/TeamStackNavigator";
import type { TeamDocument } from "@/types/team";

type Props = {
  navigation: NativeStackNavigationProp<TeamStackParamList, "TeamDocuments">;
};

export default function TeamDocumentsScreen({ navigation }: Props) {
  const { theme, isDark } = useTheme();
  const [refreshing, setRefreshing] = useState(false);

  const { data: documents, refetch } = useQuery({
    queryKey: ["team-documents"],
    queryFn: () => teamDocumentsApi.list(),
    staleTime: 1000 * 60 * 5,
  });

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const getFileIcon = (fileType: string): keyof typeof Feather.glyphMap => {
    if (fileType.includes("pdf")) return "file-text";
    if (fileType.includes("image")) return "image";
    if (fileType.includes("video")) return "video";
    if (fileType.includes("word") || fileType.includes("doc")) return "file-text";
    if (fileType.includes("excel") || fileType.includes("sheet")) return "grid";
    return "file";
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const handleOpenDocument = async (url: string) => {
    await WebBrowser.openBrowserAsync(url);
  };

  const groupedDocuments = documents?.reduce((acc, doc) => {
    const category = doc.category || "Other";
    if (!acc[category]) acc[category] = [];
    acc[category].push(doc);
    return acc;
  }, {} as Record<string, TeamDocument[]>);

  const renderItem = ({ item }: { item: TeamDocument }) => (
    <Pressable
      onPress={() => handleOpenDocument(item.fileUrl)}
      style={({ pressed }) => [
        styles.documentCard,
        {
          backgroundColor: theme.backgroundDefault,
          opacity: pressed ? 0.8 : 1,
        },
        !isDark && Shadows.card,
        isDark && { borderWidth: 1, borderColor: theme.border },
      ]}
    >
      <View style={[styles.iconContainer, { backgroundColor: `${theme.primary}15` }]}>
        <Feather name={getFileIcon(item.fileType)} size={22} color={theme.primary} />
      </View>
      <View style={styles.documentInfo}>
        <ThemedText style={styles.documentTitle} numberOfLines={2}>
          {item.title}
        </ThemedText>
        {item.description ? (
          <ThemedText secondary style={styles.documentDescription} numberOfLines={1}>
            {item.description}
          </ThemedText>
        ) : null}
        <View style={styles.documentMeta}>
          <ThemedText secondary style={styles.metaText}>
            {formatFileSize(item.fileSize)}
          </ThemedText>
          <View style={styles.metaDot} />
          <ThemedText secondary style={styles.metaText}>
            {new Date(item.createdAt).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </ThemedText>
        </View>
      </View>
      <Feather name="download" size={18} color={theme.textSecondary} />
    </Pressable>
  );

  const flatData = documents || [];

  return (
    <ScreenFlatList
      data={flatData}
      renderItem={renderItem}
      keyExtractor={(item) => String(item.id)}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
      }
      ListEmptyComponent={
        <View style={styles.emptyState}>
          <Feather name="file-text" size={48} color={theme.textSecondary} />
          <ThemedText secondary style={styles.emptyText}>
            No documents available
          </ThemedText>
        </View>
      }
      contentContainerStyle={styles.container}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.lg,
  },
  documentCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
    gap: Spacing.md,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  documentInfo: {
    flex: 1,
  },
  documentTitle: {
    fontSize: 15,
    fontWeight: "600",
  },
  documentDescription: {
    fontSize: 13,
    marginTop: 2,
  },
  documentMeta: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
  },
  metaText: {
    fontSize: 12,
  },
  metaDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: "#999",
    marginHorizontal: Spacing.xs,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.xl * 2,
  },
  emptyText: {
    marginTop: Spacing.md,
    fontSize: 16,
  },
});
