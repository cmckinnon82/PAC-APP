import React, { useEffect, useRef, useState, useCallback } from "react";
import { StyleSheet, AppState, AppStateStatus } from "react-native";
import { NavigationContainer, NavigationState } from "@react-navigation/native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import RootNavigator from "@/navigation/RootNavigator";
import WelcomeScreen from "@/screens/WelcomeScreen";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { OfflineBanner } from "@/components/OfflineBanner";
import { LeoFAB } from "@/components/LeoFAB";
import { LeoChatModal } from "@/components/LeoChatModal";
import { useAppStore } from "@/stores/appStore";
import { persistQueryCache, restoreQueryCache } from "@/services/queryPersister";
import { persistTeamQueryCache, restoreTeamQueryCache } from "@/services/teamQueryPersister";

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
  const [showWelcome, setShowWelcome] = useState(true);
  const loadPersistedState = useAppStore((state) => state.loadPersistedState);
  const setIsInTeamPortal = useAppStore((state) => state.setIsInTeamPortal);
  const appState = useRef(AppState.currentState);

  useEffect(() => {
    loadPersistedState();
    restoreQueryCache(queryClient);
    restoreTeamQueryCache(queryClient);
    
    const subscription = AppState.addEventListener("change", (nextAppState: AppStateStatus) => {
      if (appState.current.match(/active/) && nextAppState === "background") {
        persistQueryCache(queryClient);
        persistTeamQueryCache(queryClient);
      }
      appState.current = nextAppState;
    });

    return () => {
      subscription.remove();
    };
  }, []);

  const handleNavigationStateChange = useCallback((state: NavigationState | undefined) => {
    if (!state) return;
    const currentRoute = state.routes[state.index];
    setIsInTeamPortal(currentRoute?.name === "TeamPortal");
  }, [setIsInTeamPortal]);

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
            <KeyboardProvider>
              <NavigationContainer onStateChange={handleNavigationStateChange}>
                <OfflineBanner />
                <RootNavigator />
                <LeoFAB />
                <LeoChatModal />
              </NavigationContainer>
              <StatusBar style="auto" />
            </KeyboardProvider>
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
});
