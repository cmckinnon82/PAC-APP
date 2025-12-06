import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { Platform, StyleSheet } from "react-native";

import { useTheme } from "@/hooks/useTheme";
import TeamHomeScreen from "@/screens/team/TeamHomeScreen";
import TeamMeetsScreen from "@/screens/team/TeamMeetsScreen";
import TeamChatListScreen from "@/screens/team/TeamChatListScreen";
import TeamAnnouncementsScreen from "@/screens/team/TeamAnnouncementsScreen";

export type TeamTabParamList = {
  TeamHomeTab: undefined;
  TeamCompetitionsTab: undefined;
  TeamUpdatesTab: undefined;
  TeamChatTab: undefined;
};

const Tab = createBottomTabNavigator<TeamTabParamList>();

export default function TeamTabNavigator() {
  const { theme, isDark } = useTheme();

  return (
    <Tab.Navigator
      initialRouteName="TeamHomeTab"
      screenOptions={{
        tabBarActiveTintColor: theme.tabIconSelected,
        tabBarInactiveTintColor: theme.tabIconDefault,
        tabBarStyle: {
          position: "absolute",
          backgroundColor: Platform.select({
            ios: "transparent",
            android: theme.backgroundRoot,
          }),
          borderTopWidth: isDark ? 1 : 0,
          borderTopColor: theme.border,
          elevation: 0,
        },
        tabBarBackground: () =>
          Platform.OS === "ios" ? (
            <BlurView
              intensity={100}
              tint={isDark ? "dark" : "light"}
              style={StyleSheet.absoluteFill}
            />
          ) : null,
        headerShown: false,
      }}
    >
      <Tab.Screen
        name="TeamHomeTab"
        component={TeamHomeScreen}
        options={{
          title: "Home",
          tabBarIcon: ({ color, size }) => (
            <Feather name="home" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="TeamCompetitionsTab"
        component={TeamMeetsScreen}
        options={{
          title: "Competitions",
          tabBarIcon: ({ color, size }) => (
            <Feather name="award" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="TeamUpdatesTab"
        component={TeamAnnouncementsScreen}
        options={{
          title: "Updates",
          tabBarIcon: ({ color, size }) => (
            <Feather name="bell" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="TeamChatTab"
        component={TeamChatListScreen}
        options={{
          title: "Chat",
          tabBarIcon: ({ color, size }) => (
            <Feather name="message-circle" size={size} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}
