import React from "react";
import Svg, { Path } from "react-native-svg";

interface CartwheelIconProps {
  size?: number;
  color?: string;
}

export function CartwheelIcon({ size = 24, color = "#FFFFFF" }: CartwheelIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 4C12.5523 4 13 3.55228 13 3C13 2.44772 12.5523 2 12 2C11.4477 2 11 2.44772 11 3C11 3.55228 11.4477 4 12 4Z"
        fill={color}
      />
      <Path
        d="M14.5 6.5L17 4M14.5 6.5L12 5L9.5 6.5M14.5 6.5L15 10M9.5 6.5L7 4M9.5 6.5L9 10M15 10L12 8L9 10M15 10L18 14M9 10L6 14M18 14L20 18M6 14L4 18M12 8L12 12M12 12L14 16M12 12L10 16M14 16L16 22M10 16L8 22"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
