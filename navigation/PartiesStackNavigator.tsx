import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import PartiesHomeScreen from "@/screens/PartiesHomeScreen";
import PartyDateScreen from "@/screens/PartyDateScreen";
import PartyCustomizeScreen from "@/screens/PartyCustomizeScreen";
import PartyFormScreen from "@/screens/PartyFormScreen";
import PartyReviewScreen from "@/screens/PartyReviewScreen";
import PartyConfirmationScreen from "@/screens/PartyConfirmationScreen";
import { useTheme } from "@/hooks/useTheme";
import { getCommonScreenOptions } from "@/navigation/screenOptions";

export type PartiesStackParamList = {
  PartiesHome: undefined;
  PartyDate: undefined;
  PartyCustomize: undefined;
  PartyForm: undefined;
  PartyReview: undefined;
  PartyConfirmation: { confirmationNumber: string; waiverUrl: string };
};

const Stack = createNativeStackNavigator<PartiesStackParamList>();

export default function PartiesStackNavigator() {
  const { theme, isDark } = useTheme();

  return (
    <Stack.Navigator
      screenOptions={{
        ...getCommonScreenOptions({ theme, isDark }),
      }}
    >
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
    </Stack.Navigator>
  );
}
