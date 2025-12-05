import React, { useState } from "react";
import { View, StyleSheet, TextInput, Pressable, ActivityIndicator, KeyboardAvoidingView, Platform } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";

import { ScreenKeyboardAwareScrollView } from "@/components/ScreenKeyboardAwareScrollView";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { useTeamAuthStore } from "@/stores/teamAuthStore";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import type { TeamStackParamList } from "@/navigation/TeamStackNavigator";

const PacLogo = require("@/assets/pac-logo-full.png");

type Props = {
  navigation: NativeStackNavigationProp<TeamStackParamList, "TeamLogin">;
};

export default function TeamLoginScreen({ navigation }: Props) {
  const { theme, isDark } = useTheme();
  const { login, isLoading, error, clearError } = useTeamAuthStore();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState("");

  const handleLogin = async () => {
    setLocalError("");
    clearError();

    if (!email.trim()) {
      setLocalError("Please enter your email address");
      return;
    }
    if (!password) {
      setLocalError("Please enter your password");
      return;
    }

    try {
      await login(email.trim().toLowerCase(), password);
    } catch (e: any) {
      setLocalError(e.message || "Login failed");
    }
  };

  const displayError = localError || error;

  return (
    <ScreenKeyboardAwareScrollView
      contentContainerStyle={styles.container}
      style={{ backgroundColor: theme.backgroundRoot }}
    >
      <View style={styles.logoContainer}>
        <Image source={PacLogo} style={styles.logo} contentFit="contain" />
        <ThemedText style={styles.title}>Team Portal</ThemedText>
        <ThemedText secondary style={styles.subtitle}>
          Sign in to access team announcements, events, and more
        </ThemedText>
      </View>

      <Card style={styles.formCard}>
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
          <ThemedText style={styles.label}>Password</ThemedText>
          <View style={[styles.inputWrapper, { borderColor: theme.border }]}>
            <Feather name="lock" size={20} color={theme.textSecondary} />
            <TextInput
              style={[styles.input, { color: theme.text }]}
              placeholder="Enter your password"
              placeholderTextColor={theme.textSecondary}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              textContentType="password"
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

        {displayError ? (
          <View style={styles.errorContainer}>
            <Feather name="alert-circle" size={16} color={Colors.error} />
            <ThemedText style={styles.errorText}>{displayError}</ThemedText>
          </View>
        ) : null}

        <Button
          onPress={handleLogin}
          disabled={isLoading}
          style={styles.button}
        >
          {isLoading ? "Signing In..." : "Sign In"}
        </Button>

        <View style={styles.registerContainer}>
          <ThemedText secondary>Don't have an account?</ThemedText>
          <Pressable onPress={() => navigation.navigate("TeamRegister")}>
            <ThemedText style={[styles.registerLink, { color: theme.primary }]}>
              {" "}Create Account
            </ThemedText>
          </Pressable>
        </View>
      </Card>

      <ThemedText secondary style={styles.infoText}>
        This portal is for Pioneer Athletic Center competitive team families only.
      </ThemedText>
    </ScreenKeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.lg,
    alignItems: "center",
  },
  logoContainer: {
    alignItems: "center",
    marginBottom: Spacing.xl,
  },
  logo: {
    width: 120,
    height: 120,
    marginBottom: Spacing.md,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    marginBottom: Spacing.xs,
  },
  subtitle: {
    fontSize: 15,
    textAlign: "center",
    paddingHorizontal: Spacing.lg,
  },
  formCard: {
    width: "100%",
    padding: Spacing.lg,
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
  registerContainer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: Spacing.lg,
  },
  registerLink: {
    fontWeight: "600",
  },
  infoText: {
    fontSize: 13,
    textAlign: "center",
    marginTop: Spacing.xl,
    paddingHorizontal: Spacing.lg,
  },
});
