import React from "react";
import { StyleSheet, View, ImageBackground } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { Card } from "@/components/Card";
import { ThemedText } from "@/components/ThemedText";
import { Badge } from "@/components/Badge";
import { FavoriteButton } from "@/components/FavoriteButton";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { Program, JackrabbitClass } from "@/types/api";

interface ProgramCardProps {
  program: Program;
  classes?: JackrabbitClass[];
  onPress: () => void;
  showFavorite?: boolean;
}

export function ProgramCard({ program, classes, onPress, showFavorite = true }: ProgramCardProps) {
  const { theme } = useTheme();
  
  const totalOpenings = classes?.reduce(
    (sum, c) => sum + c.openings.calculated_openings,
    0
  ) || 0;
  
  const hasAvailability = totalOpenings > 0;

  return (
    <Card onPress={onPress} noPadding style={styles.card}>
      <ImageBackground
        source={{ uri: program.imageUrl || `https://picsum.photos/seed/${program.id}/400/200` }}
        style={styles.imageBackground}
        imageStyle={styles.image}
      >
        <LinearGradient
          colors={["transparent", "rgba(0,0,0,0.8)"]}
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
            <View style={styles.badges}>
              <Badge
                label={program.programCategory?.name || program.jackrabbitCat1 || "Program"}
                variant="primary"
              />
              {hasAvailability ? (
                <Badge
                  label={`${totalOpenings} spots`}
                  variant="success"
                />
              ) : (
                <Badge
                  label="Waitlist"
                  variant="warning"
                />
              )}
            </View>
            <ThemedText type="h4" style={styles.title}>
              {program.name}
            </ThemedText>
            <ThemedText style={styles.ageRange}>
              Ages {program.ageRange}
            </ThemedText>
          </View>
        </LinearGradient>
      </ImageBackground>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    height: 180,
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
  badges: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  title: {
    color: "#FFFFFF",
  },
  ageRange: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 14,
  },
});
