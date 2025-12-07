import React from "react";
import {
  View,
  StyleSheet,
  Pressable,
  Image,
} from "react-native";
import {
  createDrawerNavigator,
  DrawerContentScrollView,
  DrawerContentComponentProps,
} from "@react-navigation/drawer";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTheme } from "@/hooks/useTheme";
import { useTeamAuthStore } from "@/stores/teamAuthStore";
import { ThemedText } from "@/components/ThemedText";
import { Spacing, BorderRadius } from "@/constants/theme";
import TeamTabNavigator from "./TeamTabNavigator";

export type TeamDrawerParamList = {
  TeamTabs: undefined;
};

const Drawer = createDrawerNavigator<TeamDrawerParamList>();

interface DrawerItemProps {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  isActive?: boolean;
  onPress: () => void;
  danger?: boolean;
}

function DrawerItem({ icon, label, isActive, onPress, danger }: DrawerItemProps) {
  const { theme } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.drawerItem,
        isActive && { backgroundColor: `${theme.primary}15` },
        pressed && { opacity: 0.7 },
      ]}
    >
      <Feather
        name={icon}
        size={20}
        color={danger ? theme.error : isActive ? theme.primary : theme.textSecondary}
      />
      <ThemedText
        style={[
          styles.drawerItemLabel,
          isActive && { color: theme.primary },
          danger && { color: theme.error },
        ]}
      >
        {label}
      </ThemedText>
    </Pressable>
  );
}

function CustomDrawerContent(props: DrawerContentComponentProps) {
  const { theme, isDark } = useTheme();
  const { member, logout } = useTeamAuthStore();
  const insets = useSafeAreaInsets();
  const { navigation, state } = props;

  const currentRouteName = state.routeNames[state.index];

  const navigateToTab = (tabName: string) => {
    navigation.navigate("TeamTabs", { screen: tabName });
    navigation.closeDrawer();
  };

  const navigateToScreen = (screenName: string) => {
    const parent = navigation.getParent();
    if (parent) {
      parent.navigate(screenName as any);
    }
    navigation.closeDrawer();
  };

  const handleLogout = async () => {
    navigation.closeDrawer();
    try {
      await logout();
      const stackNav = navigation.getParent()?.getParent();
      if (stackNav) {
        stackNav.reset({
          index: 0,
          routes: [{ name: "Main" }],
        });
      }
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  return (
    <DrawerContentScrollView
      {...props}
      contentContainerStyle={[
        styles.drawerContent,
        { backgroundColor: theme.backgroundRoot },
      ]}
    >
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <View style={styles.logoContainer}>
          <Image
            source={require("@/assets/images/pac-logo.png")}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>
        <Pressable
          onPress={() => navigation.closeDrawer()}
          style={[styles.closeButton, { backgroundColor: theme.primary }]}
        >
          <Feather name="x" size={20} color="#FFFFFF" />
        </Pressable>
      </View>

      <ThemedText style={styles.welcomeText}>
        Welcome, {member?.firstName || "Team Member"}!
      </ThemedText>

      <View style={styles.menuItems}>
        <DrawerItem
          icon="home"
          label="Home"
          isActive={currentRouteName === "TeamTabs"}
          onPress={() => navigateToTab("TeamHomeTab")}
        />
        <DrawerItem
          icon="bell"
          label="Updates"
          onPress={() => navigateToTab("TeamUpdatesTab")}
        />
        <DrawerItem
          icon="users"
          label="Athletes"
          onPress={() => navigateToScreen("TeamAthletes")}
        />
        <DrawerItem
          icon="calendar"
          label="Events & Meets"
          onPress={() => navigateToTab("TeamCompetitionsTab")}
        />
        <DrawerItem
          icon="message-circle"
          label="Chat"
          onPress={() => navigateToTab("TeamChatTab")}
        />
        <DrawerItem
          icon="file-text"
          label="Documents"
          onPress={() => navigateToScreen("TeamDocuments")}
        />
      </View>

      <View style={[styles.mainAppSection, { borderTopColor: theme.border }]}>
        <DrawerItem
          icon="arrow-left-circle"
          label="Back to Main App"
          onPress={() => {
            navigation.closeDrawer();
            const stackNav = navigation.getParent()?.getParent();
            if (stackNav) {
              stackNav.navigate("Main" as any);
            }
          }}
        />
      </View>

      <View style={[styles.logoutSection, { borderTopColor: theme.border }]}>
        <DrawerItem
          icon="log-out"
          label="Logout"
          onPress={handleLogout}
          danger
        />
      </View>
    </DrawerContentScrollView>
  );
}

export default function TeamDrawerNavigator() {
  const { theme } = useTheme();

  return (
    <Drawer.Navigator
      drawerContent={(props) => <CustomDrawerContent {...props} />}
      screenOptions={{
        headerShown: false,
        drawerType: "front",
        drawerStyle: {
          width: 280,
          backgroundColor: theme.backgroundRoot,
        },
        overlayColor: "rgba(0,0,0,0.5)",
      }}
    >
      <Drawer.Screen name="TeamTabs" component={TeamTabNavigator} />
    </Drawer.Navigator>
  );
}

const styles = StyleSheet.create({
  drawerContent: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
  },
  logoContainer: {
    height: 40,
    justifyContent: "center",
  },
  logo: {
    height: 32,
    width: 80,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  welcomeText: {
    fontSize: 18,
    fontWeight: "500",
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  menuItems: {
    paddingHorizontal: Spacing.sm,
  },
  drawerItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.xs,
  },
  drawerItemLabel: {
    marginLeft: Spacing.md,
    fontSize: 16,
  },
  mainAppSection: {
    marginTop: "auto",
    paddingTop: Spacing.md,
    paddingHorizontal: Spacing.sm,
    borderTopWidth: 1,
  },
  logoutSection: {
    paddingTop: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    borderTopWidth: 1,
  },
});
