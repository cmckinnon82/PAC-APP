import React, { useEffect } from "react";
import { StyleSheet, View, ViewStyle, StyleProp } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  interpolate,
} from "react-native-reanimated";

import { useTheme } from "@/hooks/useTheme";
import { BorderRadius } from "@/constants/theme";

interface SkeletonLoaderProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

export function SkeletonLoader({
  width = "100%",
  height = 20,
  borderRadius = BorderRadius.sm,
  style,
}: SkeletonLoaderProps) {
  const { theme } = useTheme();
  const shimmer = useSharedValue(0);

  useEffect(() => {
    shimmer.value = withRepeat(
      withTiming(1, { duration: 1200 }),
      -1,
      false
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(shimmer.value, [0, 0.5, 1], [0.3, 0.6, 0.3]),
  }));

  return (
    <Animated.View
      style={[
        styles.skeleton,
        {
          width: width as any,
          height,
          borderRadius,
          backgroundColor: theme.backgroundSecondary,
        },
        style,
        animatedStyle,
      ]}
    />
  );
}

export function CardSkeleton() {
  return (
    <View style={styles.cardSkeleton}>
      <SkeletonLoader height={180} borderRadius={BorderRadius.md} />
    </View>
  );
}

export function ListItemSkeleton() {
  const { theme } = useTheme();
  
  return (
    <View style={[styles.listItemSkeleton, { backgroundColor: theme.backgroundDefault }]}>
      <SkeletonLoader width={56} height={56} borderRadius={8} />
      <View style={styles.listItemContent}>
        <SkeletonLoader width="60%" height={16} />
        <SkeletonLoader width="80%" height={14} />
        <SkeletonLoader width="40%" height={12} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  skeleton: {},
  cardSkeleton: {
    marginBottom: 16,
  },
  listItemSkeleton: {
    flexDirection: "row",
    padding: 16,
    borderRadius: BorderRadius.md,
    gap: 16,
    marginBottom: 12,
  },
  listItemContent: {
    flex: 1,
    gap: 8,
  },
});
