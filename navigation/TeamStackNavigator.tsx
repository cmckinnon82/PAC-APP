import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { getCommonScreenOptions } from "./screenOptions";
import { useTheme } from "@/hooks/useTheme";
import { useTeamAuthStore } from "@/stores/teamAuthStore";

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

export default function TeamStackNavigator() {
  const { theme, isDark } = useTheme();
  const { isAuthenticated, isLoading } = useTeamAuthStore();
  const commonOptions = getCommonScreenOptions(theme, isDark);

  React.useEffect(() => {
    useTeamAuthStore.getState().initialize();
  }, []);

  if (isLoading) {
    return null;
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
