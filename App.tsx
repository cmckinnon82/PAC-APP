import React, { useEffect, useRef } from "react";
import { StyleSheet, AppState, AppStateStatus } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import MainTabNavigator from "@/navigation/MainTabNavigator";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { LeoFAB } from "@/components/LeoFAB";
import { LeoChatModal } from "@/components/LeoChatModal";
import { OfflineBanner } from "@/components/OfflineBanner";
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
  const loadPersistedState = useAppStore((state) => state.loadPersistedState);
  const appState = useRef(AppState.currentState);

  useEffect(() => {
    loadPersistedState();
    restoreQueryCache(queryClient);
    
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

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <SafeAreaProvider>
          <GestureHandlerRootView style={styles.root}>
            <KeyboardProvider>
              <NavigationContainer>
                <OfflineBanner />
                <MainTabNavigator />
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
