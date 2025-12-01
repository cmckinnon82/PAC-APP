import React from "react";
import { View, StyleSheet, Linking, Platform } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RouteProp, CommonActions } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import * as WebBrowser from "expo-web-browser";

import { ScreenScrollView } from "@/components/ScreenScrollView";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { usePartyBookingStore } from "@/stores/partyBookingStore";
import { Spacing, Shadows } from "@/constants/theme";
import { formatDate } from "@/utils/date";
import type { MoreStackParamList } from "@/navigation/MoreStackNavigator";

type Props = {
  navigation: NativeStackNavigationProp<MoreStackParamList, "PartyConfirmation">;
  route: RouteProp<MoreStackParamList, "PartyConfirmation">;
};

export default function PartyConfirmationScreen({ navigation, route }: Props) {
  const { theme, isDark } = useTheme();
  const { confirmationNumber, waiverUrl } = route.params;
  const { selectedPackage, selectedDate, selectedTimeSlot, childName, reset } =
    usePartyBookingStore();

  const handleOpenWaiver = async () => {
    try {
      if (Platform.OS === "web") {
        Linking.openURL(waiverUrl);
      } else {
        await WebBrowser.openBrowserAsync(waiverUrl);
      }
    } catch (error) {
      console.error("Failed to open waiver:", error);
    }
  };

  const handleDone = () => {
    reset();
    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{ name: "More" }],
      })
    );
  };

  const formatTimeSlot = (startTime: string, endTime: string): string => {
    const formatTime = (time: string) => {
      const [h, m] = time.split(":");
      const hours = parseInt(h, 10);
      const period = hours >= 12 ? "PM" : "AM";
      const hour12 = hours > 12 ? hours - 12 : hours === 0 ? 12 : hours;
      return `${hour12}:${m} ${period}`;
    };
    return `${formatTime(startTime)} - ${formatTime(endTime)}`;
  };

  return (
    <ScreenScrollView>
      <View style={styles.successSection}>
        <View style={[styles.successIcon, { backgroundColor: theme.success + "20" }]}>
          <Feather name="check-circle" size={48} color={theme.success} />
        </View>
        <ThemedText type="h2" style={styles.successTitle}>
          Party Booked!
        </ThemedText>
        <ThemedText secondary style={styles.successSubtitle}>
          Your birthday party has been successfully booked. A confirmation email has been sent to you.
        </ThemedText>
      </View>

      <Card style={[styles.confirmationCard, !isDark && Shadows.card, isDark && styles.darkBorder]}>
        <View style={styles.confirmationHeader}>
          <ThemedText secondary style={styles.confirmationLabel}>
            Confirmation Number
          </ThemedText>
          <ThemedText style={[styles.confirmationNumber, { color: theme.primary }]}>
            {confirmationNumber}
          </ThemedText>
        </View>
      </Card>

      <Card style={[styles.detailsCard, !isDark && Shadows.card, isDark && styles.darkBorder]}>
        <ThemedText style={styles.detailsTitle}>Party Details</ThemedText>

        <View style={styles.detailRow}>
          <Feather name="gift" size={18} color={theme.textSecondary} />
          <View style={styles.detailContent}>
            <ThemedText secondary style={styles.detailLabel}>Package</ThemedText>
            <ThemedText>{selectedPackage?.name}</ThemedText>
          </View>
        </View>

        <View style={styles.detailRow}>
          <Feather name="star" size={18} color={theme.textSecondary} />
          <View style={styles.detailContent}>
            <ThemedText secondary style={styles.detailLabel}>Birthday Child</ThemedText>
            <ThemedText>{childName}</ThemedText>
          </View>
        </View>

        <View style={styles.detailRow}>
          <Feather name="calendar" size={18} color={theme.textSecondary} />
          <View style={styles.detailContent}>
            <ThemedText secondary style={styles.detailLabel}>Date</ThemedText>
            <ThemedText>{selectedDate ? formatDate(selectedDate, "long") : ""}</ThemedText>
          </View>
        </View>

        <View style={styles.detailRow}>
          <Feather name="clock" size={18} color={theme.textSecondary} />
          <View style={styles.detailContent}>
            <ThemedText secondary style={styles.detailLabel}>Time</ThemedText>
            <ThemedText>
              {selectedTimeSlot
                ? formatTimeSlot(selectedTimeSlot.startTime, selectedTimeSlot.endTime)
                : ""}
            </ThemedText>
          </View>
        </View>
      </Card>

      <Card style={[styles.waiverCard, !isDark && Shadows.card, isDark && styles.darkBorder]}>
        <View style={styles.waiverContent}>
          <Feather name="file-text" size={24} color={theme.warning} />
          <View style={styles.waiverText}>
            <ThemedText style={styles.waiverTitle}>Complete Your Waiver</ThemedText>
            <ThemedText secondary style={styles.waiverDescription}>
              A signed waiver is required before the party. Please complete it now or before your party date.
            </ThemedText>
          </View>
        </View>
        <Button onPress={handleOpenWaiver} style={styles.waiverButton}>
          <Feather name="external-link" size={16} color="#FFFFFF" />
          <ThemedText style={styles.waiverButtonText}>Open Waiver Form</ThemedText>
        </Button>
      </Card>

      <Card style={[styles.nextStepsCard, !isDark && Shadows.card, isDark && styles.darkBorder]}>
        <ThemedText style={styles.nextStepsTitle}>What's Next?</ThemedText>

        <View style={styles.stepItem}>
          <View style={[styles.stepNumber, { backgroundColor: theme.primary }]}>
            <ThemedText style={styles.stepNumberText}>1</ThemedText>
          </View>
          <View style={styles.stepContent}>
            <ThemedText style={styles.stepLabel}>Check Your Email</ThemedText>
            <ThemedText secondary style={styles.stepDescription}>
              You'll receive a confirmation email with all the details.
            </ThemedText>
          </View>
        </View>

        <View style={styles.stepItem}>
          <View style={[styles.stepNumber, { backgroundColor: theme.primary }]}>
            <ThemedText style={styles.stepNumberText}>2</ThemedText>
          </View>
          <View style={styles.stepContent}>
            <ThemedText style={styles.stepLabel}>Complete the Waiver</ThemedText>
            <ThemedText secondary style={styles.stepDescription}>
              Sign the digital waiver form before your party date.
            </ThemedText>
          </View>
        </View>

        <View style={styles.stepItem}>
          <View style={[styles.stepNumber, { backgroundColor: theme.primary }]}>
            <ThemedText style={styles.stepNumberText}>3</ThemedText>
          </View>
          <View style={styles.stepContent}>
            <ThemedText style={styles.stepLabel}>Arrive 15 Minutes Early</ThemedText>
            <ThemedText secondary style={styles.stepDescription}>
              On party day, arrive early to set up and greet your guests.
            </ThemedText>
          </View>
        </View>
      </Card>

      <View style={styles.bottomSpacer} />

      <View style={styles.ctaContainer}>
        <Button onPress={handleDone} style={styles.ctaButton}>
          <ThemedText style={styles.ctaText}>Done</ThemedText>
        </Button>
      </View>
    </ScreenScrollView>
  );
}

const styles = StyleSheet.create({
  successSection: {
    alignItems: "center",
    marginBottom: Spacing.xl,
  },
  successIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.lg,
  },
  successTitle: {
    textAlign: "center",
    marginBottom: Spacing.sm,
  },
  successSubtitle: {
    textAlign: "center",
    lineHeight: 22,
    paddingHorizontal: Spacing.md,
  },
  confirmationCard: {
    marginBottom: Spacing.lg,
    alignItems: "center",
    paddingVertical: Spacing.xl,
  },
  darkBorder: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  confirmationHeader: {
    alignItems: "center",
  },
  confirmationLabel: {
    fontSize: 12,
    marginBottom: Spacing.xs,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  confirmationNumber: {
    fontSize: 24,
    fontWeight: "700",
    letterSpacing: 1,
  },
  detailsCard: {
    marginBottom: Spacing.lg,
  },
  detailsTitle: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: Spacing.md,
    opacity: 0.6,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  detailContent: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 12,
    marginBottom: 2,
  },
  waiverCard: {
    marginBottom: Spacing.lg,
  },
  waiverContent: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  waiverText: {
    flex: 1,
  },
  waiverTitle: {
    fontWeight: "600",
    marginBottom: Spacing.xs,
  },
  waiverDescription: {
    fontSize: 13,
    lineHeight: 18,
  },
  waiverButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
  },
  waiverButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
  nextStepsCard: {
    marginBottom: Spacing.lg,
  },
  nextStepsTitle: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: Spacing.lg,
    opacity: 0.6,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  stepItem: {
    flexDirection: "row",
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  stepNumberText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 14,
  },
  stepContent: {
    flex: 1,
  },
  stepLabel: {
    fontWeight: "600",
    marginBottom: 2,
  },
  stepDescription: {
    fontSize: 13,
    lineHeight: 18,
  },
  bottomSpacer: {
    height: 80,
  },
  ctaContainer: {
    padding: Spacing.lg,
  },
  ctaButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  ctaText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 16,
  },
});
