import { useState, useEffect } from "react";
import { Platform } from "react-native";

export function useNetworkStatus() {
  const [isOnline, setIsOnline] = useState(true);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    const checkConnection = async () => {
      if (Platform.OS === "web") {
        setIsOnline(navigator.onLine);
        setIsChecking(false);
        
        const handleOnline = () => setIsOnline(true);
        const handleOffline = () => setIsOnline(false);
        
        window.addEventListener("online", handleOnline);
        window.addEventListener("offline", handleOffline);
        
        return () => {
          window.removeEventListener("online", handleOnline);
          window.removeEventListener("offline", handleOffline);
        };
      } else {
        setIsOnline(true);
        setIsChecking(false);
      }
    };

    checkConnection();
  }, []);

  return { isOnline, isChecking };
}
