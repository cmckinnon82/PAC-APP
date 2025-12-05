import React, { useState } from "react";
import { View, StyleSheet, TextInput, Pressable } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";

import { ScreenKeyboardAwareScrollView } from "@/components/ScreenKeyboardAwareScrollView";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { useTeamAuthStore } from "@/stores/teamAuthStore";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import type { TeamStackParamList } from "@/navigation/TeamStackNavigator";

type Props = {
  navigation: NativeStackNavigationProp<TeamStackParamList, "TeamRegister">;
};

export default function TeamRegisterScreen({ navigation }: Props) {
  const { theme } = useTheme();
  const { register, isLoading, error, clearError } = useTeamAuthStore();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState("");

  const handleRegister = async () => {
    setLocalError("");
    clearError();

    if (!firstName.trim()) {
      setLocalError("Please enter your first name");
      return;
    }
    if (!lastName.trim()) {
      setLocalError("Please enter your last name");
      return;
    }
    if (!email.trim()) {
      setLocalError("Please enter your email address");
      return;
    }
    if (!password) {
      setLocalError("Please enter a password");
      return;
    }
    if (password.length < 8) {
      setLocalError("Password must be at least 8 characters");
      return;
    }
    if (password !== confirmPassword) {
      setLocalError("Passwords do not match");
      return;
    }

    try {
      await register({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim() || undefined,
        password,
      });
    } catch (e: any) {
      setLocalError(e.message || "Registration failed");
    }
  };

  const displayError = localError || error;

  return (
    <ScreenKeyboardAwareScrollView
      contentContainerStyle={styles.container}
      style={{ backgroundColor: theme.backgroundRoot }}
    >
      <Card style={styles.formCard}>
        <ThemedText style={styles.title}>Create Your Account</ThemedText>
        <ThemedText secondary style={styles.subtitle}>
          Join the Pioneer Team community
        </ThemedText>

        <View style={styles.row}>
          <View style={[styles.inputContainer, styles.halfWidth]}>
            <ThemedText style={styles.label}>First Name</ThemedText>
            <View style={[styles.inputWrapper, { borderColor: theme.border }]}>
              <TextInput
                style={[styles.input, { color: theme.text }]}
                placeholder="John"
                placeholderTextColor={theme.textSecondary}
                value={firstName}
                onChangeText={setFirstName}
                autoCapitalize="words"
                textContentType="givenName"
              />
            </View>
          </View>

          <View style={[styles.inputContainer, styles.halfWidth]}>
            <ThemedText style={styles.label}>Last Name</ThemedText>
            <View style={[styles.inputWrapper, { borderColor: theme.border }]}>
              <TextInput
                style={[styles.input, { color: theme.text }]}
                placeholder="Smith"
                placeholderTextColor={theme.textSecondary}
                value={lastName}
                onChangeText={setLastName}
                autoCapitalize="words"
                textContentType="familyName"
              />
            </View>
          </View>
        </View>

        <View style={styles.inputContainer}>
          <ThemedText style={styles.label}>Email</ThemedText>
          <View style={[styles.inputWrapper, { borderColor: theme.border }]}>
            <Feather name="mail" size={20} color={theme.textSecondary} />
            <TextInput
              style={[styles.input, { color: theme.text }]}
              placeholder="parent@example.com"
              placeholderTextColor={theme.textSecondary}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              textContentType="emailAddress"
            />
          </View>
        </View>

        <View style={styles.inputContainer}>
          <ThemedText style={styles.label}>Phone (optional)</ThemedText>
          <View style={[styles.inputWrapper, { borderColor: theme.border }]}>
            <Feather name="phone" size={20} color={theme.textSecondary} />
            <TextInput
              style={[styles.input, { color: theme.text }]}
              placeholder="555-123-4567"
              placeholderTextColor={theme.textSecondary}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              textContentType="telephoneNumber"
            />
          </View>
        </View>

        <View style={styles.inputContainer}>
          <ThemedText style={styles.label}>Password</ThemedText>
          <View style={[styles.inputWrapper, { borderColor: theme.border }]}>
            <Feather name="lock" size={20} color={theme.textSecondary} />
            <TextInput
              style={[styles.input, { color: theme.text }]}
              placeholder="Min. 8 characters"
              placeholderTextColor={theme.textSecondary}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              textContentType="newPassword"
            />
            <Pressable onPress={() => setShowPassword(!showPassword)}>
              <Feather
                name={showPassword ? "eye-off" : "eye"}
                size={20}
                color={theme.textSecondary}
              />
            </Pressable>
          </View>
        </View>

        <View style={styles.inputContainer}>
          <ThemedText style={styles.label}>Confirm Password</ThemedText>
          <View style={[styles.inputWrapper, { borderColor: theme.border }]}>
            <Feather name="lock" size={20} color={theme.textSecondary} />
            <TextInput
              style={[styles.input, { color: theme.text }]}
              placeholder="Re-enter password"
              placeholderTextColor={theme.textSecondary}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry={!showPassword}
              textContentType="newPassword"
            />
          </View>
        </View>

        {displayError ? (
          <View style={styles.errorContainer}>
            <Feather name="alert-circle" size={16} color={Colors.error} />
            <ThemedText style={styles.errorText}>{displayError}</ThemedText>
          </View>
        ) : null}

        <Button
          onPress={handleRegister}
          disabled={isLoading}
          style={styles.button}
        >
          {isLoading ? "Creating Account..." : "Create Account"}
        </Button>

        <View style={styles.loginContainer}>
          <ThemedText secondary>Already have an account?</ThemedText>
          <Pressable onPress={() => navigation.goBack()}>
            <ThemedText style={[styles.loginLink, { color: theme.primary }]}>
              {" "}Sign In
            </ThemedText>
          </Pressable>
        </View>
      </Card>
    </ScreenKeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.lg,
  },
  formCard: {
    padding: Spacing.lg,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    marginBottom: Spacing.xs,
  },
  subtitle: {
    fontSize: 15,
    marginBottom: Spacing.xl,
  },
  row: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  halfWidth: {
    flex: 1,
  },
  inputContainer: {
    marginBottom: Spacing.lg,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: Spacing.xs,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
  },
  input: {
    flex: 1,
    paddingVertical: Spacing.md,
    fontSize: 16,
  },
  errorContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    marginBottom: Spacing.md,
    padding: Spacing.sm,
    backgroundColor: "rgba(239, 68, 68, 0.1)",
    borderRadius: BorderRadius.sm,
  },
  errorText: {
    color: Colors.error,
    fontSize: 14,
    flex: 1,
  },
  button: {
    marginTop: Spacing.sm,
  },
  loginContainer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: Spacing.lg,
  },
  loginLink: {
    fontWeight: "600",
  },
});
