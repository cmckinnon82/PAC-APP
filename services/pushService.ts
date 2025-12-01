import { Platform } from "react-native";
import Constants from "expo-constants";

const API_BASE_URL = "https://www.pioneerathleticcenter.com";
const API_KEY = "2HXFKqMUHm01_B5sB_GFypQMB_tvai4xpKOoiDNeKPE";

export interface NotificationPreferences {
  classReminders: boolean;
  announcements: boolean;
  eventUpdates: boolean;
  emergencyAlerts: boolean;
  promotions: boolean;
}

export interface RegisterTokenParams {
  token: string;
  deviceId?: string;
  preferences?: NotificationPreferences;
}

export async function registerPushToken(params: RegisterTokenParams): Promise<boolean> {
  try {
    const payload = {
      token: params.token,
      platform: Platform.OS,
      deviceId: params.deviceId || Constants.installationId || "unknown",
      preferences: params.preferences || {
        classReminders: true,
        announcements: true,
        eventUpdates: true,
        emergencyAlerts: true,
        promotions: false,
      },
    };
    
    console.log("Registering push token:", params.token);
    console.log("Payload:", JSON.stringify(payload));
    
    const response = await fetch(`${API_BASE_URL}/api/push-tokens`, {
      method: "POST",
      headers: {
        "X-API-Key": API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const responseText = await response.text();
    console.log("Response status:", response.status);
    console.log("Response body:", responseText);

    if (!response.ok) {
      console.error("Failed to register push token:", responseText);
      return false;
    }

    console.log("Push token registered successfully!");
    return true;
  } catch (error) {
    console.error("Error registering push token:", error);
    return false;
  }
}

export async function updateTokenPreferences(
  token: string,
  preferences: NotificationPreferences
): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/push-tokens/${encodeURIComponent(token)}/preferences`, {
      method: "PUT",
      headers: {
        "X-API-Key": API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ preferences }),
    });

    if (!response.ok) {
      const error = await response.json();
      console.error("Failed to update preferences:", error);
      return false;
    }

    return true;
  } catch (error) {
    console.error("Error updating preferences:", error);
    return false;
  }
}

export async function unregisterPushToken(token: string): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/push-tokens/${encodeURIComponent(token)}`, {
      method: "DELETE",
      headers: {
        "X-API-Key": API_KEY,
        "Content-Type": "application/json",
      },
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
