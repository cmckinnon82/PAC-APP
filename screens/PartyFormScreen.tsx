import React, { useState } from "react";
import { View, StyleSheet, TextInput } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";

import { ScreenKeyboardAwareScrollView } from "@/components/ScreenKeyboardAwareScrollView";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { CardSkeleton } from "@/components/SkeletonLoader";
import { useTheme } from "@/hooks/useTheme";
import { usePartyFormSections, usePartyFormFields } from "@/hooks/useApi";
import { usePartyBookingStore } from "@/stores/partyBookingStore";
import { Spacing, Shadows, BorderRadius } from "@/constants/theme";
import type { PartiesStackParamList } from "@/navigation/PartiesStackNavigator";

type Props = {
  navigation: NativeStackNavigationProp<PartiesStackParamList, "PartyForm">;
};

export default function PartyFormScreen({ navigation }: Props) {
  const { theme, isDark } = useTheme();
  const {
    childName,
    childAge,
    customerName,
    contactEmail,
    contactPhone,
    notes,
    formData,
    setChildName,
    setChildAge,
    setCustomerName,
    setContactEmail,
    setContactPhone,
    setNotes,
    setFormField,
  } = usePartyBookingStore();

  const { data: formSections, isLoading: sectionsLoading } = usePartyFormSections();
  const { data: formFields, isLoading: fieldsLoading } = usePartyFormFields();

  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!childName.trim()) {
      newErrors.childName = "Child's name is required";
    }
    if (!customerName.trim()) {
      newErrors.customerName = "Your name is required";
    }
    if (!contactEmail.trim()) {
      newErrors.contactEmail = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
      newErrors.contactEmail = "Please enter a valid email";
    }
    if (!contactPhone.trim()) {
      newErrors.contactPhone = "Phone number is required";
    } else if (!/^\d{10}$/.test(contactPhone.replace(/\D/g, ""))) {
      newErrors.contactPhone = "Please enter a valid 10-digit phone number";
    }

    if (formFields) {
      formFields
        .filter((f) => f.required)
        .forEach((field) => {
          if (!formData[field.name]?.trim()) {
            newErrors[field.name] = `${field.label} is required`;
          }
        });
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleContinue = () => {
    if (validateForm()) {
      navigation.navigate("PartyReview");
    }
  };

  const inputStyle = (hasError: boolean) => [
    styles.input,
    {
      backgroundColor: theme.backgroundDefault,
      color: theme.text,
      borderColor: hasError ? theme.error : theme.border,
    },
  ];

  const isLoading = sectionsLoading || fieldsLoading;

  return (
    <ScreenKeyboardAwareScrollView>
      <Card style={[styles.sectionCard, !isDark && Shadows.card, isDark && styles.darkBorder]}>
        <View style={styles.sectionHeader}>
          <Feather name="user" size={20} color={theme.primary} />
          <ThemedText type="h4" style={styles.sectionTitle}>
            Birthday Child
          </ThemedText>
        </View>

        <View style={styles.formGroup}>
          <ThemedText style={styles.label}>Child's Name *</ThemedText>
          <TextInput
            style={inputStyle(!!errors.childName)}
            value={childName}
            onChangeText={setChildName}
            placeholder="Enter child's name"
            placeholderTextColor={theme.textSecondary}
          />
          {errors.childName ? (
            <ThemedText style={[styles.errorText, { color: theme.error }]}>
              {errors.childName}
            </ThemedText>
          ) : null}
        </View>

        <View style={styles.formGroup}>
          <ThemedText style={styles.label}>Child's Age</ThemedText>
          <TextInput
            style={inputStyle(false)}
            value={childAge?.toString() || ""}
            onChangeText={(text) => setChildAge(text ? parseInt(text, 10) : null)}
            placeholder="Age"
            placeholderTextColor={theme.textSecondary}
            keyboardType="number-pad"
          />
        </View>
      </Card>

      <Card style={[styles.sectionCard, !isDark && Shadows.card, isDark && styles.darkBorder]}>
        <View style={styles.sectionHeader}>
          <Feather name="phone" size={20} color={theme.primary} />
          <ThemedText type="h4" style={styles.sectionTitle}>
            Contact Information
          </ThemedText>
        </View>

        <View style={styles.formGroup}>
          <ThemedText style={styles.label}>Your Name *</ThemedText>
          <TextInput
            style={inputStyle(!!errors.customerName)}
            value={customerName}
            onChangeText={setCustomerName}
            placeholder="Enter your name"
            placeholderTextColor={theme.textSecondary}
          />
          {errors.customerName ? (
            <ThemedText style={[styles.errorText, { color: theme.error }]}>
              {errors.customerName}
            </ThemedText>
          ) : null}
        </View>

        <View style={styles.formGroup}>
          <ThemedText style={styles.label}>Email Address *</ThemedText>
          <TextInput
            style={inputStyle(!!errors.contactEmail)}
            value={contactEmail}
            onChangeText={setContactEmail}
            placeholder="your@email.com"
            placeholderTextColor={theme.textSecondary}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          {errors.contactEmail ? (
            <ThemedText style={[styles.errorText, { color: theme.error }]}>
              {errors.contactEmail}
            </ThemedText>
          ) : null}
        </View>

        <View style={styles.formGroup}>
          <ThemedText style={styles.label}>Phone Number *</ThemedText>
          <TextInput
            style={inputStyle(!!errors.contactPhone)}
            value={contactPhone}
            onChangeText={setContactPhone}
            placeholder="(555) 123-4567"
            placeholderTextColor={theme.textSecondary}
            keyboardType="phone-pad"
          />
          {errors.contactPhone ? (
            <ThemedText style={[styles.errorText, { color: theme.error }]}>
              {errors.contactPhone}
            </ThemedText>
          ) : null}
        </View>
      </Card>

      {isLoading ? (
        <CardSkeleton />
      ) : formFields && formFields.length > 0 ? (
        <Card style={[styles.sectionCard, !isDark && Shadows.card, isDark && styles.darkBorder]}>
          <View style={styles.sectionHeader}>
            <Feather name="clipboard" size={20} color={theme.primary} />
            <ThemedText type="h4" style={styles.sectionTitle}>
              Party Details
            </ThemedText>
          </View>

          {formFields.map((field) => (
            <View key={field.id} style={styles.formGroup}>
              <ThemedText style={styles.label}>
                {field.label} {field.required ? "*" : ""}
              </ThemedText>
              {field.type === "select" && field.options ? (
                <View style={styles.optionsContainer}>
                  {field.options.map((option) => (
                    <Button
                      key={option.value}
                      variant={formData[field.name] === option.value ? "primary" : "secondary"}
                      onPress={() => setFormField(field.name, option.value)}
                      style={styles.optionButton}
                    >
                      <ThemedText
                        style={{
                          color: formData[field.name] === option.value ? "#FFFFFF" : theme.text,
                        }}
                      >
                        {option.label}
                      </ThemedText>
                    </Button>
                  ))}
                </View>
              ) : (
                <TextInput
                  style={inputStyle(!!errors[field.name])}
                  value={formData[field.name] || ""}
                  onChangeText={(text) => setFormField(field.name, text)}
                  placeholder={`Enter ${field.label.toLowerCase()}`}
                  placeholderTextColor={theme.textSecondary}
                  multiline={field.type === "textarea"}
                  numberOfLines={field.type === "textarea" ? 3 : 1}
                />
              )}
              {errors[field.name] ? (
                <ThemedText style={[styles.errorText, { color: theme.error }]}>
                  {errors[field.name]}
                </ThemedText>
              ) : null}
            </View>
          ))}
        </Card>
      ) : null}

      <Card style={[styles.sectionCard, !isDark && Shadows.card, isDark && styles.darkBorder]}>
        <View style={styles.sectionHeader}>
          <Feather name="message-square" size={20} color={theme.primary} />
          <ThemedText type="h4" style={styles.sectionTitle}>
            Special Requests
          </ThemedText>
        </View>

        <View style={styles.formGroup}>
          <ThemedText style={styles.label}>Notes (Optional)</ThemedText>
          <TextInput
            style={[inputStyle(false), styles.textArea]}
            value={notes}
            onChangeText={setNotes}
            placeholder="Any allergies, special requests, or notes for us..."
            placeholderTextColor={theme.textSecondary}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>
      </Card>

      <View style={styles.bottomSpacer} />

      <View style={styles.ctaContainer}>
        <Button onPress={handleContinue} style={styles.ctaButton}>
          <ThemedText style={styles.ctaText}>Review Booking</ThemedText>
          <Feather name="arrow-right" size={18} color="#FFFFFF" />
        </Button>
      </View>
    </ScreenKeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  sectionCard: {
    marginBottom: Spacing.lg,
  },
  darkBorder: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    marginBottom: 0,
  },
  formGroup: {
    marginBottom: Spacing.lg,
  },
  label: {
    fontSize: 14,
    fontWeight: "500",
    marginBottom: Spacing.sm,
  },
  input: {
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    fontSize: 16,
  },
  textArea: {
    minHeight: 100,
    paddingTop: Spacing.md,
  },
  errorText: {
    fontSize: 12,
    marginTop: Spacing.xs,
  },
  optionsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  optionButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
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
