import React from "react";
import { StyleSheet, View, ImageBackground } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { Card } from "@/components/Card";
import { ThemedText } from "@/components/ThemedText";
import { Badge } from "@/components/Badge";
import { FavoriteButton } from "@/components/FavoriteButton";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { Program, JackrabbitClass } from "@/types/api";

interface ProgramCardProps {
  program: Program;
  classes?: JackrabbitClass[];
  onPress: () => void;
  showFavorite?: boolean;
}

export function ProgramCard({ program, onPress, showFavorite = true }: ProgramCardProps) {
  return (
    <Card onPress={onPress} noPadding style={styles.card}>
      <ImageBackground
        source={{ uri: program.imageUrl || `https://picsum.photos/seed/${program.id}/400/200` }}
        style={styles.imageBackground}
        imageStyle={styles.image}
      >
        <LinearGradient
          colors={["transparent", "rgba(0,0,0,0.85)"]}
          style={styles.gradient}
        >
          {showFavorite ? (
            <View style={styles.favoriteContainer}>
              <FavoriteButton
                id={String(program.id)}
                type="program"
                name={program.name}
                size={22}
              />
            </View>
          ) : null}
          <View style={styles.content}>
            {program.programCategory?.name ? (
              <Badge
                label={program.programCategory.name}
                variant="primary"
                style={styles.categoryBadge}
              />
            ) : null}
            <ThemedText type="h2" style={styles.title}>
              {program.name}
            </ThemedText>
            {program.ageRange ? (
              <ThemedText style={styles.ageRange}>
                Ages {program.ageRange}
              </ThemedText>
            ) : null}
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
    flex: 1,
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    justifyContent: "flex-end",
  },
  favoriteContainer: {
    position: "absolute",
    top: Spacing.sm,
    right: Spacing.sm,
    backgroundColor: "rgba(255,255,255,0.9)",
    borderRadius: BorderRadius.full,
    padding: Spacing.xs,
  },
  content: {
    gap: Spacing.xs,
  },
  categoryBadge: {
    alignSelf: "flex-start",
    marginBottom: Spacing.xs,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "700",
  },
  ageRange: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 15,
    marginTop: Spacing.xs,
  },
});
