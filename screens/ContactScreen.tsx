import React, { useState } from "react";
import { View, StyleSheet, TextInput, Alert, ActivityIndicator, Pressable } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";

import { ScreenKeyboardAwareScrollView } from "@/components/ScreenKeyboardAwareScrollView";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { usePrograms } from "@/hooks/useApi";
import { apiClient } from "@/services/api";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { MoreStackParamList } from "@/navigation/MoreStackNavigator";

type ContactScreenProps = {
  navigation: NativeStackNavigationProp<MoreStackParamList, "Contact">;
};

const INQUIRY_TYPES = [
  { label: "Program Information", value: "Program Information" },
  { label: "Membership Questions", value: "Membership Questions" },
  { label: "Schedule Information", value: "Schedule Information" },
  { label: "Make-up", value: "Make-up" },
  { label: "Private Training", value: "Private Training" },
  { label: "Facility Rental", value: "Facility Rental" },
  { label: "Events", value: "Events" },
  { label: "Birthday Parties", value: "Birthday Parties" },
  { label: "Camps", value: "Camps" },
  { label: "Proshop/Merchandise", value: "Proshop/Merchandise" },
  { label: "General Questions", value: "General Questions" },
];

const DAYS_OF_WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function ContactScreen({ navigation }: ContactScreenProps) {
  const { theme, isDark } = useTheme();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedType, setSelectedType] = useState("General Questions");
  const [selectedDays, setSelectedDays] = useState<string[]>([]);
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    message: "",
    childName: "",
    program: "",
  });

  const { data: programs } = usePrograms();

  const inputStyle = [
    styles.input,
    {
      backgroundColor: theme.backgroundDefault,
      color: theme.text,
    },
    isDark && styles.darkBorder,
  ];

  const toggleDay = (day: string) => {
    setSelectedDays(prev => 
      prev.includes(day) 
        ? prev.filter(d => d !== day)
        : [...prev, day]
    );
  };

  const handleSubmit = async () => {
    if (!formData.firstName.trim() || !formData.lastName.trim() || !formData.email.trim()) {
      Alert.alert("Missing Information", "Please fill in all required fields (First Name, Last Name, Email).");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      Alert.alert("Invalid Email", "Please enter a valid email address.");
      return;
    }

    if (selectedType === "Make-up" && selectedDays.length === 0) {
      Alert.alert("Missing Information", "Please select at least one available day for your make-up class.");
      return;
    }

    setIsSubmitting(true);

    try {
      const submitData: any = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim(),
        inquiryType: selectedType,
      };

      if (formData.phone.trim()) {
        submitData.phone = formData.phone.trim();
      }

      if (formData.message.trim()) {
        submitData.message = formData.message.trim();
      }

      if (formData.childName.trim()) {
        submitData.childName = formData.childName.trim();
      }

      if (formData.program.trim()) {
        submitData.program = formData.program.trim();
      }

      if (selectedType === "Make-up" && selectedDays.length > 0) {
        submitData.availableDays = selectedDays.join(", ");
      }

      await apiClient.submitContactForm(submitData);

      Alert.alert(
        "Message Sent",
        "Thank you for contacting us! We'll get back to you soon.",
        [{ text: "OK", onPress: () => navigation.goBack() }]
      );
    } catch (error) {
      Alert.alert(
        "Submission Failed",
        "We couldn't send your message. Please try again or call us directly."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const showChildFields = ["Program Information", "Make-up", "Private Training", "Birthday Parties", "Camps", "Schedule Information"].includes(selectedType);
  const showMakeUpFields = selectedType === "Make-up";

  return (
    <ScreenKeyboardAwareScrollView>
      <View style={styles.header}>
        <ThemedText type="h2" style={styles.title}>
          Get in Touch
        </ThemedText>
        <ThemedText secondary style={styles.subtitle}>
          Have a question? We'd love to hear from you.
        </ThemedText>
      </View>

      <View style={styles.form}>
        <View style={styles.fieldGroup}>
          <ThemedText style={styles.label}>Inquiry Type</ThemedText>
          <View style={styles.typeGrid}>
            {INQUIRY_TYPES.map((type) => (
              <Pressable
                key={type.value}
                onPress={() => setSelectedType(type.value)}
                style={[
                  styles.typeCard,
                  { backgroundColor: theme.backgroundDefault },
                  selectedType === type.value && {
                    borderColor: theme.primary,
                    borderWidth: 2,
                    backgroundColor: isDark ? 'rgba(2, 151, 219, 0.15)' : 'rgba(2, 151, 219, 0.08)',
                  },
                  isDark && styles.darkBorder,
                ]}
              >
                <ThemedText
                  style={[
                    styles.typeLabel,
                    selectedType === type.value && { color: theme.primary, fontWeight: "600" },
                  ]}
                >
                  {type.label}
                </ThemedText>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.row}>
          <View style={[styles.fieldGroup, styles.halfField]}>
            <ThemedText style={styles.label}>
              First Name <ThemedText style={styles.required}>*</ThemedText>
            </ThemedText>
            <TextInput
              style={inputStyle}
              placeholder="First name"
              placeholderTextColor={theme.textSecondary}
              value={formData.firstName}
              onChangeText={(text) => setFormData({ ...formData, firstName: text })}
              autoCapitalize="words"
            />
          </View>

          <View style={[styles.fieldGroup, styles.halfField]}>
            <ThemedText style={styles.label}>
              Last Name <ThemedText style={styles.required}>*</ThemedText>
            </ThemedText>
            <TextInput
              style={inputStyle}
              placeholder="Last name"
              placeholderTextColor={theme.textSecondary}
              value={formData.lastName}
              onChangeText={(text) => setFormData({ ...formData, lastName: text })}
              autoCapitalize="words"
            />
          </View>
        </View>

        <View style={styles.fieldGroup}>
          <ThemedText style={styles.label}>
            Email <ThemedText style={styles.required}>*</ThemedText>
          </ThemedText>
          <TextInput
            style={inputStyle}
            placeholder="your@email.com"
            placeholderTextColor={theme.textSecondary}
            value={formData.email}
            onChangeText={(text) => setFormData({ ...formData, email: text })}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>

        <View style={styles.fieldGroup}>
          <ThemedText style={styles.label}>Phone (Optional)</ThemedText>
          <TextInput
            style={inputStyle}
            placeholder="(555) 555-5555"
            placeholderTextColor={theme.textSecondary}
            value={formData.phone}
            onChangeText={(text) => setFormData({ ...formData, phone: text })}
            keyboardType="phone-pad"
          />
        </View>

        {showChildFields && (
          <>
            <View style={styles.fieldGroup}>
              <ThemedText style={styles.label}>Child's Name</ThemedText>
              <TextInput
                style={inputStyle}
                placeholder="Child's name"
                placeholderTextColor={theme.textSecondary}
                value={formData.childName}
                onChangeText={(text) => setFormData({ ...formData, childName: text })}
                autoCapitalize="words"
              />
            </View>

            <View style={styles.fieldGroup}>
              <ThemedText style={styles.label}>Program Interested In</ThemedText>
              <TextInput
                style={inputStyle}
                placeholder="e.g., Gymnastics, Ninja Training"
                placeholderTextColor={theme.textSecondary}
                value={formData.program}
                onChangeText={(text) => setFormData({ ...formData, program: text })}
                autoCapitalize="words"
              />
            </View>
          </>
        )}

        {showMakeUpFields && (
          <View style={styles.fieldGroup}>
            <ThemedText style={styles.label}>
              Available Days for Make-Up <ThemedText style={styles.required}>*</ThemedText>
            </ThemedText>
            <ThemedText secondary style={styles.helperText}>
              Select all days you're available for a make-up class
            </ThemedText>
            <View style={styles.daysGrid}>
              {DAYS_OF_WEEK.map((day) => (
                <Pressable
                  key={day}
                  onPress={() => toggleDay(day)}
                  style={[
                    styles.dayChip,
                    { backgroundColor: theme.backgroundDefault },
                    selectedDays.includes(day) && {
                      backgroundColor: theme.primary,
                    },
                    isDark && !selectedDays.includes(day) && styles.darkBorder,
                  ]}
                >
                  <ThemedText
                    style={[
                      styles.dayLabel,
                      selectedDays.includes(day) && { color: "#FFFFFF" },
                    ]}
                  >
                    {day.substring(0, 3)}
                  </ThemedText>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        <View style={styles.fieldGroup}>
          <ThemedText style={styles.label}>Message</ThemedText>
          <TextInput
            style={[inputStyle, styles.textArea]}
            placeholder="How can we help you?"
            placeholderTextColor={theme.textSecondary}
            value={formData.message}
            onChangeText={(text) => setFormData({ ...formData, message: text })}
            multiline
            numberOfLines={5}
            textAlignVertical="top"
          />
        </View>

        <Button
          onPress={handleSubmit}
          disabled={isSubmitting}
          style={styles.submitButton}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            "Send Message"
          )}
        </Button>
      </View>
    </ScreenKeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  header: {
    marginBottom: Spacing.xl,
  },
  title: {
    marginBottom: Spacing.sm,
  },
  subtitle: {
    lineHeight: 22,
  },
  form: {
    gap: Spacing.lg,
  },
  row: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  halfField: {
    flex: 1,
  },
  fieldGroup: {
    gap: Spacing.sm,
  },
  label: {
    fontWeight: "500",
  },
  required: {
    color: "#EF4444",
  },
  helperText: {
    fontSize: 13,
    marginTop: -Spacing.xs,
  },
  input: {
    height: Spacing.inputHeight,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.sm,
    fontSize: 16,
  },
  darkBorder: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  textArea: {
    height: 120,
    paddingVertical: Spacing.md,
  },
  typeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  typeCard: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
  },
  typeLabel: {
    fontSize: 13,
    textAlign: "center",
  },
  daysGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  dayChip: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.sm,
    minWidth: 50,
    alignItems: "center",
  },
  dayLabel: {
    fontSize: 13,
    fontWeight: "500",
  },
  submitButton: {
    marginTop: Spacing.md,
    marginBottom: Spacing.xl,
  },
});
