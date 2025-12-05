import React, { useEffect } from "react";
import { View, ActivityIndicator, StyleSheet } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTheme } from "@/hooks/useTheme";
import { useTeamAuthStore } from "@/stores/teamAuthStore";
import { getCommonScreenOptions } from "@/navigation/screenOptions";

import TeamLoginScreen from "@/screens/team/TeamLoginScreen";
import TeamRegisterScreen from "@/screens/team/TeamRegisterScreen";
import TeamDrawerNavigator from "@/navigation/TeamDrawerNavigator";
import TeamAnnouncementsScreen from "@/screens/team/TeamAnnouncementsScreen";
import TeamAnnouncementDetailScreen from "@/screens/team/TeamAnnouncementDetailScreen";
import TeamEventDetailScreen from "@/screens/team/TeamEventDetailScreen";
import TeamMeetDetailScreen from "@/screens/team/TeamMeetDetailScreen";
import TeamAthletesScreen from "@/screens/team/TeamAthletesScreen";
import TeamDocumentsScreen from "@/screens/team/TeamDocumentsScreen";
import TeamChatRoomScreen from "@/screens/team/TeamChatRoomScreen";
import TeamProfileScreen from "@/screens/team/TeamProfileScreen";
import TeamMeetScoresScreen from "@/screens/team/TeamMeetScoresScreen";

export type TeamStackParamList = {
  TeamLogin: undefined;
  TeamRegister: undefined;
  TeamMain: undefined;
  TeamProfile: undefined;
  TeamAnnouncements: undefined;
  TeamAnnouncementDetail: { announcementId: number };
  TeamEventDetail: { eventId: number };
  TeamMeetDetail: { eventId: number };
  TeamMeetScores: { eventId: number };
  TeamAthletes: undefined;
  TeamDocuments: undefined;
  TeamChatRoom: { roomId: number };
};

const Stack = createNativeStackNavigator<TeamStackParamList>();

function AuthLoadingScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={[
      styles.loadingContainer, 
      { 
        backgroundColor: theme.backgroundRoot,
        paddingTop: insets.top,
        paddingBottom: insets.bottom,
      }
    ]}>
      <ActivityIndicator size="large" color={theme.primary} />
    </View>
  );
}

export default function TeamNavigator() {
  const { theme, isDark } = useTheme();
  const { isInitialized, isAuthenticated, initialize } = useTeamAuthStore();
  const commonOptions = getCommonScreenOptions({ theme, isDark });

  useEffect(() => {
    initialize();
  }, []);

  if (!isInitialized) {
    return <AuthLoadingScreen />;
  }

  return (
    <Stack.Navigator
      screenOptions={{
        ...commonOptions,
        headerBackTitle: "Back",
      }}
    >
      {isAuthenticated ? (
        <>
          <Stack.Screen
            name="TeamMain"
            component={TeamDrawerNavigator}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="TeamProfile"
            component={TeamProfileScreen}
            options={{ title: "My Profile" }}
          />
          <Stack.Screen
            name="TeamAnnouncements"
            component={TeamAnnouncementsScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="TeamAnnouncementDetail"
            component={TeamAnnouncementDetailScreen}
            options={{ title: "Announcement" }}
          />
          <Stack.Screen
            name="TeamEventDetail"
            component={TeamEventDetailScreen}
            options={{ title: "Event" }}
          />
          <Stack.Screen
            name="TeamMeetDetail"
            component={TeamMeetDetailScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="TeamMeetScores"
            component={TeamMeetScoresScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="TeamAthletes"
            component={TeamAthletesScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="TeamDocuments"
            component={TeamDocumentsScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="TeamChatRoom"
            component={TeamChatRoomScreen}
            options={{ headerShown: false }}
          />
        </>
      ) : (
        <>
          <Stack.Screen
            name="TeamLogin"
            component={TeamLoginScreen}
            options={{ title: "Team Portal", headerBackTitle: "Back" }}
          />
          <Stack.Screen
            name="TeamRegister"
            component={TeamRegisterScreen}
            options={{ title: "Create Account" }}
          />
        </>
      )}
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
