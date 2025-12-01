import React, { useState } from "react";
import { View, StyleSheet, Alert, ActivityIndicator } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";

import { ScreenScrollView } from "@/components/ScreenScrollView";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { useCreatePartyBooking } from "@/hooks/useApi";
import { usePartyBookingStore } from "@/stores/partyBookingStore";
import { Spacing, Shadows } from "@/constants/theme";
import { formatDate } from "@/utils/date";
import type { PartiesStackParamList } from "@/navigation/PartiesStackNavigator";
import type { PartyBookingRequest } from "@/types/api";

type Props = {
  navigation: NativeStackNavigationProp<PartiesStackParamList, "PartyReview">;
};

function formatPrice(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

function formatTimeSlot(startTime: string, endTime: string): string {
  const formatTime = (time: string) => {
    const [h, m] = time.split(":");
    const hours = parseInt(h, 10);
    const period = hours >= 12 ? "PM" : "AM";
    const hour12 = hours > 12 ? hours - 12 : hours === 0 ? 12 : hours;
    return `${hour12}:${m} ${period}`;
  };
  return `${formatTime(startTime)} - ${formatTime(endTime)}`;
}

export default function PartyReviewScreen({ navigation }: Props) {
  const { theme, isDark } = useTheme();
  const createBooking = useCreatePartyBooking();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    selectedPackage,
    selectedDate,
    selectedTimeSlot,
    guestCount,
    selectedAddOns,
    childName,
    childAge,
    customerName,
    contactEmail,
    contactPhone,
    notes,
    formData,
    getTotal,
    getDepositAmount,
  } = usePartyBookingStore();

  const handleSubmit = async () => {
    if (!selectedPackage || !selectedDate || !selectedTimeSlot) {
      Alert.alert("Error", "Missing booking information. Please start over.");
      return;
    }

    setIsSubmitting(true);

    const bookingData: PartyBookingRequest = {
      date: selectedDate,
      startTime: selectedTimeSlot.startTime,
      childName,
      childAge: childAge || undefined,
      guestCount,
      customerName,
      contactEmail,
      contactPhone: contactPhone.replace(/\D/g, ""),
      packageId: selectedPackage.id,
      notes: notes || undefined,
      selectedAddOns: selectedAddOns.length > 0 ? selectedAddOns : undefined,
      formData: Object.keys(formData).length > 0 ? formData : undefined,
    };

    try {
      const result = await createBooking.mutateAsync(bookingData);
      navigation.replace("PartyConfirmation", {
        confirmationNumber: result.confirmationNumber,
        waiverUrl: result.waiverUrl,
      });
    } catch (error) {
      Alert.alert(
        "Booking Failed",
        error instanceof Error ? error.message : "Unable to complete booking. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const total = getTotal();
  const deposit = getDepositAmount();

  return (
    <ScreenScrollView>
      <Card style={[styles.summaryCard, !isDark && Shadows.card, isDark && styles.darkBorder]}>
        <View style={styles.summaryHeader}>
          <Feather name="gift" size={24} color={theme.primary} />
          <View style={styles.summaryHeaderText}>
            <ThemedText type="h3" style={styles.packageName}>
              {selectedPackage?.name} Package
            </ThemedText>
            <ThemedText secondary>Birthday Party Booking</ThemedText>
          </View>
        </View>
      </Card>

      <Card style={[styles.detailsCard, !isDark && Shadows.card, isDark && styles.darkBorder]}>
        <ThemedText style={styles.detailsTitle}>Party Details</ThemedText>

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

        <View style={styles.detailRow}>
          <Feather name="users" size={18} color={theme.textSecondary} />
          <View style={styles.detailContent}>
            <ThemedText secondary style={styles.detailLabel}>Guests</ThemedText>
            <ThemedText>{guestCount} guests</ThemedText>
          </View>
        </View>

        <View style={styles.detailRow}>
          <Feather name="star" size={18} color={theme.textSecondary} />
          <View style={styles.detailContent}>
            <ThemedText secondary style={styles.detailLabel}>Birthday Child</ThemedText>
            <ThemedText>
              {childName}
              {childAge ? ` (turning ${childAge})` : ""}
            </ThemedText>
          </View>
        </View>
      </Card>

      <Card style={[styles.detailsCard, !isDark && Shadows.card, isDark && styles.darkBorder]}>
        <ThemedText style={styles.detailsTitle}>Contact Information</ThemedText>

        <View style={styles.detailRow}>
          <Feather name="user" size={18} color={theme.textSecondary} />
          <View style={styles.detailContent}>
            <ThemedText secondary style={styles.detailLabel}>Name</ThemedText>
            <ThemedText>{customerName}</ThemedText>
          </View>
        </View>

        <View style={styles.detailRow}>
          <Feather name="mail" size={18} color={theme.textSecondary} />
          <View style={styles.detailContent}>
            <ThemedText secondary style={styles.detailLabel}>Email</ThemedText>
            <ThemedText>{contactEmail}</ThemedText>
          </View>
        </View>

        <View style={styles.detailRow}>
          <Feather name="phone" size={18} color={theme.textSecondary} />
          <View style={styles.detailContent}>
            <ThemedText secondary style={styles.detailLabel}>Phone</ThemedText>
            <ThemedText>{contactPhone}</ThemedText>
          </View>
        </View>

        {notes ? (
          <View style={styles.detailRow}>
            <Feather name="message-square" size={18} color={theme.textSecondary} />
            <View style={styles.detailContent}>
              <ThemedText secondary style={styles.detailLabel}>Special Requests</ThemedText>
              <ThemedText>{notes}</ThemedText>
            </View>
          </View>
        ) : null}
      </Card>

      <Card style={[styles.pricingCard, !isDark && Shadows.card, isDark && styles.darkBorder]}>
        <ThemedText style={styles.detailsTitle}>Pricing Summary</ThemedText>

        <View style={styles.priceRow}>
          <ThemedText>{selectedPackage?.name} Package</ThemedText>
          <ThemedText>{formatPrice(selectedPackage?.price || 0)}</ThemedText>
        </View>

        {selectedAddOns.map((addOn) => (
          <View key={addOn.id} style={styles.priceRow}>
            <ThemedText secondary>
              {addOn.name} {addOn.quantity > 1 ? `x${addOn.quantity}` : ""}
            </ThemedText>
            <ThemedText secondary>{formatPrice(addOn.totalPrice)}</ThemedText>
          </View>
        ))}

        <View style={[styles.priceRow, styles.totalRow]}>
          <ThemedText style={styles.totalLabel}>Total</ThemedText>
          <ThemedText style={[styles.totalAmount, { color: theme.primary }]}>
            {formatPrice(total)}
          </ThemedText>
        </View>

        <View style={[styles.depositRow, { backgroundColor: theme.primary + "10" }]}>
          <View>
            <ThemedText style={styles.depositLabel}>Deposit Due Today</ThemedText>
            <ThemedText secondary style={styles.depositNote}>50% of total</ThemedText>
          </View>
          <ThemedText style={[styles.depositAmount, { color: theme.primary }]}>
            {formatPrice(deposit)}
          </ThemedText>
        </View>
      </Card>

      <Card style={[styles.noticeCard, !isDark && Shadows.card, isDark && styles.darkBorder]}>
        <View style={styles.noticeRow}>
          <Feather name="info" size={18} color={theme.info} />
          <ThemedText secondary style={styles.noticeText}>
            By continuing, you agree to our booking terms. A deposit is required to secure your party date. The remaining balance is due on the day of the party.
          </ThemedText>
        </View>
      </Card>

      <View style={styles.bottomSpacer} />

      <View style={styles.ctaContainer}>
        <Button
          onPress={handleSubmit}
          disabled={isSubmitting}
          style={styles.ctaButton}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <ThemedText style={styles.ctaText}>
                Book & Pay {formatPrice(deposit)} Deposit
              </ThemedText>
              <Feather name="check-circle" size={18} color="#FFFFFF" />
            </>
          )}
        </Button>
      </View>
    </ScreenScrollView>
  );
}

const styles = StyleSheet.create({
  summaryCard: {
    marginBottom: Spacing.lg,
  },
  darkBorder: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  summaryHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  summaryHeaderText: {
    flex: 1,
  },
  packageName: {
    marginBottom: 2,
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
  pricingCard: {
    marginBottom: Spacing.lg,
  },
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: Spacing.sm,
  },
  totalRow: {
    paddingTop: Spacing.md,
    marginTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.05)",
    marginBottom: Spacing.md,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: "600",
  },
  totalAmount: {
    fontSize: 20,
    fontWeight: "700",
  },
  depositRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: 8,
    marginTop: Spacing.sm,
  },
  depositLabel: {
    fontWeight: "600",
  },
  depositNote: {
    fontSize: 12,
  },
  depositAmount: {
    fontSize: 24,
    fontWeight: "700",
  },
  noticeCard: {
    marginBottom: Spacing.lg,
  },
  noticeRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.md,
  },
  noticeText: {
    flex: 1,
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
    gap: Spacing.sm,
  },
  ctaText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 16,
  },
});
