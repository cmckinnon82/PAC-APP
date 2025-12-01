import React from "react";
import { View, StyleSheet, Pressable, Platform } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { MoreStackParamList } from "@/navigation/MoreStackNavigator";
import { Feather } from "@expo/vector-icons";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";

import { ScreenScrollView } from "@/components/ScreenScrollView";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { CardSkeleton } from "@/components/SkeletonLoader";
import { useTheme } from "@/hooks/useTheme";
import { usePartyPackages } from "@/hooks/useApi";
import { usePartyBookingStore } from "@/stores/partyBookingStore";
import { Spacing, Shadows } from "@/constants/theme";
import type { PartyPackage } from "@/types/api";

type Props = {
  navigation: NativeStackNavigationProp<MoreStackParamList, "PartiesHome">;
};

function formatPrice(cents: number): string {
  return `$${(cents / 100).toFixed(0)}`;
}

function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (mins === 0) return `${hours} hour${hours > 1 ? "s" : ""}`;
  return `${hours}h ${mins}m`;
}

function PackageCard({
  pkg,
  isSelected,
  onSelect,
  theme,
  isDark,
}: {
  pkg: PartyPackage;
  isSelected: boolean;
  onSelect: () => void;
  theme: any;
  isDark: boolean;
}) {
  return (
    <Pressable onPress={onSelect}>
      <Card
        style={[
          styles.packageCard,
          isSelected && { borderColor: theme.primary, borderWidth: 2 },
          !isDark && Shadows.card,
          isDark && styles.darkBorder,
        ]}
      >
        <View style={styles.packageHeader}>
          <View style={styles.packageTitleRow}>
            <ThemedText type="h3" style={styles.packageName}>
              {pkg.name}
            </ThemedText>
            {pkg.exclusiveUse ? (
              <View style={[styles.exclusiveBadge, { backgroundColor: theme.warning }]}>
                <ThemedText style={styles.exclusiveText}>Exclusive</ThemedText>
              </View>
            ) : null}
          </View>
          <ThemedText style={[styles.packagePrice, { color: theme.primary }]}>
            {formatPrice(pkg.price)}
          </ThemedText>
        </View>

        <ThemedText secondary style={styles.packageDescription}>
          {pkg.description}
        </ThemedText>

        <View style={styles.packageDetails}>
          <View style={styles.detailItem}>
            <Feather name="clock" size={14} color={theme.textSecondary} />
            <ThemedText secondary style={styles.detailText}>
              {formatDuration(pkg.duration)}
            </ThemedText>
          </View>
          <View style={styles.detailItem}>
            <Feather name="users" size={14} color={theme.textSecondary} />
            <ThemedText secondary style={styles.detailText}>
              {pkg.minGuests}-{pkg.maxGuests} guests
            </ThemedText>
          </View>
        </View>

        {pkg.includedItems.length > 0 ? (
          <View style={styles.includedSection}>
            <ThemedText style={styles.includedTitle}>Included:</ThemedText>
            <View style={styles.includedItems}>
              {pkg.includedItems.slice(0, 4).map((item, index) => (
                <View key={index} style={styles.includedItem}>
                  <Feather name="check" size={12} color={theme.success} />
                  <ThemedText secondary style={styles.includedText}>
                    {item}
                  </ThemedText>
                </View>
              ))}
              {pkg.includedItems.length > 4 ? (
                <ThemedText secondary style={styles.moreItems}>
                  +{pkg.includedItems.length - 4} more
                </ThemedText>
              ) : null}
            </View>
          </View>
        ) : null}

        {isSelected ? (
          <View style={[styles.selectedIndicator, { backgroundColor: theme.primary }]}>
            <Feather name="check" size={16} color="#FFFFFF" />
          </View>
        ) : null}
      </Card>
    </Pressable>
  );
}

export default function PartiesHomeScreen({ navigation }: Props) {
  const tabBarHeight = useBottomTabBarHeight();
  const { theme, isDark } = useTheme();
  const { data: packages, isLoading, error } = usePartyPackages();
  const { selectedPackage, setPackage, reset } = usePartyBookingStore();

  React.useEffect(() => {
    reset();
  }, []);

  const handleSelectPackage = (pkg: PartyPackage) => {
    setPackage(pkg);
  };

  const handleContinue = () => {
    if (selectedPackage) {
      navigation.navigate("PartyDate");
    }
  };

  if (isLoading) {
    return (
      <ScreenScrollView>
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
      </ScreenScrollView>
    );
  }

  if (error) {
    return (
      <ScreenScrollView>
        <Card style={styles.errorCard}>
          <Feather name="alert-circle" size={32} color={theme.error} />
          <ThemedText style={styles.errorText}>
            Unable to load party packages. Please try again.
          </ThemedText>
        </Card>
      </ScreenScrollView>
    );
  }

  return (
    <ScreenScrollView>
      <View style={styles.heroSection}>
        <View style={[styles.heroIcon, { backgroundColor: theme.primary + "15" }]}>
          <Feather name="gift" size={32} color={theme.primary} />
        </View>
        <ThemedText type="h2" style={styles.heroTitle}>
          Book a Birthday Party
        </ThemedText>
        <ThemedText secondary style={styles.heroSubtitle}>
          Choose a package to get started. All parties include exclusive use of our party room and dedicated staff.
        </ThemedText>
      </View>

      <ThemedText type="h4" style={styles.sectionTitle}>
        Select a Package
      </ThemedText>

      {packages?.map((pkg) => (
        <PackageCard
          key={pkg.id}
          pkg={pkg}
          isSelected={selectedPackage?.id === pkg.id}
          onSelect={() => handleSelectPackage(pkg)}
          theme={theme}
          isDark={isDark}
        />
      ))}

      <View style={styles.bottomSpacer} />

      {selectedPackage ? (
        <View style={[styles.ctaContainer, { paddingBottom: tabBarHeight + Spacing.lg }]}>
          <Button onPress={handleContinue} style={styles.ctaButton}>
            <ThemedText style={styles.ctaText}>
              Continue with {selectedPackage.name}
            </ThemedText>
            <Feather name="arrow-right" size={18} color="#FFFFFF" />
          </Button>
        </View>
      ) : null}
    </ScreenScrollView>
  );
}

const styles = StyleSheet.create({
  heroSection: {
    alignItems: "center",
    marginBottom: Spacing.xl,
  },
  heroIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.md,
  },
  heroTitle: {
    textAlign: "center",
    marginBottom: Spacing.sm,
  },
  heroSubtitle: {
    textAlign: "center",
    lineHeight: 22,
    paddingHorizontal: Spacing.md,
  },
  sectionTitle: {
    marginBottom: Spacing.md,
  },
  packageCard: {
    marginBottom: Spacing.lg,
    position: "relative",
    overflow: "hidden",
  },
  darkBorder: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  packageHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: Spacing.sm,
  },
  packageTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    flex: 1,
  },
  packageName: {
    marginBottom: 0,
  },
  exclusiveBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: 4,
  },
  exclusiveText: {
    fontSize: 10,
    fontWeight: "600",
    color: "#000",
  },
  packagePrice: {
    fontSize: 24,
    fontWeight: "700",
  },
  packageDescription: {
    marginBottom: Spacing.md,
    lineHeight: 20,
  },
  packageDetails: {
    flexDirection: "row",
    gap: Spacing.lg,
    marginBottom: Spacing.md,
  },
  detailItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  detailText: {
    fontSize: 13,
  },
  includedSection: {
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.05)",
  },
  includedTitle: {
    fontSize: 13,
    fontWeight: "600",
    marginBottom: Spacing.sm,
  },
  includedItems: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  includedItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  includedText: {
    fontSize: 12,
  },
  moreItems: {
    fontSize: 12,
    fontStyle: "italic",
  },
  selectedIndicator: {
    position: "absolute",
    top: Spacing.md,
    right: Spacing.md,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  bottomSpacer: {
    height: 140,
  },
  ctaContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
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
  errorCard: {
    alignItems: "center",
    padding: Spacing.xl,
  },
  errorText: {
    marginTop: Spacing.md,
    textAlign: "center",
  },
});
