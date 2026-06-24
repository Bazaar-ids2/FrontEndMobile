import React, { useEffect, useRef } from 'react';
import { StyleProp, TextStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withSpring,
} from 'react-native-reanimated';

interface AnimatedCountProps {
  /** The value to display; a little pop plays whenever it changes */
  value: number | string;
  style?: StyleProp<TextStyle>;
}

/**
 * Text that gives a small spring "pop" each time its value changes.
 * Perfect for quantity steppers and counters so taps feel responsive.
 */
export const AnimatedCount: React.FC<AnimatedCountProps> = ({ value, style }) => {
  const scale = useSharedValue(1);
  const prev = useRef(value);

  useEffect(() => {
    if (prev.current !== value) {
      scale.value = withSequence(
        withSpring(1.28, { damping: 6, stiffness: 320 }),
        withSpring(1, { damping: 12, stiffness: 220 })
      );
      prev.current = value;
    }
  }, [value, scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return <Animated.Text style={[style, animatedStyle]}>{value}</Animated.Text>;
};
