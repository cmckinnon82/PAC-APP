import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import CampsScreen from "@/screens/CampsScreen";
import CampDetailScreen from "@/screens/CampDetailScreen";
import { useTheme } from "@/hooks/useTheme";
import { getCommonScreenOptions } from "@/navigation/screenOptions";

export type CampsStackParamList = {
  Camps: undefined;
  CampDetail: { campId: string; campName: string };
};

const Stack = createNativeStackNavigator<CampsStackParamList>();

export default function CampsStackNavigator() {
  const { theme, isDark } = useTheme();

  return (
    <Stack.Navigator
      screenOptions={{
        ...getCommonScreenOptions({ theme, isDark }),
      }}
    >
      <Stack.Screen
        name="Camps"
        component={CampsScreen}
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
