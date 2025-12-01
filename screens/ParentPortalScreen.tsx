import React from "react";
import { View, StyleSheet, Alert, Linking, Platform } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import * as WebBrowser from "expo-web-browser";

import { ScreenScrollView } from "@/components/ScreenScrollView";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { MenuListItem } from "@/components/MenuListItem";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { MoreStackParamList } from "@/navigation/MoreStackNavigator";

type ParentPortalScreenProps = {
  navigation: NativeStackNavigationProp<MoreStackParamList, "ParentPortal">;
};

const PORTAL_URL = "https://app.jackrabbitclass.com/jr3.0/ParentPortal/Login?orgId=507514";

export default function ParentPortalScreen({ navigation }: ParentPortalScreenProps) {
  const { theme, isDark } = useTheme();

  const openPortal = async (path?: string) => {
    const url = path ? `${PORTAL_URL}${path}` : PORTAL_URL;
    try {
      if (Platform.OS === "web") {
        Linking.openURL(url);
      } else {
        await WebBrowser.openBrowserAsync(url);
      }
    } catch (error) {
      Alert.alert("Error", "Unable to open the parent portal. Please try again.");
    }
  };

  const portalFeatures = [
    {
      icon: "user",
      title: "Account Information",
      subtitle: "Update contact details and preferences",
      action: () => openPortal(),
    },
    {
      icon: "credit-card",
      title: "Billing & Payments",
      subtitle: "View invoices and payment history",
      action: () => openPortal(),
    },
    {
      icon: "file-text",
      title: "Paperwork & Forms",
      subtitle: "Complete required documentation",
      action: () => openPortal(),
    },
    {
      icon: "calendar",
      title: "Class Schedule",
      subtitle: "View enrolled classes and make changes",
      action: () => openPortal(),
    },
    {
      icon: "users",
      title: "Student Profiles",
      subtitle: "Manage your students' information",
      action: () => openPortal(),
    },
  ];

  return (
    <ScreenScrollView>
      <Card style={styles.heroCard}>
        <View style={styles.heroContent}>
          <View style={[styles.iconContainer, { backgroundColor: theme.primary + "15" }]}>
            <Feather name="users" size={32} color={theme.primary} />
          </View>
          <ThemedText type="h3" style={styles.heroTitle}>
            Parent Portal
          </ThemedText>
          <ThemedText secondary style={styles.heroSubtitle}>
            Access your account, billing, class schedules, and important paperwork through our secure parent portal.
          </ThemedText>
          <Button onPress={() => openPortal()} style={styles.heroButton}>
            <Feather name="external-link" size={18} color="#FFFFFF" />
            <ThemedText style={styles.heroButtonText}>
              Open Parent Portal
            </ThemedText>
          </Button>
        </View>
      </Card>

      <View style={styles.section}>
        <ThemedText type="h4" style={styles.sectionTitle}>
          Quick Access
        </ThemedText>
        <Card style={styles.menuCard}>
          {portalFeatures.map((feature, index) => (
            <React.Fragment key={feature.title}>
              {index > 0 ? (
                <View style={[styles.divider, { backgroundColor: theme.border }]} />
              ) : null}
              <MenuListItem
                icon={feature.icon as any}
                label={feature.title}
                subtitle={feature.subtitle}
                onPress={feature.action}
              />
            </React.Fragment>
          ))}
        </Card>
      </View>

      <View style={styles.section}>
        <ThemedText type="h4" style={styles.sectionTitle}>
          Need Help?
        </ThemedText>
        <Card style={styles.helpCard}>
          <View style={styles.helpContent}>
            <Feather name="help-circle" size={24} color={theme.info} />
            <View style={styles.helpText}>
              <ThemedText type="body">Having trouble logging in?</ThemedText>
              <ThemedText secondary style={styles.helpSubtext}>
                Contact our front desk for password reset assistance or account creation.
              </ThemedText>
            </View>
          </View>
          <View style={styles.helpActions}>
            <Button
              variant="secondary"
              onPress={() => Linking.openURL("tel:+15555551234")}
              style={styles.helpButton}
            >
              <Feather name="phone" size={16} color={theme.primary} />
              <ThemedText style={{ color: theme.primary, marginLeft: Spacing.xs }}>
                Call
              </ThemedText>
            </Button>
            <Button
              variant="secondary"
              onPress={() => Linking.openURL("mailto:info@pioneerathleticcenter.com")}
              style={styles.helpButton}
            >
              <Feather name="mail" size={16} color={theme.primary} />
              <ThemedText style={{ color: theme.primary, marginLeft: Spacing.xs }}>
                Email
              </ThemedText>
            </Button>
          </View>
        </Card>
      </View>

      <View style={styles.infoSection}>
        <View style={[styles.infoRow, { borderColor: theme.border }]}>
          <Feather name="lock" size={16} color={theme.textSecondary} />
          <ThemedText secondary style={styles.infoText}>
            Secure connection with 256-bit encryption
          </ThemedText>
        </View>
        <View style={styles.infoRow}>
          <Feather name="shield" size={16} color={theme.textSecondary} />
          <ThemedText secondary style={styles.infoText}>
            Your data is protected and never shared
          </ThemedText>
        </View>
      </View>
    </ScreenScrollView>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    marginBottom: Spacing.xl,
  },
  heroContent: {
    alignItems: "center",
    paddingVertical: Spacing.lg,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.lg,
  },
  heroTitle: {
    marginBottom: Spacing.sm,
    textAlign: "center",
  },
  heroSubtitle: {
    textAlign: "center",
    marginBottom: Spacing.xl,
    paddingHorizontal: Spacing.md,
    lineHeight: 22,
  },
  heroButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    minWidth: 200,
  },
  heroButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 16,
  },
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
  helpCard: {
    padding: Spacing.lg,
  },
  helpContent: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  helpText: {
    flex: 1,
  },
  helpSubtext: {
    fontSize: 14,
    marginTop: Spacing.xs,
    lineHeight: 20,
  },
  helpActions: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  helpButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  infoSection: {
    paddingVertical: Spacing.lg,
    gap: Spacing.md,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
  },
  infoText: {
    fontSize: 13,
  },
});
