import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import ProgramsScreen from "@/screens/ProgramsScreen";
import ProgramDetailScreen from "@/screens/ProgramDetailScreen";
import EvaluationRequestScreen from "@/screens/EvaluationRequestScreen";
import { useTheme } from "@/hooks/useTheme";
import { getCommonScreenOptions } from "@/navigation/screenOptions";

export type ProgramsStackParamList = {
  Programs: undefined;
  ProgramDetail: { programId: string; programName: string };
  EvaluationRequest: { programId: string; programName: string };
};

const Stack = createNativeStackNavigator<ProgramsStackParamList>();

export default function ProgramsStackNavigator() {
  const { theme, isDark } = useTheme();

  return (
    <Stack.Navigator
      screenOptions={{
        ...getCommonScreenOptions({ theme, isDark }),
      }}
    >
      <Stack.Screen
        name="Programs"
        component={ProgramsScreen}
        options={{
          headerTitle: "Programs",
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
        name="EvaluationRequest"
        component={EvaluationRequestScreen}
        options={{
          headerTitle: "Request Evaluation",
        }}
      />
    </Stack.Navigator>
  );
}
