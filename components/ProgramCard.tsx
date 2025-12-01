import React from "react";
import { StyleSheet, View, ImageBackground } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { Card } from "@/components/Card";
import { ThemedText } from "@/components/ThemedText";
import { Badge } from "@/components/Badge";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { Program, JackrabbitClass } from "@/types/api";

interface ProgramCardProps {
  program: Program;
  classes?: JackrabbitClass[];
  onPress: () => void;
}

export function ProgramCard({ program, onPress }: ProgramCardProps) {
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
          {program.inviteOnly ? (
            <View style={styles.inviteOnlyContainer}>
              <Badge
                label="Invite Only"
                variant="warning"
                style={styles.inviteOnlyBadge}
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
    justifyContent: "space-between",
  },
  inviteOnlyContainer: {
    alignItems: "flex-end",
  },
  inviteOnlyBadge: {
    alignSelf: "flex-end",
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
