import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import HomeScreen from "@/screens/HomeScreen";
import ProgramDetailScreen from "@/screens/ProgramDetailScreen";
import CampDetailScreen from "@/screens/CampDetailScreen";
import EventDetailScreen from "@/screens/EventDetailScreen";
import { HeaderTitle } from "@/components/HeaderTitle";
import { useTheme } from "@/hooks/useTheme";
import { getCommonScreenOptions } from "@/navigation/screenOptions";

export type HomeStackParamList = {
  Home: undefined;
  ProgramDetail: { programId: string; programName: string };
  CampDetail: { campId: string; campName: string };
  EventDetail: { eventId: string; eventTitle: string };
};

const Stack = createNativeStackNavigator<HomeStackParamList>();

export default function HomeStackNavigator() {
  const { theme, isDark } = useTheme();

  return (
    <Stack.Navigator
      screenOptions={{
        ...getCommonScreenOptions({ theme, isDark }),
      }}
    >
      <Stack.Screen
        name="Home"
        component={HomeScreen}
        options={{
          headerTitle: () => <HeaderTitle />,
          headerTransparent: false,
          headerStyle: {
            backgroundColor: "#0297db",
          },
          headerTintColor: "#FFFFFF",
          headerShadowVisible: false,
        }}
      />
      <Stack.Screen
        name="ProgramDetail"
        component={ProgramDetailScreen}
        options={({ route }) => ({
          headerTitle: route.params.programName,
          headerTransparent: true,
        })}
      />
      <Stack.Screen
        name="CampDetail"
        component={CampDetailScreen}
        options={({ route }) => ({
          headerTitle: route.params.campName,
          headerTransparent: true,
        })}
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
