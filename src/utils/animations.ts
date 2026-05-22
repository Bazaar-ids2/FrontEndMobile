/**
 * Animation utilities - Reutilizables en los componentes
 * Centralize animation logic para mantener consistencia
 */

import {
  useSharedValue,
  withSequence,
  withTiming,
  Easing,
  useAnimatedStyle,
  interpolate,
  Extrapolate,
  withRepeat,
} from 'react-native-reanimated';
import { useEffect } from 'react';

/**
 * Hook para shake animation (error feedback)
 * @example
 * const { shakeX, triggerShake } = useShakeAnimation();
 * useAnimatedStyle(() => ({ transform: [{ translateX: shakeX.value }] }))
 */
export const useShakeAnimation = () => {
  const shakeX = useSharedValue(0);

  const triggerShake = () => {
    shakeX.value = withSequence(
      withTiming(-10, {
        duration: 50,
        easing: Easing.bezier(0.45, 0.1, 0.55, 0.9),
      }),
      withTiming(10, {
        duration: 50,
        easing: Easing.bezier(0.45, 0.1, 0.55, 0.9),
      }),
      withTiming(-10, {
        duration: 50,
        easing: Easing.bezier(0.45, 0.1, 0.55, 0.9),
      }),
      withTiming(0, { duration: 50 })
    );
  };

  return { shakeX, triggerShake };
};

/**
 * Hook para shimmer/skeleton loader animation
 * @example
 * const shimmering = useShimmer();
 * useAnimatedStyle(() => ({ opacity: shimmering.value }))
 */
export const useShimmerAnimation = () => {
  const opacity = useSharedValue(0.5);

  useEffect(() => {
    opacity.value = withRepeat(
      withTiming(1, {
        duration: 1000,
        easing: Easing.inOut(Easing.ease),
      }),
      -1,
      true
    );
  }, [opacity]);

  return opacity;
};

/**
 * Hook para bounce animation (success feedback)
 * @example
 * const { bounceScale, triggerBounce } = useBounceAnimation();
 */
export const useBounceAnimation = () => {
  const scale = useSharedValue(0);

  const triggerBounce = () => {
    scale.value = withSequence(
      withTiming(1.2, {
        duration: 200,
        easing: Easing.out(Easing.back(1.2)),
      }),
      withTiming(1, {
        duration: 200,
        easing: Easing.out(Easing.cubic),
      })
    );
  };

  return { scale, triggerBounce };
};

/**
 * Hook para pulse/throb animation
 * @example
 * const pulse = usePulseAnimation();
 */
export const usePulseAnimation = () => {
  const opacity = useSharedValue(1);

  useEffect(() => {
    opacity.value = withRepeat(
      withSequence(
        withTiming(0.7, { duration: 500 }),
        withTiming(1, { duration: 500 })
      ),
      -1
    );
  }, [opacity]);

  return opacity;
};

/**
 * Hook para scale animation
 * @example
 * const { scaleValue, triggerScale } = useScaleAnimation(1.05);
 */
export const useScaleAnimation = (targetScale: number = 1.1) => {
  const scale = useSharedValue(1);

  const triggerScale = () => {
    scale.value = withSequence(
      withTiming(targetScale, { duration: 200 }),
      withTiming(1, { duration: 200 })
    );
  };

  const reset = () => {
    scale.value = 1;
  };

  return { scale, triggerScale, reset };
};

/**
 * Hook para slide animation
 * @example
 * const { slideX, animateTo } = useSlideAnimation();
 */
export const useSlideAnimation = (initialValue: number = 0) => {
  const slideX = useSharedValue(initialValue);

  const animateTo = (value: number, duration: number = 300) => {
    slideX.value = withTiming(value, {
      duration,
      easing: Easing.out(Easing.cubic),
    });
  };

  const reset = () => {
    slideX.value = withTiming(initialValue, {
      duration: 300,
      easing: Easing.out(Easing.cubic),
    });
  };

  return { slideX, animateTo, reset };
};

/**
 * Hook para rotate animation
 * @example
 * const { rotateZ, triggerRotate } = useRotateAnimation();
 */
export const useRotateAnimation = () => {
  const rotate = useSharedValue(0);

  const triggerRotate = (endRotate: number = 360, duration: number = 600) => {
    rotate.value = withTiming(endRotate, {
      duration,
      easing: Easing.linear,
    });
  };

  const startContinuousRotation = () => {
    rotate.value = withRepeat(
      withTiming(360, {
        duration: 2000,
        easing: Easing.linear,
      }),
      -1
    );
  };

  return { rotate, triggerRotate, startContinuousRotation };
};

/**
 * Animation timing presets - keep consistent timing across app
 */
export const ANIMATION_TIMINGS = {
  fast: 150,      // Quick feedback animations
  normal: 300,    // Standard transitions
  slow: 500,      // Loading/attention animation
  slower: 750,    // Emphasis animation
  slowest: 1000,  // Long animations (parallax, large transitions)
} as const;

/**
 * Easing presets - common easing curves
 */
export const EASING_PRESETS = {
  instant: Easing.linear,
  fast: Easing.out(Easing.cubic),
  smooth: Easing.inOut(Easing.cubic),
  spring: Easing.out(Easing.back(1.2)),
  bounce: Easing.out(Easing.bounce),
  elastic: Easing.out(Easing.bezier(0.34, 1.56, 0.64, 1)),
} as const;
