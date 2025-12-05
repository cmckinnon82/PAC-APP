import React from "react";
import {
  View,
  StyleSheet,
  FlatList,
  Pressable,
  RefreshControl,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import { useTheme } from "@/hooks/useTheme";
import { useScreenInsets } from "@/hooks/useScreenInsets";
import { useNetworkStatus } from "@/hooks/useNetworkStatus";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { OfflineBanner } from "@/components/OfflineBanner";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { TeamDocument } from "@/types/teamApi";

const MOCK_DOCUMENTS: TeamDocument[] = [
  {
    id: 1,
    title: "Team Handbook 2024-2025",
    description: "Complete guide to team policies and procedures",
    fileUrl: "https://example.com/handbook.pdf",
    fileType: "pdf",
    fileSize: 2500000,
    category: "Policies",
    isPublished: true,
    createdAt: "2024-08-01",
    groups: [],
  },
  {
    id: 2,
    title: "Competition Schedule",
    description: "Full season competition calendar",
    fileUrl: "https://example.com/schedule.pdf",
    fileType: "pdf",
    fileSize: 150000,
    category: "Schedule",
    isPublished: true,
    createdAt: "2024-09-15",
    groups: [],
  },
  {
    id: 3,
    title: "Travel Information",
    description: "Hotel and travel details for away meets",
    fileUrl: "https://example.com/travel.pdf",
    fileType: "pdf",
    fileSize: 500000,
    category: "Travel",
    isPublished: true,
    createdAt: "2024-10-01",
    groups: [],
  },
];

export default function TeamDocumentsScreen() {
  const { theme, isDark } = useTheme();
  const { paddingTop, paddingBottom } = useScreenInsets();
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const { isOnline } = useNetworkStatus();

  const documents = MOCK_DOCUMENTS;
  const isLoading = false;
  const isRefetching = false;

  const goBack = () => {
    navigation.goBack();
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getFileIcon = (fileType: string) => {
    switch (fileType.toLowerCase()) {
      case "pdf":
        return "file-text";
      case "doc":
      case "docx":
        return "file";
      case "xls":
      case "xlsx":
        return "grid";
      case "jpg":
      case "jpeg":
      case "png":
        return "image";
      default:
        return "file";
    }
  };

  const renderDocument = ({ item }: { item: TeamDocument }) => (
    <Pressable style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}>
      <Card style={styles.documentCard}>
        <View style={styles.documentRow}>
          <View style={[styles.fileIcon, { backgroundColor: `${theme.primary}15` }]}>
            <Feather name={getFileIcon(item.fileType)} size={24} color={theme.primary} />
          </View>
          <View style={styles.documentInfo}>
            <ThemedText style={styles.documentTitle} numberOfLines={1}>
              {item.title}
            </ThemedText>
            {item.description ? (
              <ThemedText secondary style={styles.documentDescription} numberOfLines={1}>
                {item.description}
              </ThemedText>
            ) : null}
            <View style={styles.documentMeta}>
              <ThemedText secondary style={styles.metaText}>
                {item.fileType.toUpperCase()}
              </ThemedText>
              <View style={styles.metaDot} />
              <ThemedText secondary style={styles.metaText}>
                {formatFileSize(item.fileSize)}
              </ThemedText>
              {item.category ? (
                <>
                  <View style={styles.metaDot} />
                  <ThemedText secondary style={styles.metaText}>
                    {item.category}
                  </ThemedText>
                </>
              ) : null}
            </View>
          </View>
          <Feather name="download" size={20} color={theme.primary} />
        </View>
      </Card>
    </Pressable>
  );

  const renderHeader = () => (
    <View>
      {!isOnline ? <OfflineBanner /> : null}
    </View>
  );

  const renderEmpty = () => (
    <View style={styles.emptyState}>
      <Feather name="file-text" size={48} color={theme.textSecondary} />
      <ThemedText style={styles.emptyTitle}>No Documents</ThemedText>
      <ThemedText secondary style={styles.emptyDescription}>
        Team documents will appear here when available
      </ThemedText>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.primary }]}>
      <View style={[styles.header, { paddingTop: paddingTop + Spacing.sm }]}>
        <View style={styles.headerContent}>
          <Pressable onPress={goBack} style={styles.backButton}>
            <Feather name="arrow-left" size={24} color="#FFFFFF" />
          </Pressable>
          <View style={styles.headerTitleRow}>
            <Feather name="file-text" size={24} color="#FFFFFF" />
            <ThemedText style={styles.headerTitle} lightColor="#FFFFFF" darkColor="#FFFFFF">
              Documents
            </ThemedText>
          </View>
          <View style={styles.placeholderButton} />
        </View>
      </View>

      <FlatList
        data={documents}
        renderItem={renderDocument}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom },
        ]}
        style={[styles.content, { backgroundColor: theme.backgroundRoot }]}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching && isOnline}
            onRefresh={() => {}}
            tintColor={theme.primary}
          />
        }
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={!isLoading ? renderEmpty : null}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
      />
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
  placeholderButton: {
    width: 32,
  },
  headerTitleRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "600",
    marginLeft: Spacing.sm,
  },
  menuButton: {
    padding: Spacing.xs,
  },
  content: {
    flex: 1,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
  },
  listContent: {
    padding: Spacing.lg,
  },
  documentCard: {
    marginBottom: 0,
  },
  documentRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  fileIcon: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  documentInfo: {
    flex: 1,
  },
  documentTitle: {
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 2,
  },
  documentDescription: {
    fontSize: 13,
    marginBottom: 4,
  },
  documentMeta: {
    flexDirection: "row",
    alignItems: "center",
  },
  metaText: {
    fontSize: 11,
  },
  metaDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: "#999",
    marginHorizontal: Spacing.xs,
  },
  separator: {
    height: Spacing.sm,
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
