import React from "react";
import { View, StyleSheet, ActivityIndicator } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import { getCommonScreenOptions } from "./screenOptions";
import { useTheme } from "@/hooks/useTheme";
import { useTeamAuthStore } from "@/stores/teamAuthStore";
import { isApiKeyConfigured } from "@/services/teamApi";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Spacing, Colors } from "@/constants/theme";

import TeamLoginScreen from "@/screens/team/TeamLoginScreen";
import TeamRegisterScreen from "@/screens/team/TeamRegisterScreen";
import TeamHomeScreen from "@/screens/team/TeamHomeScreen";
import TeamAnnouncementsScreen from "@/screens/team/TeamAnnouncementsScreen";
import TeamAnnouncementDetailScreen from "@/screens/team/TeamAnnouncementDetailScreen";
import TeamEventsScreen from "@/screens/team/TeamEventsScreen";
import TeamEventDetailScreen from "@/screens/team/TeamEventDetailScreen";
import TeamCompetitionsScreen from "@/screens/team/TeamCompetitionsScreen";
import TeamCompetitionDetailScreen from "@/screens/team/TeamCompetitionDetailScreen";
import TeamChatListScreen from "@/screens/team/TeamChatListScreen";
import TeamChatRoomScreen from "@/screens/team/TeamChatRoomScreen";
import TeamDocumentsScreen from "@/screens/team/TeamDocumentsScreen";
import TeamProfileScreen from "@/screens/team/TeamProfileScreen";
import TeamAthletesScreen from "@/screens/team/TeamAthletesScreen";

export type TeamStackParamList = {
  TeamLogin: undefined;
  TeamRegister: undefined;
  TeamHome: undefined;
  TeamAnnouncements: undefined;
  TeamAnnouncementDetail: { announcementId: number };
  TeamEvents: undefined;
  TeamEventDetail: { eventId: number };
  TeamCompetitions: undefined;
  TeamCompetitionDetail: { competitionId: number };
  TeamChatList: undefined;
  TeamChatRoom: { roomId: number; roomName?: string };
  TeamDocuments: undefined;
  TeamProfile: undefined;
  TeamAthletes: undefined;
};

const Stack = createNativeStackNavigator<TeamStackParamList>();

function ApiKeyMissingScreen() {
  const { theme } = useTheme();
  
  return (
    <ThemedView style={styles.errorContainer}>
      <View style={[styles.errorIcon, { backgroundColor: `${Colors.error}15` }]}>
        <Feather name="shield-off" size={48} color={Colors.error} />
      </View>
      <ThemedText style={styles.errorTitle}>Security Configuration Required</ThemedText>
      <ThemedText secondary style={styles.errorText}>
        The Team App is not properly configured. Please contact Pioneer Athletic Center support for assistance.
      </ThemedText>
      <View style={[styles.errorNote, { backgroundColor: theme.backgroundDefault }]}>
        <Feather name="info" size={16} color={theme.textSecondary} />
        <ThemedText secondary style={styles.errorNoteText}>
          This app handles sensitive children's data and requires proper security configuration.
        </ThemedText>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.xl,
  },
  loadingText: {
    marginTop: Spacing.md,
    fontSize: 15,
  },
  errorContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.xl,
  },
  errorIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.lg,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: Spacing.sm,
  },
  errorText: {
    fontSize: 15,
    textAlign: "center",
    lineHeight: 22,
    marginBottom: Spacing.xl,
  },
  errorNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: 8,
    maxWidth: 300,
  },
  errorNoteText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
});

export default function TeamStackNavigator() {
  const { theme, isDark } = useTheme();
  const { isAuthenticated, isLoading } = useTeamAuthStore();
  const commonOptions = getCommonScreenOptions({ theme, isDark });
  const apiKeyValid = isApiKeyConfigured();

  React.useEffect(() => {
    if (apiKeyValid) {
      useTeamAuthStore.getState().initialize();
    }
  }, [apiKeyValid]);

  if (!apiKeyValid) {
    return <ApiKeyMissingScreen />;
  }

  if (isLoading) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.primary} />
        <ThemedText secondary style={styles.loadingText}>Loading Team Hub...</ThemedText>
      </ThemedView>
    );
  }

  return (
    <Stack.Navigator screenOptions={commonOptions}>
      {!isAuthenticated ? (
        <>
          <Stack.Screen
            name="TeamLogin"
            component={TeamLoginScreen}
            options={{ headerTitle: "Team Login" }}
          />
          <Stack.Screen
            name="TeamRegister"
            component={TeamRegisterScreen}
            options={{ headerTitle: "Create Account" }}
          />
        </>
      ) : (
        <>
          <Stack.Screen
            name="TeamHome"
            component={TeamHomeScreen}
            options={{ headerTitle: "Team Hub" }}
          />
          <Stack.Screen
            name="TeamAnnouncements"
            component={TeamAnnouncementsScreen}
            options={{ headerTitle: "Announcements" }}
          />
          <Stack.Screen
            name="TeamAnnouncementDetail"
            component={TeamAnnouncementDetailScreen}
            options={{ headerTitle: "Announcement" }}
          />
          <Stack.Screen
            name="TeamEvents"
            component={TeamEventsScreen}
            options={{ headerTitle: "Team Events" }}
          />
          <Stack.Screen
            name="TeamEventDetail"
            component={TeamEventDetailScreen}
            options={{ headerTitle: "Event" }}
          />
          <Stack.Screen
            name="TeamCompetitions"
            component={TeamCompetitionsScreen}
            options={{ headerTitle: "Competitions" }}
          />
          <Stack.Screen
            name="TeamCompetitionDetail"
            component={TeamCompetitionDetailScreen}
            options={{ headerTitle: "Competition" }}
          />
          <Stack.Screen
            name="TeamChatList"
            component={TeamChatListScreen}
            options={{ headerTitle: "Messages" }}
          />
          <Stack.Screen
            name="TeamChatRoom"
            component={TeamChatRoomScreen}
            options={({ route }) => ({
              headerTitle: route.params?.roomName || "Chat",
            })}
          />
          <Stack.Screen
            name="TeamDocuments"
            component={TeamDocumentsScreen}
            options={{ headerTitle: "Documents" }}
          />
          <Stack.Screen
            name="TeamProfile"
            component={TeamProfileScreen}
            options={{ headerTitle: "Profile" }}
          />
          <Stack.Screen
            name="TeamAthletes"
            component={TeamAthletesScreen}
            options={{ headerTitle: "My Athletes" }}
          />
        </>
      )}
    </Stack.Navigator>
  );
}
