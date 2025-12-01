import React, { useState } from "react";
import { View, StyleSheet, TextInput, Alert, Platform } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RouteProp } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";

import { ScreenKeyboardAwareScrollView } from "@/components/ScreenKeyboardAwareScrollView";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { ProgramsStackParamList } from "@/navigation/ProgramsStackNavigator";

type EvaluationRequestScreenProps = {
  navigation: NativeStackNavigationProp<ProgramsStackParamList, "EvaluationRequest">;
  route: RouteProp<ProgramsStackParamList, "EvaluationRequest">;
};

export default function EvaluationRequestScreen({ navigation, route }: EvaluationRequestScreenProps) {
  const { theme, isDark } = useTheme();
  const { programName } = route.params;

  const [formData, setFormData] = useState({
    parentName: "",
    studentName: "",
    studentAge: "",
    email: "",
    phone: "",
    currentLevel: "",
    goals: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!formData.parentName || !formData.studentName || !formData.email) {
      Alert.alert("Missing Information", "Please fill in all required fields.");
      return;
    }

    setIsSubmitting(true);

    setTimeout(() => {
      setIsSubmitting(false);
      Alert.alert(
        "Request Submitted",
        "Thank you for your evaluation request! Our team will contact you within 2-3 business days to schedule an evaluation.",
        [{ text: "OK", onPress: () => navigation.goBack() }]
      );
    }, 1500);
  };

  const inputStyle = [
    styles.input,
    {
      backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.03)",
      color: theme.text,
      borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)",
    },
  ];

  const textAreaStyle = [
    ...inputStyle,
    styles.textArea,
  ];

  return (
    <ScreenKeyboardAwareScrollView contentContainerStyle={styles.container}>
      <Card style={styles.infoCard}>
        <View style={styles.infoRow}>
          <Feather name="info" size={20} color={theme.primary} />
          <ThemedText style={styles.infoText}>
            {programName} classes are invite-only and require an evaluation. Complete this form to request an evaluation for your athlete.
          </ThemedText>
        </View>
      </Card>

      <View style={styles.section}>
        <ThemedText type="h3" style={styles.sectionTitle}>
          Parent Information
        </ThemedText>

        <View style={styles.field}>
          <ThemedText style={styles.label}>Parent/Guardian Name *</ThemedText>
          <TextInput
            style={inputStyle}
            value={formData.parentName}
            onChangeText={(text) => setFormData({ ...formData, parentName: text })}
            placeholder="Enter your name"
            placeholderTextColor={theme.textSecondary}
          />
        </View>

        <View style={styles.field}>
          <ThemedText style={styles.label}>Email *</ThemedText>
          <TextInput
            style={inputStyle}
            value={formData.email}
            onChangeText={(text) => setFormData({ ...formData, email: text })}
            placeholder="Enter your email"
            placeholderTextColor={theme.textSecondary}
            keyboardType="email-address"
            autoCapitalize="none"
          />
        </View>

        <View style={styles.field}>
          <ThemedText style={styles.label}>Phone</ThemedText>
          <TextInput
            style={inputStyle}
            value={formData.phone}
            onChangeText={(text) => setFormData({ ...formData, phone: text })}
            placeholder="Enter your phone number"
            placeholderTextColor={theme.textSecondary}
            keyboardType="phone-pad"
          />
        </View>
      </View>

      <View style={styles.section}>
        <ThemedText type="h3" style={styles.sectionTitle}>
          Athlete Information
        </ThemedText>

        <View style={styles.field}>
          <ThemedText style={styles.label}>Athlete Name *</ThemedText>
          <TextInput
            style={inputStyle}
            value={formData.studentName}
            onChangeText={(text) => setFormData({ ...formData, studentName: text })}
            placeholder="Enter athlete's name"
            placeholderTextColor={theme.textSecondary}
          />
        </View>

        <View style={styles.field}>
          <ThemedText style={styles.label}>Athlete Age</ThemedText>
          <TextInput
            style={inputStyle}
            value={formData.studentAge}
            onChangeText={(text) => setFormData({ ...formData, studentAge: text })}
            placeholder="Enter athlete's age"
            placeholderTextColor={theme.textSecondary}
            keyboardType="number-pad"
          />
        </View>

        <View style={styles.field}>
          <ThemedText style={styles.label}>Current Skill Level</ThemedText>
          <TextInput
            style={inputStyle}
            value={formData.currentLevel}
            onChangeText={(text) => setFormData({ ...formData, currentLevel: text })}
            placeholder="e.g., Beginner, Intermediate, Advanced"
            placeholderTextColor={theme.textSecondary}
          />
        </View>

        <View style={styles.field}>
          <ThemedText style={styles.label}>Goals & Experience</ThemedText>
          <TextInput
            style={textAreaStyle}
            value={formData.goals}
            onChangeText={(text) => setFormData({ ...formData, goals: text })}
            placeholder="Tell us about your athlete's experience and goals..."
            placeholderTextColor={theme.textSecondary}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>
      </View>

      <Button
        onPress={handleSubmit}
        disabled={isSubmitting}
        style={styles.submitButton}
      >
        {isSubmitting ? "Submitting..." : "Submit Evaluation Request"}
      </Button>

      <ThemedText secondary style={styles.disclaimer}>
        By submitting this form, you agree to be contacted by Pioneer Athletic Center regarding evaluation scheduling.
      </ThemedText>
    </ScreenKeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: Spacing.xl,
  },
  infoCard: {
    marginBottom: Spacing.xl,
    backgroundColor: "rgba(2, 151, 219, 0.1)",
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.md,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  section: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    marginBottom: Spacing.lg,
  },
  field: {
    marginBottom: Spacing.lg,
  },
  label: {
    fontSize: 14,
    fontWeight: "500",
    marginBottom: Spacing.sm,
  },
  input: {
    borderWidth: 1,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    fontSize: 16,
  },
  textArea: {
    minHeight: 100,
    paddingTop: Spacing.md,
  },
  submitButton: {
    marginBottom: Spacing.lg,
  },
  disclaimer: {
    fontSize: 12,
    textAlign: "center",
    lineHeight: 18,
  },
});
