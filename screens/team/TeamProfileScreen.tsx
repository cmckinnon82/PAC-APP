import React from "react";
import { View, StyleSheet, Pressable, Alert } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";

import { ScreenScrollView } from "@/components/ScreenScrollView";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { MenuListItem } from "@/components/MenuListItem";
import { useTheme } from "@/hooks/useTheme";
import { useTeamAuthStore } from "@/stores/teamAuthStore";
import { Spacing, BorderRadius, Colors, Shadows } from "@/constants/theme";
import type { TeamStackParamList } from "@/navigation/TeamStackNavigator";

type Props = {
  navigation: NativeStackNavigationProp<TeamStackParamList, "TeamProfile">;
};

export default function TeamProfileScreen({ navigation }: Props) {
  const { theme, isDark } = useTheme();
  const { member, groups, logout } = useTeamAuthStore();

  const handleLogout = () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out of the Team Portal?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: () => logout(),
      },
    ]);
  };

  return (
    <ScreenScrollView contentContainerStyle={styles.container}>
      <Card style={styles.profileCard}>
        <View style={[styles.avatar, { backgroundColor: `${theme.primary}20` }]}>
          <ThemedText style={[styles.avatarText, { color: theme.primary }]}>
            {member?.firstName?.[0]}
            {member?.lastName?.[0]}
          </ThemedText>
        </View>
        <ThemedText style={styles.name}>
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
        <View style={[styles.roleBadge, { backgroundColor: `${theme.primary}15` }]}>
          <ThemedText style={[styles.roleText, { color: theme.primary }]}>
            {member?.role === "parent"
              ? "Parent"
              : member?.role === "athlete"
              ? "Athlete"
              : member?.role === "staff"
              ? "Staff"
              : "Admin"}
          </ThemedText>
        </View>
      </Card>

      {groups.length > 0 ? (
        <Card style={styles.groupsCard}>
          <ThemedText style={styles.sectionTitle}>My Groups</ThemedText>
          {groups.map((group) => (
            <View key={group.id} style={styles.groupRow}>
              <Feather name="users" size={18} color={theme.primary} />
              <View style={styles.groupInfo}>
                <ThemedText style={styles.groupName}>{group.name}</ThemedText>
                <ThemedText secondary style={styles.groupType}>
                  {group.groupType.charAt(0).toUpperCase() + group.groupType.slice(1).replace("_", " ")}
                </ThemedText>
              </View>
            </View>
          ))}
        </Card>
      ) : null}

      <Card style={styles.menuCard}>
        <MenuListItem
          icon="users"
          label="My Athletes"
          onPress={() => navigation.navigate("TeamAthletes")}
        />
        <MenuListItem
          icon="bell"
          label="Notification Preferences"
          onPress={() => {}}
        />
        <MenuListItem
          icon="help-circle"
          label="Help & Support"
          onPress={() => {}}
        />
      </Card>

      <View style={styles.logoutSection}>
        <Button
          onPress={handleLogout}
          variant="secondary"
          style={styles.logoutButton}
        >
          Sign Out
        </Button>
      </View>

      <ThemedText secondary style={styles.versionText}>
        Pioneer Team App v1.0.0
      </ThemedText>
    </ScreenScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.lg,
  },
  profileCard: {
    padding: Spacing.xl,
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.md,
  },
  avatarText: {
    fontSize: 28,
    fontWeight: "700",
  },
  name: {
    fontSize: 22,
    fontWeight: "700",
    marginBottom: Spacing.xs,
  },
  email: {
    fontSize: 15,
    marginBottom: 2,
  },
  phone: {
    fontSize: 14,
    marginBottom: Spacing.sm,
  },
  roleBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.md,
    marginTop: Spacing.sm,
  },
  roleText: {
    fontSize: 13,
    fontWeight: "600",
  },
  groupsCard: {
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: Spacing.md,
  },
  groupRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.05)",
  },
  groupInfo: {
    flex: 1,
  },
  groupName: {
    fontSize: 15,
    fontWeight: "500",
  },
  groupType: {
    fontSize: 12,
    marginTop: 2,
  },
  menuCard: {
    marginBottom: Spacing.lg,
  },
  logoutSection: {
    marginBottom: Spacing.lg,
  },
  logoutButton: {
    borderColor: Colors.error,
  },
  versionText: {
    textAlign: "center",
    fontSize: 12,
  },
});
