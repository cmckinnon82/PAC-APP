import React, { useEffect } from "react";
import { View, ActivityIndicator, StyleSheet } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTheme } from "@/hooks/useTheme";
import { useTeamAuthStore } from "@/stores/teamAuthStore";
import { getCommonScreenOptions } from "@/navigation/screenOptions";

import TeamLoginScreen from "@/screens/team/TeamLoginScreen";
import TeamRegisterScreen from "@/screens/team/TeamRegisterScreen";
import TeamDashboardScreen from "@/screens/team/TeamDashboardScreen";
import TeamProfileScreen from "@/screens/team/TeamProfileScreen";
import TeamAnnouncementsScreen from "@/screens/team/TeamAnnouncementsScreen";
import TeamAnnouncementDetailScreen from "@/screens/team/TeamAnnouncementDetailScreen";
import TeamEventsScreen from "@/screens/team/TeamEventsScreen";
import TeamEventDetailScreen from "@/screens/team/TeamEventDetailScreen";

export type TeamStackParamList = {
  TeamLogin: undefined;
  TeamRegister: undefined;
  TeamDashboard: undefined;
  TeamProfile: undefined;
  TeamAnnouncements: undefined;
  TeamAnnouncementDetail: { announcementId: number };
  TeamEvents: undefined;
  TeamEventDetail: { eventId: number };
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
            name="TeamDashboard"
            component={TeamDashboardScreen}
            options={{ title: "Team Portal" }}
          />
          <Stack.Screen
            name="TeamProfile"
            component={TeamProfileScreen}
            options={{ title: "My Profile" }}
          />
          <Stack.Screen
            name="TeamAnnouncements"
            component={TeamAnnouncementsScreen}
            options={{ title: "Announcements" }}
          />
          <Stack.Screen
            name="TeamAnnouncementDetail"
            component={TeamAnnouncementDetailScreen}
            options={{ title: "Announcement" }}
          />
          <Stack.Screen
            name="TeamEvents"
            component={TeamEventsScreen}
            options={{ title: "Events" }}
          />
          <Stack.Screen
            name="TeamEventDetail"
            component={TeamEventDetailScreen}
            options={{ title: "Event" }}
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
