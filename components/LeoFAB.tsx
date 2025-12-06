import React from "react";
import { StyleSheet, Pressable, Platform } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { useTheme } from "@/hooks/useTheme";
import { useAppStore } from "@/stores/appStore";
import { Spacing, Shadows } from "@/constants/theme";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const TAB_BAR_HEIGHT = Platform.OS === "ios" ? 84 : 64;

export function LeoFAB() {
  const { theme, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const setLeoOpen = useAppStore((state) => state.setLeoOpen);
  const isInTeamPortal = useAppStore((state) => state.isInTeamPortal);
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.9);
  };

  const handlePressOut = () => {
    scale.value = withSpring(1);
  };

  const handlePress = () => {
    setLeoOpen(true);
  };

  const bottomPosition = TAB_BAR_HEIGHT + Spacing.lg;

  if (isInTeamPortal) {
    return null;
  }

  return (
    <AnimatedPressable
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        styles.fab,
        {
          backgroundColor: theme.primary,
          bottom: bottomPosition,
          right: Spacing.lg,
        },
        !isDark && Shadows.fab,
        isDark && styles.darkBorder,
        animatedStyle,
      ]}
      accessibilityLabel="Chat with LEO Assistant"
      accessibilityRole="button"
    >
      <Feather name="message-circle" size={28} color="#FFFFFF" />
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: "absolute",
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1000,
  },
  darkBorder: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
});
