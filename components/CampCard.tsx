import React from "react";
import { StyleSheet, View, ImageBackground } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { Card } from "@/components/Card";
import { ThemedText } from "@/components/ThemedText";
import { Badge } from "@/components/Badge";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { Camp } from "@/types/api";

interface CampCardProps {
  camp: Camp;
  onPress: () => void;
}

export function CampCard({ camp, onPress }: CampCardProps) {
  const { theme } = useTheme();
  
  const nextSession = camp.sessions?.[0];
  const totalAvailability = camp.sessions?.reduce(
    (sum, s) => sum + s.availability,
    0
  ) || 0;

  const formatPrice = (price: number) => {
    return `$${price.toFixed(0)}`;
  };

  return (
    <Card onPress={onPress} noPadding style={styles.card}>
      <ImageBackground
        source={{ uri: camp.imageUrl || `https://picsum.photos/seed/${camp.id}/400/200` }}
        style={styles.imageBackground}
        imageStyle={styles.image}
      >
        <LinearGradient
          colors={["transparent", "rgba(0,0,0,0.85)"]}
          style={styles.gradient}
        >
          <View style={styles.content}>
            <View style={styles.badges}>
              <Badge label={camp.category} variant="primary" />
              {totalAvailability > 0 ? (
                <Badge
                  label={`${totalAvailability} spots`}
                  variant="success"
                />
              ) : (
                <Badge label="Full" variant="error" />
              )}
            </View>
            <ThemedText type="h4" style={styles.title}>
              {camp.name}
            </ThemedText>
            <View style={styles.details}>
              <ThemedText style={styles.ageRange}>
                Ages {camp.ageRange}
              </ThemedText>
              {nextSession ? (
                <ThemedText style={styles.price}>
                  From {formatPrice(nextSession.price)}
                </ThemedText>
              ) : null}
            </View>
          </View>
        </LinearGradient>
      </ImageBackground>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    height: 200,
  },
  imageBackground: {
    flex: 1,
    justifyContent: "flex-end",
  },
  image: {
    borderRadius: BorderRadius.md,
  },
  gradient: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
  },
  content: {
    gap: Spacing.xs,
  },
  badges: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  title: {
    color: "#FFFFFF",
  },
  details: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  ageRange: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 14,
  },
  price: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
});
