import React from "react";
import { View, StyleSheet, Pressable } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";

import { ScreenScrollView } from "@/components/ScreenScrollView";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { CardSkeleton } from "@/components/SkeletonLoader";
import { useTheme } from "@/hooks/useTheme";
import { usePartyAddOns } from "@/hooks/useApi";
import { usePartyBookingStore } from "@/stores/partyBookingStore";
import { Spacing, Shadows } from "@/constants/theme";
import { formatDate } from "@/utils/date";
import type { PartiesStackParamList } from "@/navigation/PartiesStackNavigator";
import type { PartyAddOn } from "@/types/api";

type Props = {
  navigation: NativeStackNavigationProp<PartiesStackParamList, "PartyCustomize">;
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

function AddOnCard({
  addOn,
  quantity,
  onAdd,
  onRemove,
  theme,
  isDark,
}: {
  addOn: PartyAddOn;
  quantity: number;
  onAdd: () => void;
  onRemove: () => void;
  theme: any;
  isDark: boolean;
}) {
  const isAdded = quantity > 0;

  return (
    <Card style={[styles.addOnCard, !isDark && Shadows.card, isDark && styles.darkBorder]}>
      <View style={styles.addOnInfo}>
        <ThemedText style={styles.addOnName}>{addOn.name}</ThemedText>
        <ThemedText secondary style={styles.addOnDescription}>
          {addOn.description}
        </ThemedText>
        <ThemedText style={[styles.addOnPrice, { color: theme.primary }]}>
          {formatPrice(addOn.price)}
          {addOn.requiresQuantity ? " each" : ""}
        </ThemedText>
      </View>

      <View style={styles.addOnControls}>
        {addOn.requiresQuantity ? (
          <View style={styles.quantityControls}>
            <Pressable
              onPress={onRemove}
              style={[styles.quantityButton, { backgroundColor: theme.backgroundDefault }]}
            >
              <Feather name="minus" size={18} color={theme.text} />
            </Pressable>
            <ThemedText style={styles.quantityText}>{quantity}</ThemedText>
            <Pressable
              onPress={onAdd}
              disabled={quantity >= (addOn.maxQuantity || 10)}
              style={[
                styles.quantityButton,
                { backgroundColor: theme.primary },
                quantity >= (addOn.maxQuantity || 10) && { opacity: 0.5 },
              ]}
            >
              <Feather name="plus" size={18} color="#FFFFFF" />
            </Pressable>
          </View>
        ) : (
          <Pressable
            onPress={isAdded ? onRemove : onAdd}
            style={[
              styles.toggleButton,
              isAdded
                ? { backgroundColor: theme.primary }
                : { backgroundColor: theme.backgroundDefault, borderWidth: 1, borderColor: theme.border },
            ]}
          >
            {isAdded ? (
              <>
                <Feather name="check" size={16} color="#FFFFFF" />
                <ThemedText style={styles.toggleTextAdded}>Added</ThemedText>
              </>
            ) : (
              <ThemedText style={[styles.toggleText, { color: theme.text }]}>Add</ThemedText>
            )}
          </Pressable>
        )}
      </View>
    </Card>
  );
}

export default function PartyCustomizeScreen({ navigation }: Props) {
  const { theme, isDark } = useTheme();
  const {
    selectedPackage,
    selectedDate,
    selectedTimeSlot,
    guestCount,
    setGuestCount,
    selectedAddOns,
    addAddOn,
    removeAddOn,
    getTotal,
  } = usePartyBookingStore();

  const { data: addOns, isLoading } = usePartyAddOns(selectedPackage?.id || null);

  const getAddOnQuantity = (addOnId: number): number => {
    const found = selectedAddOns.find((a) => a.id === addOnId);
    return found?.quantity || 0;
  };

  const handleAddAddOn = (addOn: PartyAddOn) => {
    addAddOn(addOn, 1);
  };

  const handleRemoveAddOn = (addOn: PartyAddOn) => {
    const current = getAddOnQuantity(addOn.id);
    if (current <= 1) {
      removeAddOn(addOn.id);
    } else {
      removeAddOn(addOn.id);
      if (current > 1) {
        addAddOn(addOn, current - 1);
      }
    }
  };

  const handleContinue = () => {
    navigation.navigate("PartyForm");
  };

  return (
    <ScreenScrollView>
      <Card style={[styles.summaryCard, !isDark && Shadows.card, isDark && styles.darkBorder]}>
        <View style={styles.summaryRow}>
          <Feather name="gift" size={20} color={theme.primary} />
          <View style={styles.summaryText}>
            <ThemedText style={styles.summaryLabel}>Package</ThemedText>
            <ThemedText type="body">{selectedPackage?.name}</ThemedText>
          </View>
        </View>
        <View style={styles.summaryRow}>
          <Feather name="calendar" size={20} color={theme.primary} />
          <View style={styles.summaryText}>
            <ThemedText style={styles.summaryLabel}>Date & Time</ThemedText>
            <ThemedText type="body">
              {selectedDate ? formatDate(selectedDate, "medium") : ""}{" "}
              {selectedTimeSlot
                ? formatTimeSlot(selectedTimeSlot.startTime, selectedTimeSlot.endTime)
                : ""}
            </ThemedText>
          </View>
        </View>
      </Card>

      <View style={styles.section}>
        <ThemedText type="h4" style={styles.sectionTitle}>
          Number of Guests
        </ThemedText>
        <Card style={[styles.guestCard, !isDark && Shadows.card, isDark && styles.darkBorder]}>
          <View style={styles.guestControls}>
            <Pressable
              onPress={() => setGuestCount(Math.max(selectedPackage?.minGuests || 5, guestCount - 1))}
              style={[styles.guestButton, { backgroundColor: theme.backgroundDefault }]}
            >
              <Feather name="minus" size={20} color={theme.text} />
            </Pressable>
            <View style={styles.guestCountContainer}>
              <ThemedText style={styles.guestCount}>{guestCount}</ThemedText>
              <ThemedText secondary style={styles.guestLabel}>guests</ThemedText>
            </View>
            <Pressable
              onPress={() => setGuestCount(Math.min(selectedPackage?.maxGuests || 30, guestCount + 1))}
              style={[styles.guestButton, { backgroundColor: theme.primary }]}
            >
              <Feather name="plus" size={20} color="#FFFFFF" />
            </Pressable>
          </View>
          <ThemedText secondary style={styles.guestNote}>
            Min {selectedPackage?.minGuests || 5}, Max {selectedPackage?.maxGuests || 30} guests
          </ThemedText>
        </Card>
      </View>

      <View style={styles.section}>
        <ThemedText type="h4" style={styles.sectionTitle}>
          Add-Ons (Optional)
        </ThemedText>

        {isLoading ? (
          <>
            <CardSkeleton />
            <CardSkeleton />
          </>
        ) : addOns && addOns.length > 0 ? (
          addOns.map((addOn) => (
            <AddOnCard
              key={addOn.id}
              addOn={addOn}
              quantity={getAddOnQuantity(addOn.id)}
              onAdd={() => handleAddAddOn(addOn)}
              onRemove={() => handleRemoveAddOn(addOn)}
              theme={theme}
              isDark={isDark}
            />
          ))
        ) : (
          <Card style={styles.noAddOnsCard}>
            <ThemedText secondary>No add-ons available for this package.</ThemedText>
          </Card>
        )}
      </View>

      <Card style={[styles.totalCard, !isDark && Shadows.card, isDark && styles.darkBorder]}>
        <View style={styles.totalRow}>
          <ThemedText style={styles.totalLabel}>Estimated Total</ThemedText>
          <ThemedText style={[styles.totalAmount, { color: theme.primary }]}>
            {formatPrice(getTotal())}
          </ThemedText>
        </View>
        <ThemedText secondary style={styles.totalNote}>
          A 50% deposit is required to secure your booking.
        </ThemedText>
      </Card>

      <View style={styles.bottomSpacer} />

      <View style={styles.ctaContainer}>
        <Button onPress={handleContinue} style={styles.ctaButton}>
          <ThemedText style={styles.ctaText}>Continue</ThemedText>
          <Feather name="arrow-right" size={18} color="#FFFFFF" />
        </Button>
      </View>
    </ScreenScrollView>
  );
}

const styles = StyleSheet.create({
  summaryCard: {
    marginBottom: Spacing.xl,
    gap: Spacing.md,
  },
  darkBorder: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  summaryText: {
    flex: 1,
  },
  summaryLabel: {
    fontSize: 12,
    opacity: 0.6,
    marginBottom: 2,
  },
  section: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    marginBottom: Spacing.md,
  },
  guestCard: {
    alignItems: "center",
    paddingVertical: Spacing.lg,
  },
  guestControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xl,
    marginBottom: Spacing.md,
  },
  guestButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  guestCountContainer: {
    alignItems: "center",
  },
  guestCount: {
    fontSize: 32,
    fontWeight: "700",
  },
  guestLabel: {
    fontSize: 14,
  },
  guestNote: {
    fontSize: 12,
  },
  addOnCard: {
    flexDirection: "row",
    marginBottom: Spacing.md,
  },
  addOnInfo: {
    flex: 1,
  },
  addOnName: {
    fontWeight: "600",
    marginBottom: 4,
  },
  addOnDescription: {
    fontSize: 13,
    marginBottom: Spacing.sm,
  },
  addOnPrice: {
    fontWeight: "600",
  },
  addOnControls: {
    justifyContent: "center",
    marginLeft: Spacing.md,
  },
  quantityControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  quantityButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  quantityText: {
    fontSize: 16,
    fontWeight: "600",
    minWidth: 24,
    textAlign: "center",
  },
  toggleButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: 8,
  },
  toggleText: {
    fontWeight: "500",
  },
  toggleTextAdded: {
    color: "#FFFFFF",
    fontWeight: "500",
  },
  noAddOnsCard: {
    padding: Spacing.lg,
    alignItems: "center",
  },
  totalCard: {
    marginBottom: Spacing.lg,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: "600",
  },
  totalAmount: {
    fontSize: 24,
    fontWeight: "700",
  },
  totalNote: {
    fontSize: 13,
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
