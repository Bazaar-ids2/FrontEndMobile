import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withDelay,
  withSequence,
  Easing,
  FadeIn,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { SHADOWS, AppColors } from '@constants/colors';
import { useColors } from '@context/ThemeContext';
import { SPACING } from '@constants/spacing';

interface ScreenLoaderProps {
  /** Main loading title */
  title?: string;
  /** Subtitle / context text */
  subtitle?: string;
  /** Icon shown in the center (default: storefront) */
  icon?: keyof typeof Ionicons.glyphMap;
  /** Override container background */
  backgroundColor?: string;
  /** Custom container style */
  style?: ViewStyle;
}

/**
 * Premium full-screen loading component.
 * Classic spinner with branded icon, animated dots and fade-in text.
 *
 * @example
 * <ScreenLoader title="Cargando publicación..." subtitle="Obteniendo información del producto" />
 */
export const ScreenLoader: React.FC<ScreenLoaderProps> = ({
  title = 'Cargando...',
  subtitle,
  icon = 'storefront-outline',
  backgroundColor,
  style,
}) => {
  const COLORS = useColors();
  const styles = makeStyles(COLORS);
  // Default to the app screen background so loaders match the rest of the app
  // (in dark mode `primaryContainer` is a warm near-orange that clashed).
  const bg = backgroundColor ?? COLORS.background;
  // Spinner rotation
  const rotation = useSharedValue(0);

  // Animated dots (cascade bounce)
  const dot1 = useSharedValue(0);
  const dot2 = useSharedValue(0);
  const dot3 = useSharedValue(0);

  useEffect(() => {
    // Continuous rotation for the spinner arc
    rotation.value = withRepeat(
      withTiming(360, { duration: 900, easing: Easing.linear }),
      -1,
      false
    );

    // Cascading dots
    const up = { duration: 350, easing: Easing.out(Easing.back(2)) };
    const down = { duration: 350, easing: Easing.in(Easing.ease) };
    const gap = 150; // ms between dots

    dot1.value = withRepeat(
      withSequence(
        withTiming(-7, up),
        withTiming(0, down),
        withDelay(gap * 2 + 200, withTiming(0, { duration: 0 }))
      ),
      -1,
      false
    );
    dot2.value = withDelay(
      gap,
      withRepeat(
        withSequence(
          withTiming(-7, up),
          withTiming(0, down),
          withDelay(gap * 2 + 200 - gap, withTiming(0, { duration: 0 }))
        ),
        -1,
        false
      )
    );
    dot3.value = withDelay(
      gap * 2,
      withRepeat(
        withSequence(
          withTiming(-7, up),
          withTiming(0, down),
          withDelay(200, withTiming(0, { duration: 0 }))
        ),
        -1,
        false
      )
    );
  }, [dot1, dot2, dot3, rotation]);

  const spinnerStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));
  const dot1Style = useAnimatedStyle(() => ({ transform: [{ translateY: dot1.value }] }));
  const dot2Style = useAnimatedStyle(() => ({ transform: [{ translateY: dot2.value }] }));
  const dot3Style = useAnimatedStyle(() => ({ transform: [{ translateY: dot3.value }] }));

  return (
    <View style={[styles.container, { backgroundColor: bg }, style]}>
      {/* Spinner + icon */}
      <View style={styles.spinnerWrap}>
        {/* Rotating arc */}
        <Animated.View style={[styles.spinnerArc, spinnerStyle]} />
        {/* Static icon in center */}
        <View style={styles.iconCenter}>
          <Ionicons name={icon} size={32} color={COLORS.primary} />
        </View>
      </View>

      {/* Text */}
      <Animated.View entering={FadeIn.delay(200).duration(400)} style={styles.textWrap}>
        <Text style={styles.brandTag}>BAZAAR</Text>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </Animated.View>

      {/* Dots */}
      <View style={styles.dotsRow}>
        <Animated.View style={[styles.dot, dot1Style]} />
        <Animated.View style={[styles.dot, styles.dotMid, dot2Style]} />
        <Animated.View style={[styles.dot, dot3Style]} />
      </View>
    </View>
  );
};

const ARC = 72; // spinner diameter

const makeStyles = (COLORS: AppColors) => StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING[5],
    paddingHorizontal: SPACING[8],
  },

  // Spinner
  spinnerWrap: {
    width: ARC,
    height: ARC,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spinnerArc: {
    position: 'absolute',
    width: ARC,
    height: ARC,
    borderRadius: ARC / 2,
    borderWidth: 3,
    borderColor: 'transparent',
    borderTopColor: COLORS.primary,
    borderRightColor: COLORS.primaryLight,
  },
  iconCenter: {
    width: ARC - 16,
    height: ARC - 16,
    borderRadius: (ARC - 16) / 2,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.md,
    shadowColor: COLORS.primary,
    shadowOpacity: 0.14,
  },

  // Text
  textWrap: {
    alignItems: 'center',
    gap: 4,
  },
  brandTag: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 3,
    color: COLORS.primary,
    opacity: 0.6,
    marginBottom: SPACING[1],
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.gray[900],
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.gray[500],
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 2,
  },

  // Dots
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING[2],
    marginTop: SPACING[1],
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
    opacity: 0.85,
  },
  dotMid: {
    width: 9,
    height: 9,
    borderRadius: 5,
    opacity: 1,
  },
});
