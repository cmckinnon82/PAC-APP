import React from "react";
import { View, StyleSheet, Linking, Platform, Pressable } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";

import { ScreenScrollView } from "@/components/ScreenScrollView";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { MenuListItem } from "@/components/MenuListItem";
import { Badge } from "@/components/Badge";
import { useTheme } from "@/hooks/useTheme";
import { useAppStore, ThemePreference } from "@/stores/appStore";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { MoreStackParamList } from "@/navigation/MoreStackNavigator";

type MoreScreenProps = {
  navigation: NativeStackNavigationProp<MoreStackParamList, "More">;
};

export default function MoreScreen({ navigation }: MoreScreenProps) {
  const { theme, themePreference } = useTheme();
  const setLeoOpen = useAppStore((state) => state.setLeoOpen);
  const favorites = useAppStore((state) => state.favorites);
  const setThemePreference = useAppStore((state) => state.setThemePreference);

  const themeOptions: { value: ThemePreference; label: string; icon: "smartphone" | "sun" | "moon" }[] = [
    { value: "system", label: "System", icon: "smartphone" },
    { value: "light", label: "Light", icon: "sun" },
    { value: "dark", label: "Dark", icon: "moon" },
  ];

  const handlePhoneCall = () => {
    Linking.openURL("tel:+15555551234");
  };

  const handleEmail = () => {
    Linking.openURL("mailto:info@pioneerathleticcenter.com");
  };

  const handleWebsite = () => {
    Linking.openURL("https://pioneerathleticcenter.com");
  };

  const handleDirections = () => {
    const address = encodeURIComponent("Pioneer Athletic Center");
    const url = Platform.select({
      ios: `maps:?q=${address}`,
      android: `geo:0,0?q=${address}`,
      default: `https://maps.google.com?q=${address}`,
    });
    Linking.openURL(url);
  };

  return (
    <ScreenScrollView>
      <View style={styles.section}>
        <ThemedText type="h3" style={styles.sectionTitle}>
          My Account
        </ThemedText>
        <Card style={styles.menuCard}>
          <MenuListItem
            icon="heart"
            label="My Favorites"
            subtitle={
              favorites.length > 0
                ? `${favorites.length} saved items`
                : "Save programs and camps"
            }
            onPress={() => navigation.navigate("Favorites")}
            rightContent={
              favorites.length > 0 ? (
                <Badge label={String(favorites.length)} variant="primary" />
              ) : undefined
            }
          />
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
          <MenuListItem
            icon="bell"
            label="Notifications"
            subtitle="Manage push notifications"
            onPress={() => navigation.navigate("NotificationSettings")}
          />
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
          <MenuListItem
            icon="user"
            label="Parent Portal"
            subtitle="Account, billing & paperwork"
            onPress={() => navigation.navigate("ParentPortal")}
          />
        </Card>
      </View>

      <View style={styles.section}>
        <ThemedText type="h3" style={styles.sectionTitle}>
          Help & Support
        </ThemedText>
        <Card style={styles.menuCard}>
          <MenuListItem
            icon="help-circle"
            label="FAQs"
            subtitle="Find answers to common questions"
            onPress={() => navigation.navigate("FAQ")}
          />
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
          <MenuListItem
            icon="message-circle"
            label="Chat with LEO"
            subtitle="Get instant answers from our AI assistant"
            onPress={() => setLeoOpen(true)}
          />
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
          <MenuListItem
            icon="mail"
            label="Contact Us"
            subtitle="Send us a message"
            onPress={() => navigation.navigate("Contact")}
          />
        </Card>
      </View>

      <View style={styles.section}>
        <ThemedText type="h3" style={styles.sectionTitle}>
          Contact Information
        </ThemedText>
        <Card style={styles.menuCard}>
          <MenuListItem
            icon="phone"
            label="Call Us"
            subtitle="(555) 555-1234"
            onPress={handlePhoneCall}
          />
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
          <MenuListItem
            icon="mail"
            label="Email"
            subtitle="info@pioneerathleticcenter.com"
            onPress={handleEmail}
          />
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
          <MenuListItem
            icon="map-pin"
            label="Directions"
            subtitle="Get directions to our facility"
            onPress={handleDirections}
          />
        </Card>
      </View>

      <View style={styles.section}>
        <ThemedText type="h3" style={styles.sectionTitle}>
          About
        </ThemedText>
        <Card style={styles.menuCard}>
          <MenuListItem
            icon="globe"
            label="Website"
            subtitle="pioneerathleticcenter.com"
            onPress={handleWebsite}
          />
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
          <MenuListItem
            icon="info"
            label="About Pioneer Athletic"
            subtitle="Learn more about us"
            onPress={handleWebsite}
          />
        </Card>
      </View>

      <View style={styles.section}>
        <ThemedText type="h3" style={styles.sectionTitle}>
          Appearance
        </ThemedText>
        <Card style={styles.menuCard}>
          <View style={styles.themeContainer}>
            <View style={styles.themeHeader}>
              <Feather name="moon" size={20} color={theme.primary} />
              <ThemedText style={styles.themeLabel}>Theme</ThemedText>
            </View>
            <View style={styles.themeOptions}>
              {themeOptions.map((option) => (
                <Pressable
                  key={option.value}
                  onPress={() => setThemePreference(option.value)}
                  style={({ pressed }) => [
                    styles.themeOption,
                    {
                      backgroundColor:
                        themePreference === option.value
                          ? theme.primary
                          : theme.backgroundSecondary,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  <Feather
                    name={option.icon}
                    size={16}
                    color={themePreference === option.value ? "#FFFFFF" : theme.text}
                  />
                  <ThemedText
                    style={[
                      styles.themeOptionText,
                      {
                        color:
                          themePreference === option.value ? "#FFFFFF" : theme.text,
                      },
                    ]}
                  >
                    {option.label}
                  </ThemedText>
                </Pressable>
              ))}
            </View>
          </View>
        </Card>
      </View>

      <View style={styles.footer}>
        <ThemedText secondary style={styles.footerText}>
          Pioneer Athletic Center
        </ThemedText>
        <ThemedText secondary style={styles.versionText}>
          Version 1.0.0
        </ThemedText>
      </View>
    </ScreenScrollView>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    marginBottom: Spacing.md,
  },
  menuCard: {
    paddingVertical: Spacing.sm,
  },
  divider: {
    height: 1,
    marginLeft: 56 + Spacing.lg,
  },
  themeContainer: {
    padding: Spacing.md,
  },
  themeHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  themeLabel: {
    fontSize: 16,
    fontWeight: "500",
  },
  themeOptions: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  themeOption: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.xs,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
  themeOptionText: {
    fontSize: 14,
    fontWeight: "500",
  },
  footer: {
    alignItems: "center",
    paddingVertical: Spacing.xl,
  },
  footerText: {
    fontSize: 14,
  },
  versionText: {
    fontSize: 12,
    marginTop: Spacing.xs,
  },
});
