import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import EventsScreen from "@/screens/EventsScreen";
import EventDetailScreen from "@/screens/EventDetailScreen";
import { useTheme } from "@/hooks/useTheme";
import { getCommonScreenOptions } from "@/navigation/screenOptions";
import type { Event } from "@/types/api";

export type EventsStackParamList = {
  Events: undefined;
  EventDetail: { eventId: string; eventTitle: string; event?: Event };
};

const Stack = createNativeStackNavigator<EventsStackParamList>();

export default function EventsStackNavigator() {
  const { theme, isDark } = useTheme();

  return (
    <Stack.Navigator
      screenOptions={{
        ...getCommonScreenOptions({ theme, isDark }),
      }}
    >
      <Stack.Screen
        name="Events"
        component={EventsScreen}
        options={{
          headerTitle: "Events",
        }}
      />
      <Stack.Screen
        name="EventDetail"
        component={EventDetailScreen}
        options={({ route }) => ({
          headerTitle: route.params.eventTitle,
          headerTransparent: true,
        })}
      />
    </Stack.Navigator>
  );
}
