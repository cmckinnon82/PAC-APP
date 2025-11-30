import React from "react";
import { StyleSheet, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withSequence,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import { useTheme } from "@/hooks/useTheme";
import { useAppStore } from "@/stores/appStore";

interface FavoriteButtonProps {
  id: string;
  type: "program" | "camp";
  name: string;
  size?: number;
  style?: any;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function FavoriteButton({
  id,
  type,
  name,
  size = 24,
  style,
}: FavoriteButtonProps) {
  const { theme } = useTheme();
  const favorites = useAppStore((state) => state.favorites);
  const addFavorite = useAppStore((state) => state.addFavorite);
  const removeFavorite = useAppStore((state) => state.removeFavorite);
  
  const scale = useSharedValue(1);
  
  const isFavorited = favorites.some((f) => f.id === id);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    scale.value = withSequence(
      withSpring(1.3, { damping: 10 }),
      withSpring(1, { damping: 10 })
    );
    
    if (isFavorited) {
      removeFavorite(id);
    } else {
      addFavorite(id, type, name);
    }
  };

  return (
    <AnimatedPressable
      onPress={handlePress}
      style={[styles.button, style, animatedStyle]}
      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      accessibilityLabel={isFavorited ? "Remove from favorites" : "Add to favorites"}
      accessibilityRole="button"
    >
      <Feather
        name={isFavorited ? "heart" : "heart"}
        size={size}
        color={isFavorited ? theme.error : theme.textSecondary}
        style={isFavorited ? { opacity: 1 } : { opacity: 0.6 }}
      />
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  button: {
    padding: 4,
  },
});
