import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import MainTabNavigator from "@/navigation/MainTabNavigator";
import TeamNavigator from "@/navigation/TeamNavigator";
import { ErrorBoundary as TeamErrorBoundary } from "@/components/team/TeamErrorBoundary";

export type RootStackParamList = {
  Main: undefined;
  TeamPortal: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

function TeamNavigatorWithBoundary() {
  return (
    <TeamErrorBoundary>
      <TeamNavigator />
    </TeamErrorBoundary>
  );
}

export default function RootNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: "slide_from_right",
      }}
    >
      <Stack.Screen name="Main" component={MainTabNavigator} />
      <Stack.Screen 
        name="TeamPortal" 
        component={TeamNavigatorWithBoundary}
        options={{
          gestureEnabled: false,
        }}
      />
    </Stack.Navigator>
  );
}
