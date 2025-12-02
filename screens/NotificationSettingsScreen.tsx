import React, { useEffect, useState } from "react";
import { View, StyleSheet, Switch, Platform, Alert, Linking } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";

import { ScreenScrollView } from "@/components/ScreenScrollView";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { useAppStore } from "@/stores/appStore";
import { registerPushToken, updateTokenPreferences, NotificationPreferences } from "@/services/pushService";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { MoreStackParamList } from "@/navigation/MoreStackNavigator";

type NotificationSettingsScreenProps = {
  navigation: NativeStackNavigationProp<MoreStackParamList, "NotificationSettings">;
};

export default function NotificationSettingsScreen({
  navigation,
}: NotificationSettingsScreenProps) {
  const { theme, isDark } = useTheme();
  const [permissionStatus, setPermissionStatus] = useState<string>("undetermined");
  
  const notificationSettings = useAppStore((state) => state.notificationSettings);
  const updateNotificationSettings = useAppStore((state) => state.updateNotificationSettings);
  const pushToken = useAppStore((state) => state.pushToken);
  const setPushToken = useAppStore((state) => state.setPushToken);

  useEffect(() => {
    checkPermissionStatus();
  }, []);

  const checkPermissionStatus = async () => {
    if (Platform.OS === "web") {
      setPermissionStatus("web");
      return;
    }
    
    const { status } = await Notifications.getPermissionsAsync();
    setPermissionStatus(status);
    
    if (status === "granted" && !pushToken) {
      await registerExistingToken();
    }
  };
  
  const registerExistingToken = async () => {
    try {
      const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
      
      if (!projectId) {
        console.log("No projectId found, skipping token registration");
        return;
      }
      
      const token = await Notifications.getExpoPushTokenAsync({ projectId });
      setPushToken(token.data);
      
      console.log("Registering existing token on screen load...");
      const success = await registerPushToken({
        token: token.data,
        preferences: {
          classReminders: notificationSettings.classReminders,
          announcements: notificationSettings.announcements,
          eventUpdates: notificationSettings.eventUpdates,
          emergencyAlerts: notificationSettings.emergencyAlerts,
          promotions: notificationSettings.promotions,
        },
      });
      
      if (success) {
        console.log("Token registered successfully on screen load");
      } else {
        console.log("Token registration failed on screen load");
      }
    } catch (error) {
      console.error("Error registering existing token:", error);
    }
  };

  const openDeviceSettings = async () => {
    if (Platform.OS === "web") return;
    
    try {
      await Linking.openSettings();
    } catch (error) {
      console.error("Failed to open settings:", error);
      Alert.alert(
        "Settings",
        Platform.OS === "ios"
          ? "Please open Settings > Pioneer Athletic and enable Notifications."
          : "Please open Settings > Apps > Pioneer Athletic > Notifications and enable them."
      );
    }
  };

  const requestPermissions = async () => {
    if (Platform.OS === "web") {
      Alert.alert(
        "Notifications",
        "Push notifications are only available in the Expo Go app. Scan the QR code to test on your device."
      );
      return;
    }

    try {
      const { status: existingStatus, canAskAgain } = await Notifications.getPermissionsAsync();
      
      if (existingStatus === "denied" && !canAskAgain) {
        Alert.alert(
          "Notifications Disabled",
          "To enable notifications, please go to your device settings and allow notifications for this app.",
          [
            { text: "Cancel", style: "cancel" },
            { text: "Open Settings", onPress: openDeviceSettings },
          ]
        );
        return;
      }

      const { status } = await Notifications.requestPermissionsAsync();
      setPermissionStatus(status);

      if (status === "granted") {
        try {
          const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
          
          if (!projectId) {
            Alert.alert(
              "Setup Required",
              "Push notifications require a development build. Please contact support for the production app with push notification support."
            );
            return;
          }
          
          const token = await Notifications.getExpoPushTokenAsync({
            projectId,
          });
          setPushToken(token.data);
          
          const success = await registerPushToken({
            token: token.data,
            preferences: {
              classReminders: notificationSettings.classReminders,
              announcements: notificationSettings.announcements,
              eventUpdates: notificationSettings.eventUpdates,
              emergencyAlerts: true,
              promotions: notificationSettings.promotions,
            },
          });
          
          if (success) {
            Alert.alert(
              "Notifications Enabled",
              "You will now receive push notifications from Pioneer Athletic Center."
            );
          } else {
            Alert.alert(
              "Registration Failed",
              "Could not register for push notifications. Please try again later."
            );
          }
        } catch (tokenError) {
          console.error("Failed to get push token:", tokenError);
          Alert.alert(
            "Setup Required", 
            "Push notifications require a development build with EAS. The production app will include full push notification support."
          );
        }
      }
    } catch (error) {
      console.error("Failed to request notification permissions:", error);
      Alert.alert(
        "Error",
        "Unable to request notification permissions. Please try again."
      );
    }
  };

  const handlePreferenceChange = async (key: keyof typeof notificationSettings, value: boolean) => {
    updateNotificationSettings({ [key]: value });
    
    if (pushToken) {
      const updatedPreferences: NotificationPreferences = {
        classReminders: key === "classReminders" ? value : notificationSettings.classReminders,
        announcements: key === "announcements" ? value : notificationSettings.announcements,
        eventUpdates: key === "eventUpdates" ? value : notificationSettings.eventUpdates,
        emergencyAlerts: key === "emergencyAlerts" ? value : notificationSettings.emergencyAlerts,
        promotions: key === "promotions" ? value : notificationSettings.promotions,
      };
      
      await updateTokenPreferences(pushToken, updatedPreferences);
    }
  };

  const renderSettingRow = (
    label: string,
    subtitle: string,
    key: keyof typeof notificationSettings,
    icon: string
  ) => {
    const isDisabled = permissionStatus !== "granted" && Platform.OS !== "web";
    
    return (
      <View
        style={[
          styles.settingRow,
          { opacity: isDisabled ? 0.5 : 1 },
        ]}
      >
        <View style={[styles.iconContainer, { backgroundColor: theme.backgroundSecondary }]}>
          <Feather name={icon as any} size={20} color={theme.primary} />
        </View>
        <View style={styles.settingContent}>
          <ThemedText type="body">{label}</ThemedText>
          <ThemedText secondary style={styles.subtitle}>
            {subtitle}
          </ThemedText>
        </View>
        <Switch
          value={notificationSettings[key]}
          onValueChange={(value) => handlePreferenceChange(key, value)}
          disabled={isDisabled}
          trackColor={{ false: theme.backgroundTertiary, true: theme.primary }}
          thumbColor="#FFFFFF"
        />
      </View>
    );
  };

  const isWeb = Platform.OS === "web";
  const isEnabled = permissionStatus === "granted" || isWeb;

  return (
    <ScreenScrollView>
      {!isEnabled && !isWeb ? (
        <Card style={styles.permissionCard}>
          <View style={styles.permissionContent}>
            <View style={[styles.permissionIcon, { backgroundColor: theme.warning + "20" }]}>
              <Feather name="bell-off" size={28} color={theme.warning} />
            </View>
            <ThemedText type="h4" style={styles.permissionTitle}>
              Enable Notifications
            </ThemedText>
            <ThemedText secondary style={styles.permissionText}>
              Stay updated with class reminders, announcements, and special offers from Pioneer Athletic Center.
            </ThemedText>
            <Button onPress={requestPermissions} style={styles.permissionButton}>
              Enable Notifications
            </Button>
          </View>
        </Card>
      ) : null}

      {isWeb ? (
        <Card style={styles.webNotice}>
          <View style={styles.webNoticeContent}>
            <Feather name="smartphone" size={24} color={theme.info} />
            <ThemedText secondary style={styles.webNoticeText}>
              Push notifications are only available on mobile devices. Use Expo Go to test on your device.
            </ThemedText>
          </View>
        </Card>
      ) : null}

      <View style={styles.section}>
        <ThemedText type="h4" style={styles.sectionTitle}>
          Notification Preferences
        </ThemedText>
        <Card style={styles.settingsCard}>
          {renderSettingRow(
            "Class Reminders",
            "Get reminded before your classes",
            "classReminders",
            "clock"
          )}
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
          {renderSettingRow(
            "Announcements",
            "Important updates from Pioneer Athletic",
            "announcements",
            "volume-2"
          )}
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
          {renderSettingRow(
            "Event Updates",
            "Updates about upcoming events",
            "eventUpdates",
            "calendar"
          )}
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
          {renderSettingRow(
            "Emergency & Closures",
            "Facility closures and urgent alerts",
            "emergencyAlerts",
            "alert-triangle"
          )}
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
          {renderSettingRow(
            "Promotions & Offers",
            "Special deals and discount alerts",
            "promotions",
            "tag"
          )}
        </Card>
      </View>

      {pushToken ? (
        <View style={styles.tokenInfo}>
          <ThemedText secondary style={styles.tokenLabel}>
            Push Token Registered
          </ThemedText>
          <View style={[styles.tokenStatus, { backgroundColor: theme.success + "20" }]}>
            <Feather name="check-circle" size={14} color={theme.success} />
            <ThemedText style={[styles.tokenStatusText, { color: theme.success }]}>
              Connected
            </ThemedText>
          </View>
        </View>
      ) : null}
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
  permissionCard: {
    marginBottom: Spacing.xl,
  },
  permissionContent: {
    alignItems: "center",
    paddingVertical: Spacing.lg,
  },
  permissionIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.lg,
  },
  permissionTitle: {
    marginBottom: Spacing.sm,
    textAlign: "center",
  },
  permissionText: {
    textAlign: "center",
    marginBottom: Spacing.lg,
    paddingHorizontal: Spacing.lg,
  },
  permissionButton: {
    minWidth: 200,
  },
  webNotice: {
    marginBottom: Spacing.xl,
  },
  webNoticeContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  webNoticeText: {
    flex: 1,
    fontSize: 14,
  },
  settingsCard: {
    paddingVertical: Spacing.sm,
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  settingContent: {
    flex: 1,
    marginRight: Spacing.md,
  },
  subtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  divider: {
    height: 1,
    marginLeft: 72,
  },
  tokenInfo: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.md,
    paddingVertical: Spacing.lg,
  },
  tokenLabel: {
    fontSize: 13,
  },
  tokenStatus: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  tokenStatusText: {
    fontSize: 12,
    fontWeight: "600",
  },
});
