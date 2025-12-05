import React, { useEffect, useRef, useState } from "react";
import { StyleSheet, AppState, AppStateStatus, View, Text, Platform } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const KeyboardWrapper = Platform.OS === "web" 
  ? ({ children }: { children: React.ReactNode }) => <>{children}</>
  : KeyboardProvider;

import MainTabNavigator from "@/navigation/MainTabNavigator";
import WelcomeScreen from "@/screens/WelcomeScreen";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { OfflineBanner } from "@/components/OfflineBanner";
import { LeoFAB } from "@/components/LeoFAB";
import { LeoChatModal } from "@/components/LeoChatModal";
import { useAppStore } from "@/stores/appStore";
import { persistQueryCache, restoreQueryCache } from "@/services/queryPersister";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      retry: 2,
      gcTime: 24 * 60 * 60 * 1000,
    },
  },
});

export default function App() {
  const [showWelcome, setShowWelcome] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const loadPersistedState = useAppStore((state) => state.loadPersistedState);
  const appState = useRef(AppState.currentState);

  useEffect(() => {
    const INIT_TIMEOUT = 5000;
    let didTimeout = false;
    
    const timeoutId = setTimeout(() => {
      didTimeout = true;
      console.warn("App initialization timed out, continuing anyway");
      setIsReady(true);
    }, INIT_TIMEOUT);

    const init = async () => {
      try {
        await loadPersistedState();
        await restoreQueryCache(queryClient);
      } catch (error) {
        console.warn("App initialization error:", error);
      } finally {
        if (!didTimeout) {
          clearTimeout(timeoutId);
          setIsReady(true);
        }
      }
    };
    
    init();
    
    const subscription = AppState.addEventListener("change", (nextAppState: AppStateStatus) => {
      if (appState.current.match(/active/) && nextAppState === "background") {
        persistQueryCache(queryClient);
      }
      appState.current = nextAppState;
    });

    return () => {
      subscription.remove();
    };
  }, []);

  if (!isReady) {
    return (
      <View style={styles.loading}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  if (showWelcome) {
    return (
      <ErrorBoundary>
        <GestureHandlerRootView style={styles.root}>
          <WelcomeScreen onFinish={() => setShowWelcome(false)} />
          <StatusBar style="light" />
        </GestureHandlerRootView>
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <SafeAreaProvider>
          <GestureHandlerRootView style={styles.root}>
            <KeyboardWrapper>
              <NavigationContainer>
                <OfflineBanner />
                <MainTabNavigator />
                <LeoFAB />
                <LeoChatModal />
              </NavigationContainer>
              <StatusBar style="auto" />
            </KeyboardWrapper>
          </GestureHandlerRootView>
        </SafeAreaProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  loading: {
    flex: 1,
    backgroundColor: "#1a1a2e",
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    color: "#ffffff",
    fontSize: 18,
  },
});
