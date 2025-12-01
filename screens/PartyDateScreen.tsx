import React, { useMemo, useState } from "react";
import { View, StyleSheet, Pressable, ScrollView, ActivityIndicator } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";

import { ScreenScrollView } from "@/components/ScreenScrollView";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { usePartyBulkAvailability, usePartyBookingSettings } from "@/hooks/useApi";
import { usePartyBookingStore } from "@/stores/partyBookingStore";
import { Spacing, Shadows } from "@/constants/theme";
import { parseLocalDate, formatDate } from "@/utils/date";
import type { PartiesStackParamList } from "@/navigation/PartiesStackNavigator";
import type { PartyTimeSlot } from "@/types/api";

type Props = {
  navigation: NativeStackNavigationProp<PartiesStackParamList, "PartyDate">;
};

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

function formatTimeSlot(slot: PartyTimeSlot): string {
  const formatTime = (time: string) => {
    const [h, m] = time.split(":");
    const hours = parseInt(h, 10);
    const period = hours >= 12 ? "PM" : "AM";
    const hour12 = hours > 12 ? hours - 12 : hours === 0 ? 12 : hours;
    return `${hour12}:${m} ${period}`;
  };
  return `${formatTime(slot.startTime)} - ${formatTime(slot.endTime)}`;
}

export default function PartyDateScreen({ navigation }: Props) {
  const { theme, isDark } = useTheme();
  const {
    selectedPackage,
    selectedDate,
    selectedTimeSlot,
    guestCount,
    setDate,
    setTimeSlot,
  } = usePartyBookingStore();
  
  const { data: settings } = usePartyBookingSettings();
  
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  const minDays = parseInt(settings?.min_advance_booking_days || "7", 10);
  const maxDays = parseInt(settings?.max_advance_booking_days || "120", 10);

  const dateRange = useMemo(() => {
    const start = new Date();
    start.setDate(start.getDate() + minDays);
    const end = new Date();
    end.setDate(end.getDate() + maxDays);
    return {
      startDate: start.toISOString().split("T")[0],
      endDate: end.toISOString().split("T")[0],
    };
  }, [minDays, maxDays]);

  const { data: availability, isLoading } = usePartyBulkAvailability(
    selectedPackage?.id || null,
    dateRange.startDate,
    dateRange.endDate,
    guestCount
  );

  const calendarDays = useMemo(() => {
    const { year, month } = currentMonth;
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startOffset = firstDay.getDay();
    
    const days: (Date | null)[] = [];
    for (let i = 0; i < startOffset; i++) {
      days.push(null);
    }
    for (let d = 1; d <= lastDay.getDate(); d++) {
      days.push(new Date(year, month, d));
    }
    return days;
  }, [currentMonth]);

  const getDateStatus = (date: Date | null): "unavailable" | "available" | "selected" | "past" => {
    if (!date) return "unavailable";
    
    const dateStr = date.toISOString().split("T")[0];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const minDate = new Date();
    minDate.setDate(minDate.getDate() + minDays);
    minDate.setHours(0, 0, 0, 0);
    
    if (date < minDate) return "past";
    if (selectedDate === dateStr) return "selected";
    if (availability && availability[dateStr] && availability[dateStr].length > 0) {
      return "available";
    }
    return "unavailable";
  };

  const timeSlots = useMemo(() => {
    if (!selectedDate || !availability) return [];
    return availability[selectedDate] || [];
  }, [selectedDate, availability]);

  const handlePrevMonth = () => {
    setCurrentMonth((prev) => {
      if (prev.month === 0) {
        return { year: prev.year - 1, month: 11 };
      }
      return { ...prev, month: prev.month - 1 };
    });
  };

  const handleNextMonth = () => {
    setCurrentMonth((prev) => {
      if (prev.month === 11) {
        return { year: prev.year + 1, month: 0 };
      }
      return { ...prev, month: prev.month + 1 };
    });
  };

  const handleSelectDate = (date: Date) => {
    const dateStr = date.toISOString().split("T")[0];
    setDate(dateStr);
  };

  const handleSelectTimeSlot = (slot: PartyTimeSlot) => {
    setTimeSlot(slot);
  };

  const handleContinue = () => {
    if (selectedDate && selectedTimeSlot) {
      navigation.navigate("PartyCustomize");
    }
  };

  return (
    <ScreenScrollView>
      <Card style={[styles.calendarCard, !isDark && Shadows.card, isDark && styles.darkBorder]}>
        <View style={styles.calendarHeader}>
          <Pressable onPress={handlePrevMonth} style={styles.navButton}>
            <Feather name="chevron-left" size={24} color={theme.text} />
          </Pressable>
          <ThemedText type="h4" style={styles.monthTitle}>
            {MONTHS[currentMonth.month]} {currentMonth.year}
          </ThemedText>
          <Pressable onPress={handleNextMonth} style={styles.navButton}>
            <Feather name="chevron-right" size={24} color={theme.text} />
          </Pressable>
        </View>

        <View style={styles.daysHeader}>
          {DAYS.map((day) => (
            <ThemedText key={day} secondary style={styles.dayLabel}>
              {day}
            </ThemedText>
          ))}
        </View>

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.primary} />
          </View>
        ) : (
          <View style={styles.daysGrid}>
            {calendarDays.map((date, index) => {
              const status = getDateStatus(date);
              return (
                <Pressable
                  key={index}
                  onPress={() => date && status === "available" && handleSelectDate(date)}
                  disabled={!date || status === "unavailable" || status === "past"}
                  style={[
                    styles.dayCell,
                    status === "selected" && { backgroundColor: theme.primary },
                    status === "available" && { backgroundColor: theme.primary + "20" },
                  ]}
                >
                  {date ? (
                    <ThemedText
                      style={[
                        styles.dayNumber,
                        status === "past" && { color: theme.textSecondary, opacity: 0.4 },
                        status === "unavailable" && { color: theme.textSecondary, opacity: 0.4 },
                        status === "selected" && { color: "#FFFFFF", fontWeight: "700" },
                        status === "available" && { color: theme.primary, fontWeight: "600" },
                      ]}
                    >
                      {date.getDate()}
                    </ThemedText>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        )}

        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: theme.primary + "20" }]} />
            <ThemedText secondary style={styles.legendText}>Available</ThemedText>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: theme.primary }]} />
            <ThemedText secondary style={styles.legendText}>Selected</ThemedText>
          </View>
        </View>
      </Card>

      {selectedDate ? (
        <View style={styles.timeSlotsSection}>
          <ThemedText type="h4" style={styles.sectionTitle}>
            Available Times for {formatDate(selectedDate, "medium")}
          </ThemedText>

          {timeSlots.length === 0 ? (
            <Card style={styles.noSlotsCard}>
              <Feather name="clock" size={24} color={theme.textSecondary} />
              <ThemedText secondary style={styles.noSlotsText}>
                No time slots available for this date.
              </ThemedText>
            </Card>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.timeSlotsRow}>
                {timeSlots.map((slot, index) => (
                  <Pressable
                    key={index}
                    onPress={() => handleSelectTimeSlot(slot)}
                  >
                    <Card
                      style={[
                        styles.timeSlotCard,
                        selectedTimeSlot?.startTime === slot.startTime && {
                          borderColor: theme.primary,
                          borderWidth: 2,
                        },
                        !isDark && Shadows.card,
                        isDark && styles.darkBorder,
                      ]}
                    >
                      <ThemedText style={styles.timeSlotText}>
                        {formatTimeSlot(slot)}
                      </ThemedText>
                      {selectedTimeSlot?.startTime === slot.startTime ? (
                        <Feather name="check-circle" size={18} color={theme.primary} />
                      ) : null}
                    </Card>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
          )}
        </View>
      ) : null}

      <View style={styles.bottomSpacer} />

      {selectedDate && selectedTimeSlot ? (
        <View style={styles.ctaContainer}>
          <Button onPress={handleContinue} style={styles.ctaButton}>
            <ThemedText style={styles.ctaText}>Continue</ThemedText>
            <Feather name="arrow-right" size={18} color="#FFFFFF" />
          </Button>
        </View>
      ) : null}
    </ScreenScrollView>
  );
}

const styles = StyleSheet.create({
  calendarCard: {
    marginBottom: Spacing.xl,
  },
  darkBorder: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  calendarHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.lg,
  },
  navButton: {
    padding: Spacing.sm,
  },
  monthTitle: {
    marginBottom: 0,
  },
  daysHeader: {
    flexDirection: "row",
    marginBottom: Spacing.sm,
  },
  dayLabel: {
    flex: 1,
    textAlign: "center",
    fontSize: 12,
    fontWeight: "600",
  },
  loadingContainer: {
    height: 240,
    alignItems: "center",
    justifyContent: "center",
  },
  daysGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  dayCell: {
    width: "14.28%",
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
  },
  dayNumber: {
    fontSize: 14,
  },
  legend: {
    flexDirection: "row",
    justifyContent: "center",
    gap: Spacing.lg,
    marginTop: Spacing.lg,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.05)",
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendText: {
    fontSize: 12,
  },
  timeSlotsSection: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    marginBottom: Spacing.md,
  },
  noSlotsCard: {
    alignItems: "center",
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  noSlotsText: {
    textAlign: "center",
  },
  timeSlotsRow: {
    flexDirection: "row",
    gap: Spacing.md,
    paddingRight: Spacing.lg,
  },
  timeSlotCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  timeSlotText: {
    fontSize: 15,
    fontWeight: "500",
  },
  bottomSpacer: {
    height: 100,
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
