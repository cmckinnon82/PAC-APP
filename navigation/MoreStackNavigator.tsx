import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import MoreScreen from "@/screens/MoreScreen";
import FAQScreen from "@/screens/FAQScreen";
import ContactScreen from "@/screens/ContactScreen";
import FavoritesScreen from "@/screens/FavoritesScreen";
import NotificationSettingsScreen from "@/screens/NotificationSettingsScreen";
import ParentPortalScreen from "@/screens/ParentPortalScreen";
import HoursScreen from "@/screens/HoursScreen";
import { useTheme } from "@/hooks/useTheme";
import { getCommonScreenOptions } from "@/navigation/screenOptions";

export type MoreStackParamList = {
  More: undefined;
  FAQ: undefined;
  Contact: undefined;
  Favorites: undefined;
  NotificationSettings: undefined;
  ParentPortal: undefined;
  Hours: undefined;
};

const Stack = createNativeStackNavigator<MoreStackParamList>();

export default function MoreStackNavigator() {
  const { theme, isDark } = useTheme();

  return (
    <Stack.Navigator
      screenOptions={{
        ...getCommonScreenOptions({ theme, isDark }),
      }}
    >
      <Stack.Screen
        name="More"
        component={MoreScreen}
        options={{
          headerTitle: "More",
        }}
      />
      <Stack.Screen
        name="FAQ"
        component={FAQScreen}
        options={{
          headerTitle: "FAQs",
        }}
      />
      <Stack.Screen
        name="Contact"
        component={ContactScreen}
        options={{
          headerTitle: "Contact Us",
          presentation: "modal",
        }}
      />
      <Stack.Screen
        name="Favorites"
        component={FavoritesScreen}
        options={{
          headerTitle: "My Favorites",
        }}
      />
      <Stack.Screen
        name="NotificationSettings"
        component={NotificationSettingsScreen}
        options={{
          headerTitle: "Notifications",
        }}
      />
      <Stack.Screen
        name="ParentPortal"
        component={ParentPortalScreen}
        options={{
          headerTitle: "Parent Portal",
        }}
      />
      <Stack.Screen
        name="Hours"
        component={HoursScreen}
        options={{
          headerTitle: "Hours",
        }}
      />
    </Stack.Navigator>
  );
}
