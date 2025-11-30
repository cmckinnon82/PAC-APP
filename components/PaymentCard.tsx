import React from "react";
import { View, StyleSheet, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";

interface PaymentCardProps {
  title: string;
  amount: string;
  dueDate?: string;
  status: "pending" | "paid" | "overdue";
  onPress?: () => void;
}

export function PaymentCard({
  title,
  amount,
  dueDate,
  status,
  onPress,
}: PaymentCardProps) {
  const { theme } = useTheme();

  const statusConfig = {
    pending: {
      color: theme.warning,
      icon: "clock" as const,
      label: "Due",
    },
    paid: {
      color: theme.success,
      icon: "check-circle" as const,
      label: "Paid",
    },
    overdue: {
      color: theme.error,
      icon: "alert-circle" as const,
      label: "Overdue",
    },
  };

  const config = statusConfig[status];

  return (
    <Pressable onPress={onPress} disabled={!onPress}>
      <Card style={styles.container}>
        <View style={styles.header}>
          <View style={styles.titleContainer}>
            <ThemedText type="body" style={styles.title}>
              {title}
            </ThemedText>
            {dueDate ? (
              <ThemedText secondary style={styles.dueDate}>
                {status === "paid" ? `Paid ${dueDate}` : `Due ${dueDate}`}
              </ThemedText>
            ) : null}
          </View>
          <View style={styles.amountContainer}>
            <ThemedText type="h4" style={styles.amount}>
              {amount}
            </ThemedText>
            <View
              style={[styles.statusBadge, { backgroundColor: config.color + "20" }]}
            >
              <Feather name={config.icon} size={12} color={config.color} />
              <ThemedText style={[styles.statusText, { color: config.color }]}>
                {config.label}
              </ThemedText>
            </View>
          </View>
        </View>
        {status === "pending" || status === "overdue" ? (
          <View style={[styles.payButton, { backgroundColor: theme.primary }]}>
            <Feather name="credit-card" size={16} color="#FFFFFF" />
            <ThemedText style={styles.payButtonText}>Pay Now</ThemedText>
          </View>
        ) : null}
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.lg,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  titleContainer: {
    flex: 1,
    marginRight: Spacing.md,
  },
  title: {
    fontWeight: "600",
  },
  dueDate: {
    fontSize: 13,
    marginTop: 2,
  },
  amountContainer: {
    alignItems: "flex-end",
  },
  amount: {
    fontWeight: "700",
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
    marginTop: Spacing.xs,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "600",
  },
  payButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    marginTop: Spacing.lg,
  },
  payButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 15,
  },
});
