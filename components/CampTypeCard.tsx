import React from "react";
import { StyleSheet, View, ImageBackground } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { Card } from "@/components/Card";
import { ThemedText } from "@/components/ThemedText";
import { Spacing, BorderRadius } from "@/constants/theme";

interface CampTypeCardProps {
  title: string;
  subtitle: string;
  imageSource: any;
  onPress: () => void;
}

export function CampTypeCard({ title, subtitle, imageSource, onPress }: CampTypeCardProps) {
  return (
    <Card onPress={onPress} noPadding style={styles.card}>
      <ImageBackground
        source={imageSource}
        style={styles.imageBackground}
        imageStyle={styles.image}
      >
        <LinearGradient
          colors={["transparent", "rgba(0,0,0,0.85)"]}
          style={styles.gradient}
        >
          <View style={styles.content}>
            <ThemedText type="h4" style={styles.title}>
              {title}
            </ThemedText>
            <ThemedText style={styles.subtitle}>
              {subtitle}
            </ThemedText>
          </View>
        </LinearGradient>
      </ImageBackground>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    height: 160,
  },
  imageBackground: {
    flex: 1,
    justifyContent: "flex-end",
  },
  image: {
    borderRadius: BorderRadius.md,
  },
  gradient: {
    flex: 1,
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    justifyContent: "flex-end",
  },
  content: {
    gap: Spacing.xs,
  },
  title: {
    color: "#FFFFFF",
  },
  subtitle: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 14,
  },
});
