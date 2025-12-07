import { Platform } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Linking } from "react-native";

export interface PhotoPickerResult {
  canceled: boolean;
  uri?: string;
  base64?: string;
  width?: number;
  height?: number;
  fileSize?: number;
  mimeType?: string;
}

async function pickPhotoNative(): Promise<PhotoPickerResult> {
  const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
  
  if (!permissionResult.granted) {
    return { canceled: true };
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: true,
    quality: 0.8,
    base64: true,
  });

  if (result.canceled || !result.assets || result.assets.length === 0) {
    return { canceled: true };
  }

  const asset = result.assets[0];
  return {
    canceled: false,
    uri: asset.uri,
    base64: asset.base64 || undefined,
    width: asset.width,
    height: asset.height,
    fileSize: asset.fileSize,
    mimeType: asset.mimeType,
  };
}

function pickPhotoWeb(): Promise<PhotoPickerResult> {
  return new Promise((resolve) => {
    if (typeof document === "undefined") {
      console.error("[PhotoPicker] document is not available");
      resolve({ canceled: true });
      return;
    }
    
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.style.display = "none";
    
    const cleanup = () => {
      try {
        if (input.parentNode) {
          input.parentNode.removeChild(input);
        }
      } catch (e) {
        // Ignore cleanup errors
      }
    };
    
    input.onchange = async (event) => {
      const target = event.target as HTMLInputElement;
      const file = target.files?.[0];
      
      if (!file) {
        resolve({ canceled: true });
        cleanup();
        return;
      }

      try {
        const base64 = await fileToBase64Web(file);
        const objectUrl = URL.createObjectURL(file);
        
        const img = new (window as any).Image();
        img.onload = () => {
          resolve({
            canceled: false,
            uri: objectUrl,
            base64: base64,
            width: img.width,
            height: img.height,
            fileSize: file.size,
            mimeType: file.type,
          });
          cleanup();
        };
        img.onerror = () => {
          resolve({
            canceled: false,
            uri: objectUrl,
            base64: base64,
            fileSize: file.size,
            mimeType: file.type,
          });
          cleanup();
        };
        img.src = objectUrl;
      } catch (error) {
        console.error("[PhotoPicker] Error processing file:", error);
        resolve({ canceled: true });
        cleanup();
      }
    };

    input.oncancel = () => {
      resolve({ canceled: true });
      cleanup();
    };

    document.body.appendChild(input);
    input.click();
  });
}

function fileToBase64Web(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(",")[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function pickPhoto(): Promise<PhotoPickerResult> {
  console.log("[PhotoPicker] pickPhoto called, platform:", Platform.OS);
  
  if (Platform.OS === "web") {
    return pickPhotoWeb();
  }
  
  return pickPhotoNative();
}

export function hasMediaLibraryPermission(): Promise<boolean> {
  if (Platform.OS === "web") {
    return Promise.resolve(true);
  }
  
  return ImagePicker.getMediaLibraryPermissionsAsync().then(
    (result) => result.granted
  );
}

export async function openSettings(): Promise<void> {
  if (Platform.OS === "web") {
    return;
  }
  
  try {
    await Linking.openSettings();
  } catch (error) {
    console.error("[PhotoPicker] Failed to open settings:", error);
  }
}
