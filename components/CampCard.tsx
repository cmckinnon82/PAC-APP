import React from "react";
import { StyleSheet, View, ImageBackground } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";

import { Card } from "@/components/Card";
import { ThemedText } from "@/components/ThemedText";
import { Badge } from "@/components/Badge";
import { Spacing, BorderRadius } from "@/constants/theme";
import { formatDate } from "@/utils/date";
import type { Camp } from "@/types/api";

interface CampCardProps {
  camp: Camp;
  onPress: () => void;
}

export function CampCard({ camp, onPress }: CampCardProps) {
  const getDateDisplay = () => {
    if (!camp.startDate) return null;
    const start = formatDate(camp.startDate, "short");
    if (camp.endDate && camp.endDate !== camp.startDate) {
      const end = formatDate(camp.endDate, "short");
      return `${start} - ${end}`;
    }
    return start;
  };

  const dateDisplay = getDateDisplay();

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
              <Badge label="Full" variant="error" />
            </View>
            <ThemedText type="h4" style={styles.title}>
              {camp.name}
            </ThemedText>
            <View style={styles.details}>
              <ThemedText style={styles.ageRange}>
                Ages {camp.ageRange}
              </ThemedText>
              {dateDisplay ? (
                <View style={styles.dateRow}>
                  <Feather name="calendar" size={14} color="rgba(255,255,255,0.8)" />
                  <ThemedText style={styles.dateText}>{dateDisplay}</ThemedText>
                </View>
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
    flex: 1,
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    justifyContent: "flex-end",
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
  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  dateText: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 14,
  },
});
