import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import MoreScreen from "@/screens/MoreScreen";
import FAQScreen from "@/screens/FAQScreen";
import ContactScreen from "@/screens/ContactScreen";
import FavoritesScreen from "@/screens/FavoritesScreen";
import NotificationSettingsScreen from "@/screens/NotificationSettingsScreen";
import ParentPortalScreen from "@/screens/ParentPortalScreen";
import HoursScreen from "@/screens/HoursScreen";
import PartiesHomeScreen from "@/screens/PartiesHomeScreen";
import PartyDateScreen from "@/screens/PartyDateScreen";
import PartyCustomizeScreen from "@/screens/PartyCustomizeScreen";
import PartyFormScreen from "@/screens/PartyFormScreen";
import PartyReviewScreen from "@/screens/PartyReviewScreen";
import PartyConfirmationScreen from "@/screens/PartyConfirmationScreen";
import TeamNavigator from "@/navigation/TeamNavigator";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { useTheme } from "@/hooks/useTheme";
import { getCommonScreenOptions } from "@/navigation/screenOptions";

function TeamNavigatorWithErrorBoundary() {
  return (
    <ErrorBoundary>
      <TeamNavigator />
    </ErrorBoundary>
  );
}

export type MoreStackParamList = {
  More: undefined;
  FAQ: undefined;
  Contact: undefined;
  Favorites: undefined;
  NotificationSettings: undefined;
  ParentPortal: undefined;
  Hours: undefined;
  PartiesHome: undefined;
  PartyDate: undefined;
  PartyCustomize: undefined;
  PartyForm: undefined;
  PartyReview: undefined;
  PartyConfirmation: { confirmationNumber: string; waiverUrl: string };
  TeamPortal: undefined;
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
      <Stack.Screen
        name="PartiesHome"
        component={PartiesHomeScreen}
        options={{
          headerTitle: "Birthday Parties",
        }}
      />
      <Stack.Screen
        name="PartyDate"
        component={PartyDateScreen}
        options={{
          headerTitle: "Choose a Date",
        }}
      />
      <Stack.Screen
        name="PartyCustomize"
        component={PartyCustomizeScreen}
        options={{
          headerTitle: "Customize Party",
        }}
      />
      <Stack.Screen
        name="PartyForm"
        component={PartyFormScreen}
        options={{
          headerTitle: "Your Details",
        }}
      />
      <Stack.Screen
        name="PartyReview"
        component={PartyReviewScreen}
        options={{
          headerTitle: "Review & Book",
        }}
      />
      <Stack.Screen
        name="PartyConfirmation"
        component={PartyConfirmationScreen}
        options={{
          headerTitle: "Confirmed!",
          headerBackVisible: false,
        }}
      />
      <Stack.Screen
        name="TeamPortal"
        component={TeamNavigatorWithErrorBoundary}
        options={{
          headerShown: false,
        }}
      />
    </Stack.Navigator>
  );
}
