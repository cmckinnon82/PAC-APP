import { Platform } from "react-native";
import Constants from "expo-constants";

function getPushApiUrl(): string {
  if (Platform.OS === "web") {
    return `${window.location.protocol}//${window.location.hostname}:3001`;
  }
  
  const manifest = Constants.expoConfig?.extra?.pushApiUrl;
  if (manifest) return manifest;
  
  const replitDomain = process.env.REPLIT_DEV_DOMAIN;
  if (replitDomain) {
    return `https://${replitDomain.replace('-00-', '-01-')}`;
  }
  
  return "http://localhost:3001";
}

const API_BASE_URL = getPushApiUrl();

export interface RegisterTokenParams {
  token: string;
  deviceId?: string;
  userId?: string;
  topics?: string[];
}

export async function registerPushToken(params: RegisterTokenParams): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/push/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        token: params.token,
        deviceId: params.deviceId || Constants.installationId,
        platform: Platform.OS,
        userId: params.userId,
        topics: params.topics || ["general"],
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      console.error("Failed to register push token:", error);
      return false;
    }

    return true;
  } catch (error) {
    console.error("Error registering push token:", error);
    return false;
  }
}

export async function unregisterPushToken(token: string): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/push/unregister`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ token }),
    });

    if (!response.ok) {
      const error = await response.json();
      console.error("Failed to unregister push token:", error);
      return false;
    }

    return true;
  } catch (error) {
    console.error("Error unregistering push token:", error);
    return false;
  }
}
