import React from "react";
import { View, StyleSheet, Linking, Platform, Pressable } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useNavigation } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";

import { ScreenScrollView } from "@/components/ScreenScrollView";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { MenuListItem } from "@/components/MenuListItem";
import { Badge } from "@/components/Badge";
import { useTheme } from "@/hooks/useTheme";
import { useFooterSettings } from "@/hooks/useApi";
import { useAppStore, ThemePreference, TimeFormat } from "@/stores/appStore";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { MoreStackParamList } from "@/navigation/MoreStackNavigator";
import type { RootStackParamList } from "@/navigation/RootNavigator";

type MoreScreenProps = {
  navigation: NativeStackNavigationProp<MoreStackParamList, "More">;
};

export default function MoreScreen({ navigation }: MoreScreenProps) {
  const { theme, themePreference } = useTheme();
  const rootNavigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const setLeoOpen = useAppStore((state) => state.setLeoOpen);
  const favoriteClasses = useAppStore((state) => state.favoriteClasses);
  const setThemePreference = useAppStore((state) => state.setThemePreference);
  const timeFormat = useAppStore((state) => state.timeFormat);
  const setTimeFormat = useAppStore((state) => state.setTimeFormat);
  const { data: footerSettings } = useFooterSettings();

  const themeOptions: { value: ThemePreference; label: string; icon: "smartphone" | "sun" | "moon" }[] = [
    { value: "system", label: "System", icon: "smartphone" },
    { value: "light", label: "Light", icon: "sun" },
    { value: "dark", label: "Dark", icon: "moon" },
  ];

  const timeFormatOptions: { value: TimeFormat; label: string }[] = [
    { value: "12h", label: "12 Hour" },
    { value: "24h", label: "24 Hour" },
  ];

  const phone = footerSettings?.phone || "(555) 123-4567";
  const email = footerSettings?.email || "info@pioneerathleticcenter.com";
  const address = footerSettings?.address || "Pioneer Athletic Center";

  const handlePhoneCall = () => {
    const phoneNumber = phone.replace(/[^0-9+]/g, "");
    Linking.openURL(`tel:${phoneNumber}`);
  };

  const handleEmail = () => {
    Linking.openURL(`mailto:${email}`);
  };

  const handleWebsite = () => {
    Linking.openURL("https://pioneerathleticcenter.com");
  };

  const handleDirections = () => {
    const encodedAddress = encodeURIComponent(address);
    const url = Platform.select({
      ios: `maps:?q=${encodedAddress}`,
      android: `geo:0,0?q=${encodedAddress}`,
      default: `https://maps.google.com?q=${encodedAddress}`,
    });
    Linking.openURL(url);
  };

  const getTodayHours = () => {
    if (!footerSettings?.businessHours) return "Hours unavailable";
    const dayNames = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] as const;
    const today = dayNames[new Date().getDay()];
    const hoursArray = footerSettings.businessHours[today];
    
    if (!hoursArray || hoursArray.length === 0) {
      return "Closed today";
    }
    
    const firstEntry = hoursArray[0]?.toUpperCase() || "";
    if (firstEntry === "CLOSED") {
      return "Closed today";
    }
    if (firstEntry === "EVENTS ONLY") {
      return "Events only";
    }
    
    return hoursArray.join(", ");
  };

  return (
    <ScreenScrollView>
      <View style={styles.section}>
        <ThemedText type="h3" style={styles.sectionTitle}>
          Team
        </ThemedText>
        <Card style={styles.menuCard}>
          <MenuListItem
            icon="users"
            label="Team Portal"
            subtitle="Announcements, events & more for team families"
            onPress={() => rootNavigation.navigate("TeamPortal")}
          />
        </Card>
      </View>

      <View style={styles.section}>
        <ThemedText type="h3" style={styles.sectionTitle}>
          My Account
        </ThemedText>
        <Card style={styles.menuCard}>
          <MenuListItem
            icon="heart"
            label="My Favorites"
            subtitle={
              favoriteClasses.length > 0
                ? `${favoriteClasses.length} saved classes`
                : "Save your favorite classes"
            }
            onPress={() => navigation.navigate("Favorites")}
            rightContent={
              favoriteClasses.length > 0 ? (
                <Badge label={String(favoriteClasses.length)} variant="primary" />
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
          Book Now
        </ThemedText>
        <Card style={styles.menuCard}>
          <MenuListItem
            icon="gift"
            label="Birthday Parties"
            subtitle="Book your celebration"
            onPress={() => navigation.navigate("PartiesHome")}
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
            subtitle={phone}
            onPress={handlePhoneCall}
          />
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
          <MenuListItem
            icon="map-pin"
            label="Address"
            subtitle={address}
            onPress={handleDirections}
          />
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
          <MenuListItem
            icon="clock"
            label="Hours"
            subtitle={getTodayHours()}
            onPress={() => navigation.navigate("Hours")}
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
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
          <View style={styles.themeContainer}>
            <View style={styles.themeHeader}>
              <Feather name="clock" size={20} color={theme.primary} />
              <ThemedText style={styles.themeLabel}>Time Format</ThemedText>
            </View>
            <View style={styles.themeOptions}>
              {timeFormatOptions.map((option) => (
                <Pressable
                  key={option.value}
                  onPress={() => setTimeFormat(option.value)}
                  style={({ pressed }) => [
                    styles.themeOption,
                    {
                      backgroundColor:
                        timeFormat === option.value
                          ? theme.primary
                          : theme.backgroundSecondary,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  <ThemedText
                    style={[
                      styles.themeOptionText,
                      {
                        color:
                          timeFormat === option.value ? "#FFFFFF" : theme.text,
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
