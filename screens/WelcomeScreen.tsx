import React, { useEffect, useState } from "react";
import { View, StyleSheet, Dimensions } from "react-native";
import { Image } from "expo-image";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withSequence,
  Easing,
  runOnJS,
  ReduceMotion,
} from "react-native-reanimated";

const { width } = Dimensions.get("window");

interface WelcomeScreenProps {
  onFinish: () => void;
}

export default function WelcomeScreen({ onFinish }: WelcomeScreenProps) {
  const [isVisible, setIsVisible] = useState(true);
  const logoScale = useSharedValue(0.5);
  const logoOpacity = useSharedValue(0);

  useEffect(() => {
    logoOpacity.value = withTiming(1, { 
      duration: 800, 
      easing: Easing.out(Easing.ease),
      reduceMotion: ReduceMotion.Never,
    });
    
    logoScale.value = withSequence(
      withSpring(1.05, { 
        damping: 10, 
        stiffness: 80,
        reduceMotion: ReduceMotion.Never,
      }),
      withSpring(1, { 
        damping: 12, 
        stiffness: 100,
        reduceMotion: ReduceMotion.Never,
      })
    );

    const timeout = setTimeout(() => {
      logoOpacity.value = withTiming(0, { 
        duration: 500,
        reduceMotion: ReduceMotion.Never,
      }, (finished) => {
        if (finished) {
          runOnJS(onFinish)();
        }
      });
      logoScale.value = withTiming(1.1, { 
        duration: 500,
        reduceMotion: ReduceMotion.Never,
      });
    }, 2500);

    const fallbackTimeout = setTimeout(() => {
      onFinish();
    }, 3500);

    return () => {
      clearTimeout(timeout);
      clearTimeout(fallbackTimeout);
    };
  }, []);

  const animatedLogoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [
      { scale: logoScale.value },
    ],
  }));

  if (!isVisible) return null;

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.logoContainer, animatedLogoStyle]}>
        <Image
          source={require("@/assets/images/pac-logo-black-bg.png")}
          style={styles.logo}
          contentFit="contain"
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000",
    justifyContent: "center",
    alignItems: "center",
  },
  logoContainer: {
    width: width * 0.8,
    height: width * 0.8,
    justifyContent: "center",
    alignItems: "center",
  },
  logo: {
    width: "100%",
    height: "100%",
  },
});
