import React, { useState, useRef } from "react";
import { View, StyleSheet, ActivityIndicator, Platform } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { WebView } from "react-native-webview";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing } from "@/constants/theme";
import type { MoreStackParamList } from "@/navigation/MoreStackNavigator";

type ParentPortalScreenProps = {
  navigation: NativeStackNavigationProp<MoreStackParamList, "ParentPortal">;
};

const PORTAL_URL = "https://app.jackrabbitclass.com/jr3.0/ParentPortal/Login?orgId=507514";

export default function ParentPortalScreen({ navigation }: ParentPortalScreenProps) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const [isLoading, setIsLoading] = useState(true);
  const webViewRef = useRef<WebView>(null);

  if (Platform.OS === "web") {
    return (
      <View style={[styles.webFallback, { backgroundColor: theme.backgroundDefault }]}>
        <ThemedText type="h3" style={styles.webFallbackTitle}>
          Parent Portal
        </ThemedText>
        <ThemedText secondary style={styles.webFallbackText}>
          The Parent Portal works best in the mobile app. Please use Expo Go on your phone to access it.
        </ThemedText>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
          <ThemedText secondary style={styles.loadingText}>
            Loading Parent Portal...
          </ThemedText>
        </View>
      ) : null}
      <WebView
        ref={webViewRef}
        source={{ uri: PORTAL_URL }}
        style={[styles.webView, isLoading && styles.hidden]}
        onLoadEnd={() => setIsLoading(false)}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        startInLoadingState={false}
        scalesPageToFit={true}
        allowsInlineMediaPlayback={true}
        sharedCookiesEnabled={true}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  webView: {
    flex: 1,
  },
  hidden: {
    opacity: 0,
  },
  loadingContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1,
  },
  loadingText: {
    marginTop: Spacing.md,
  },
  webFallback: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: Spacing.xl,
  },
  webFallbackTitle: {
    marginBottom: Spacing.md,
    textAlign: "center",
  },
  webFallbackText: {
    textAlign: "center",
    lineHeight: 22,
  },
});
