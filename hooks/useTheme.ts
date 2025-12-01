import { Colors } from "@/constants/theme";
import { useColorScheme } from "@/hooks/useColorScheme";
import { useAppStore, ThemePreference } from "@/stores/appStore";

export function useTheme() {
  const systemColorScheme = useColorScheme();
  const themePreference = useAppStore((state) => state.themePreference);
  
  const resolvedScheme = 
    themePreference === "system" 
      ? (systemColorScheme ?? "light")
      : themePreference;
  
  const isDark = resolvedScheme === "dark";
  const theme = Colors[resolvedScheme];

  return {
    theme,
    isDark,
    themePreference,
  };
}
