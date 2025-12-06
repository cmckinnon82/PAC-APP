import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HeaderHeightContext } from "@react-navigation/elements";
import { BottomTabBarHeightContext } from "@react-navigation/bottom-tabs";
import { useContext } from "react";

import { Spacing } from "@/constants/theme";

function useHeaderHeightSafe(): number {
  const headerHeightContext = useContext(HeaderHeightContext);
  if (headerHeightContext !== undefined) {
    return headerHeightContext;
  }
  return 0;
}

export function useScreenInsets() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeightSafe();
  const tabBarHeight = useContext(BottomTabBarHeightContext) ?? 0;

  return {
    paddingTop: headerHeight > 0 ? headerHeight + Spacing.xl : insets.top + Spacing.xl,
    paddingBottom: tabBarHeight > 0 ? tabBarHeight + Spacing.xl : insets.bottom + Spacing.xl,
    scrollInsetBottom: insets.bottom + 16,
  };
}
