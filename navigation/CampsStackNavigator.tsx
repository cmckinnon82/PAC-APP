import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { RouteProp, useRoute } from "@react-navigation/native";
import CampsScreen from "@/screens/CampsScreen";
import CampDetailScreen from "@/screens/CampDetailScreen";
import { useTheme } from "@/hooks/useTheme";
import { getCommonScreenOptions } from "@/navigation/screenOptions";
import type { MainTabParamList } from "@/navigation/MainTabNavigator";

export type CampsStackParamList = {
  Camps: { filter?: string } | undefined;
  CampDetail: { campId: string; campName: string };
};

const Stack = createNativeStackNavigator<CampsStackParamList>();

export default function CampsStackNavigator() {
  const { theme, isDark } = useTheme();
  const tabRoute = useRoute<RouteProp<MainTabParamList, "CampsTab">>();
  const tabFilter = tabRoute.params?.filter;

  return (
    <Stack.Navigator
      screenOptions={{
        ...getCommonScreenOptions({ theme, isDark }),
      }}
    >
      <Stack.Screen
        name="Camps"
        component={CampsScreen}
        initialParams={{ filter: tabFilter }}
        options={{
          headerTitle: "Camps",
        }}
      />
      <Stack.Screen
        name="CampDetail"
        component={CampDetailScreen}
        options={({ route }) => ({
          headerTitle: route.params.campName,
          headerTransparent: true,
        })}
      />
    </Stack.Navigator>
  );
}
