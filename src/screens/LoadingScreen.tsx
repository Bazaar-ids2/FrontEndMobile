import { useEffect } from "react";
import { View, Image, Text, StyleSheet, useWindowDimensions, ViewStyle } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
  withSequence,
  withRepeat,
  Easing,
  interpolate,
  FadeIn,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";

import { AppColors } from "@constants/colors";
import { useColors } from "@context/ThemeContext";

const bazaarLogo = require("../assets/images/bazar-logo.jpeg");

const FLOATING_ICONS: { name: keyof typeof Ionicons.glyphMap; delay: number; x: number; y: number; size: number }[] = [
  { name: "cart-outline", delay: 400, x: -90, y: -130, size: 22 },
  { name: "bag-outline", delay: 550, x: 100, y: -100, size: 20 },
  { name: "pricetag-outline", delay: 700, x: -110, y: 40, size: 18 },
  { name: "storefront-outline", delay: 850, x: 95, y: 70, size: 20 },
  { name: "gift-outline", delay: 1000, x: -50, y: 120, size: 16 },
  { name: "card-outline", delay: 600, x: 60, y: -150, size: 16 },
  { name: "star-outline", delay: 750, x: -130, y: -40, size: 14 },
  { name: "heart-outline", delay: 900, x: 130, y: 20, size: 15 },
];

const FloatingIcon = ({
  icon,
}: {
  icon: (typeof FLOATING_ICONS)[number];
}) => {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(20);
  const floatOffset = useSharedValue(0);

  useEffect(() => {
    opacity.value = withDelay(
      icon.delay,
      withTiming(0.35, { duration: 600, easing: Easing.out(Easing.quad) })
    );
    translateY.value = withDelay(
      icon.delay,
      withSpring(0, { damping: 12, stiffness: 80 })
    );
    floatOffset.value = withDelay(
      icon.delay + 600,
      withRepeat(
        withSequence(
          withTiming(-6, { duration: 1500, easing: Easing.inOut(Easing.sin) }),
          withTiming(6, { duration: 1500, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      )
    );
  }, [floatOffset, icon.delay, opacity, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value + floatOffset.value }],
  }));

  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          left: "50%",
          top: "50%",
          marginLeft: icon.x - icon.size / 2,
          marginTop: icon.y - icon.size / 2,
        },
        animatedStyle,
      ]}
    >
      <Ionicons name={icon.name} size={icon.size} color="rgba(255,255,255,0.4)" />
    </Animated.View>
  );
};

const PulsingDot = ({ index, styles }: { index: number; styles: { dot: ViewStyle; dotActive: ViewStyle; dotInactive: ViewStyle } }) => {
  const scale = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    const baseDelay = 1200 + index * 150;

    opacity.value = withDelay(
      baseDelay,
      withTiming(1, { duration: 300 })
    );
    scale.value = withDelay(
      baseDelay,
      withRepeat(
        withSequence(
          withTiming(1.3, { duration: 400, easing: Easing.out(Easing.quad) }),
          withTiming(0.85, { duration: 400, easing: Easing.in(Easing.quad) }),
          withTiming(1, { duration: 300, easing: Easing.out(Easing.quad) })
        ),
        -1,
        false
      )
    );
  }, [index, opacity, scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View
      style={[
        styles.dot,
        index === 0 ? styles.dotActive : styles.dotInactive,
        animatedStyle,
      ]}
    />
  );
};

export const LoadingScreen = () => {
  const COLORS = useColors();
  const styles = makeStyles(COLORS);
  const { width } = useWindowDimensions();
  const logoScale = useSharedValue(0.3);
  const logoOpacity = useSharedValue(0);
  const logoRotate = useSharedValue(-10);

  const sloganOpacity = useSharedValue(0);
  const sloganTranslateY = useSharedValue(20);

  const glowPulse = useSharedValue(0);

  const shimmerX = useSharedValue(-width);

  useEffect(() => {
    // 1. Logo entrance — spring scale + fade
    logoOpacity.value = withTiming(1, { duration: 500, easing: Easing.out(Easing.quad) });
    logoScale.value = withSpring(1, {
      damping: 10,
      stiffness: 100,
      mass: 0.8,
    });
    logoRotate.value = withSpring(0, {
      damping: 14,
      stiffness: 120,
    });

    // 2. Slogan text slides up and fades in
    sloganOpacity.value = withDelay(
      700,
      withTiming(1, { duration: 500, easing: Easing.out(Easing.quad) })
    );
    sloganTranslateY.value = withDelay(
      700,
      withSpring(0, { damping: 14, stiffness: 100 })
    );

    // 3. Glow pulse around logo
    glowPulse.value = withDelay(
      500,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 1200, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 1200, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      )
    );

    // 4. Shimmer sweep across logo
    shimmerX.value = withDelay(
      300,
      withRepeat(
        withTiming(width, { duration: 2000, easing: Easing.inOut(Easing.quad) }),
        -1,
        false
      )
    );
  }, [glowPulse, logoOpacity, logoRotate, logoScale, shimmerX, sloganOpacity, sloganTranslateY, width]);

  const logoAnimatedStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [
      { scale: logoScale.value },
      { rotate: `${logoRotate.value}deg` },
    ],
  }));

  const glowStyle = useAnimatedStyle(() => {
    const glowScale = interpolate(glowPulse.value, [0, 1], [1, 1.25]);
    const glowOpacity = interpolate(glowPulse.value, [0, 1], [0.15, 0.4]);
    return {
      opacity: glowOpacity,
      transform: [{ scale: glowScale }],
    };
  });

  const sloganStyle = useAnimatedStyle(() => ({
    opacity: sloganOpacity.value,
    transform: [{ translateY: sloganTranslateY.value }],
  }));

  return (
    <View style={styles.container}>
      {/* Ambient background shapes */}
      <View style={styles.bgCircle1} />
      <View style={styles.bgCircle2} />

      {/* Floating marketplace icons */}
      {FLOATING_ICONS.map((icon, i) => (
        <FloatingIcon key={i} icon={icon} />
      ))}

      <View style={styles.content}>
        {/* Pulsing glow behind logo */}
        <Animated.View style={[styles.glow, glowStyle]} />

        {/* Logo with spring entrance */}
        <Animated.View style={[styles.logoContainer, logoAnimatedStyle]}>
          <Image source={bazaarLogo} style={styles.logo} resizeMode="contain" />
        </Animated.View>

        {/* Slogan with slide-up */}
        <Animated.View style={sloganStyle}>
          <Text style={styles.slogan}>Comprá. Vendé. Conectate.</Text>
        </Animated.View>

        {/* Animated pulsing dots */}
        <View style={styles.dots}>
          {[0, 1, 2].map((i) => (
            <PulsingDot key={i} index={i} styles={styles} />
          ))}
        </View>
      </View>

      <Animated.View
        entering={FadeIn.delay(1800).duration(600)}
        style={styles.footer}
      >
        <Text style={styles.version}>v1.0.0</Text>
      </Animated.View>
    </View>
  );
};

const makeStyles = (COLORS: AppColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.primary,
    justifyContent: "space-between",
    overflow: "hidden",
  },
  bgCircle1: {
    position: "absolute",
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: "rgba(255,255,255,0.04)",
    top: -60,
    left: -80,
  },
  bgCircle2: {
    position: "absolute",
    width: 250,
    height: 250,
    borderRadius: 125,
    backgroundColor: "rgba(255,255,255,0.03)",
    bottom: -40,
    right: -60,
  },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  glow: {
    position: "absolute",
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: "rgba(254, 243, 199, 0.2)",
  },
  logoContainer: {
    borderRadius: 24,
    backgroundColor: "#f2980c",
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 12,
  },
  logo: {
    width: 130,
    height: 152,
    borderRadius: 20,
    backgroundColor: "#f2980c",
  },
  slogan: {
    color: "#f9f0e7",
    fontSize: 21,
    fontWeight: "700",
    marginTop: 22,
    letterSpacing: 0.3,
    textShadowColor: "rgba(0,0,0,0.15)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  dots: {
    flexDirection: "row",
    gap: 10,
    marginTop: 40,
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  dotActive: {
    backgroundColor: COLORS.white,
  },
  dotInactive: {
    backgroundColor: "rgba(255, 255, 255, 0.35)",
  },
  footer: {
    alignItems: "center",
    paddingBottom: 20,
  },
  version: {
    color: "rgba(255, 255, 255, 0.3)",
    fontSize: 11,
    fontWeight: "400",
  },
});
