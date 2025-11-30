import React, { useState } from "react";
import { View, StyleSheet, TextInput, Alert, ActivityIndicator } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";

import { ScreenKeyboardAwareScrollView } from "@/components/ScreenKeyboardAwareScrollView";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { apiClient } from "@/services/api";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { MoreStackParamList } from "@/navigation/MoreStackNavigator";

type ContactScreenProps = {
  navigation: NativeStackNavigationProp<MoreStackParamList, "Contact">;
};

const INQUIRY_TYPES = [
  { label: "General Inquiry", value: "general" },
  { label: "Program Information", value: "programs" },
  { label: "Registration Help", value: "registration" },
  { label: "Billing Question", value: "billing" },
  { label: "Tour Request", value: "tour" },
  { label: "Other", value: "other" },
];

export default function ContactScreen({ navigation }: ContactScreenProps) {
  const { theme, isDark } = useTheme();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    inquiryType: "general",
    name: "",
    email: "",
    phone: "",
    message: "",
  });
  const [selectedType, setSelectedType] = useState("general");

  const inputStyle = [
    styles.input,
    {
      backgroundColor: theme.backgroundDefault,
      color: theme.text,
    },
    isDark && styles.darkBorder,
  ];

  const handleSubmit = async () => {
    if (!formData.name.trim() || !formData.email.trim() || !formData.message.trim()) {
      Alert.alert("Missing Information", "Please fill in all required fields.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      Alert.alert("Invalid Email", "Please enter a valid email address.");
      return;
    }

    setIsSubmitting(true);

    try {
      await apiClient.submitContactForm({
        ...formData,
        inquiryType: selectedType,
      });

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
              <Card
                key={type.value}
                onPress={() => setSelectedType(type.value)}
                style={[
                  styles.typeCard,
                  selectedType === type.value && {
                    borderColor: theme.primary,
                    borderWidth: 2,
                  },
                ]}
              >
                <ThemedText
                  style={[
                    styles.typeLabel,
                    selectedType === type.value && { color: theme.primary },
                  ]}
                >
                  {type.label}
                </ThemedText>
              </Card>
            ))}
          </View>
        </View>

        <View style={styles.fieldGroup}>
          <ThemedText style={styles.label}>
            Name <ThemedText style={styles.required}>*</ThemedText>
          </ThemedText>
          <TextInput
            style={inputStyle}
            placeholder="Your full name"
            placeholderTextColor={theme.textSecondary}
            value={formData.name}
            onChangeText={(text) => setFormData({ ...formData, name: text })}
            autoCapitalize="words"
          />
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

        <View style={styles.fieldGroup}>
          <ThemedText style={styles.label}>
            Message <ThemedText style={styles.required}>*</ThemedText>
          </ThemedText>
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
  fieldGroup: {
    gap: Spacing.sm,
  },
  label: {
    fontWeight: "500",
  },
  required: {
    color: "#EF4444",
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
    minWidth: "30%",
    alignItems: "center",
  },
  typeLabel: {
    fontSize: 13,
    textAlign: "center",
  },
  submitButton: {
    marginTop: Spacing.md,
    marginBottom: Spacing.xl,
  },
});
