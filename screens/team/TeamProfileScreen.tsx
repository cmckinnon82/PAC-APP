import React from "react";
import { View, StyleSheet, Pressable, Alert } from "react-native";
import { Feather } from "@expo/vector-icons";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";

import { ScreenScrollView } from "@/components/ScreenScrollView";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { useTheme } from "@/hooks/useTheme";
import { useTeamAuthStore } from "@/stores/teamAuthStore";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { TeamStackParamList } from "@/navigation/TeamNavigator";

type Props = {
  navigation: NativeStackNavigationProp<TeamStackParamList, "TeamProfile">;
};

export default function TeamProfileScreen({ navigation }: Props) {
  const { theme, isDark } = useTheme();
  const { member, athletes, groups, logout } = useTeamAuthStore();

  const handleLogout = async () => {
    Alert.alert(
      "Sign Out",
      "Are you sure you want to sign out?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Sign Out",
          style: "destructive",
          onPress: async () => {
            await logout();
          },
        },
      ]
    );
  };

  return (
    <ScreenScrollView>
      <View style={styles.container}>
        <Card style={styles.profileCard}>
          <View style={[styles.avatarContainer, { backgroundColor: theme.primary }]}>
            <ThemedText style={styles.avatarText}>
              {member?.firstName?.[0]?.toUpperCase() || "U"}
              {member?.lastName?.[0]?.toUpperCase() || ""}
            </ThemedText>
          </View>
          <ThemedText type="subtitle" style={styles.name}>
            {member?.firstName} {member?.lastName}
          </ThemedText>
          <ThemedText secondary style={styles.email}>
            {member?.email}
          </ThemedText>
          {member?.phone ? (
            <ThemedText secondary style={styles.phone}>
              {member.phone}
            </ThemedText>
          ) : null}
        </Card>

        {athletes.length > 0 ? (
          <View style={styles.section}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>
              My Athletes
            </ThemedText>
            {athletes.map((athlete) => (
              <Card key={athlete.id} style={styles.athleteCard}>
                <View style={styles.athleteRow}>
                  <View style={[styles.athleteAvatar, { backgroundColor: `${theme.primary}15` }]}>
                    <ThemedText style={[styles.athleteInitial, { color: theme.primary }]}>
                      {athlete.firstName?.[0]?.toUpperCase() || "A"}
                    </ThemedText>
                  </View>
                  <View style={styles.athleteInfo}>
                    <ThemedText style={styles.athleteName}>
                      {athlete.firstName} {athlete.lastName}
                    </ThemedText>
                    {athlete.levelName ? (
                      <ThemedText secondary style={styles.athleteLevel}>
                        {athlete.levelName}
                      </ThemedText>
                    ) : null}
                    {athlete.approximateAge ? (
                      <ThemedText secondary style={styles.athleteAge}>
                        Age {athlete.approximateAge}
                      </ThemedText>
                    ) : null}
                  </View>
                </View>
              </Card>
            ))}
          </View>
        ) : null}

        {groups.length > 0 ? (
          <View style={styles.section}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>
              My Groups
            </ThemedText>
            {groups.map((group) => (
              <Card key={group.id} style={styles.groupCard}>
                <View style={styles.groupRow}>
                  <View style={[styles.groupIcon, { backgroundColor: `${theme.primary}15` }]}>
                    <Feather name="users" size={18} color={theme.primary} />
                  </View>
                  <ThemedText style={styles.groupName}>{group.name}</ThemedText>
                </View>
              </Card>
            ))}
          </View>
        ) : null}

        <Pressable
          onPress={handleLogout}
          style={[styles.logoutButton, { borderColor: "#DC2626" }]}
        >
          <Feather name="log-out" size={18} color="#DC2626" />
          <ThemedText style={[styles.logoutText, { color: "#DC2626" }]}>
            Sign Out
          </ThemedText>
        </Pressable>
      </View>
    </ScreenScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingVertical: Spacing.lg,
  },
  profileCard: {
    alignItems: "center",
    padding: Spacing.xl,
    marginBottom: Spacing.xl,
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.md,
  },
  avatarText: {
    color: "#FFFFFF",
    fontSize: 28,
    fontWeight: "700",
  },
  name: {
    marginBottom: Spacing.xs,
  },
  email: {
    fontSize: 14,
  },
  phone: {
    fontSize: 14,
    marginTop: 4,
  },
  section: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    marginBottom: Spacing.md,
  },
  athleteCard: {
    marginBottom: Spacing.sm,
    padding: Spacing.md,
  },
  athleteRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  athleteAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  athleteInitial: {
    fontSize: 18,
    fontWeight: "600",
  },
  athleteInfo: {
    flex: 1,
  },
  athleteName: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 2,
  },
  athleteLevel: {
    fontSize: 13,
  },
  athleteAge: {
    fontSize: 12,
  },
  groupCard: {
    marginBottom: Spacing.sm,
    padding: Spacing.md,
  },
  groupRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  groupIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  groupName: {
    flex: 1,
    fontSize: 15,
    fontWeight: "500",
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.md,
    borderWidth: 1,
    borderRadius: BorderRadius.sm,
    gap: Spacing.sm,
    marginTop: Spacing.lg,
  },
  logoutText: {
    fontSize: 16,
    fontWeight: "600",
  },
});
