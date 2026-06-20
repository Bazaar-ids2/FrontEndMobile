import React, { useEffect, useRef } from 'react';
import {
  Pressable,
  View,
  StyleProp,
  ViewStyle,
  GestureResponderEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence,
  withTiming,
  Easing,
  interpolate,
} from 'react-native-reanimated';
import { useColors } from '@context/ThemeContext';

interface AnimatedHeartProps {
  /** Whether the item is currently favorited */
  active: boolean;
  /** Tap handler (toggles favorite) */
  onPress?: (e: GestureResponderEvent) => void;
  /** Icon size */
  size?: number;
  /** Style for the pressable wrapper (e.g. the circular button) */
  style?: StyleProp<ViewStyle>;
  /** Color when active (default: error/red) */
  activeColor?: string;
  /** Color when inactive */
  inactiveColor?: string;
  /** Accessibility label */
  accessibilityLabel?: string;
  disabled?: boolean;
}

/**
 * A favorite (heart) toggle with a tactile, satisfying animation:
 * - The heart springs with a slight overshoot the moment it becomes active.
 * - A ring pulse radiates out and fades, giving a "like" burst feel.
 *
 * Drop-in for the typical `<TouchableOpacity><Ionicons heart/></TouchableOpacity>`
 * pattern so favorites feel consistent and premium across the app.
 */
export const AnimatedHeart: React.FC<AnimatedHeartProps> = ({
  active,
  onPress,
  size = 22,
  style,
  activeColor,
  inactiveColor,
  accessibilityLabel,
  disabled,
}) => {
  const COLORS = useColors();
  const scale = useSharedValue(1);
  const ring = useSharedValue(0);
  const prevActive = useRef(active);

  useEffect(() => {
    // Only celebrate the transition into "favorited".
    if (active && !prevActive.current) {
      scale.value = withSequence(
        withSpring(1.35, { damping: 5, stiffness: 320 }),
        withSpring(1, { damping: 11, stiffness: 220 })
      );
      ring.value = 0;
      ring.value = withTiming(1, { duration: 480, easing: Easing.out(Easing.quad) });
    } else if (!active && prevActive.current) {
      // Subtle acknowledgement when removing.
      scale.value = withSequence(
        withTiming(0.85, { duration: 90 }),
        withSpring(1, { damping: 12, stiffness: 220 })
      );
    }
    prevActive.current = active;
  }, [active, scale, ring]);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const ringStyle = useAnimatedStyle(() => ({
    opacity: interpolate(ring.value, [0, 0.15, 1], [0, 0.5, 0], 'clamp'),
    transform: [{ scale: interpolate(ring.value, [0, 1], [0.4, 1.9], 'clamp') }],
  }));

  const resolvedActive = activeColor ?? COLORS.error;
  const resolvedInactive = inactiveColor ?? COLORS.gray[700];
  const ringSize = size * 1.5;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={style}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      accessibilityLabel={accessibilityLabel ?? (active ? 'Quitar de favoritos' : 'Agregar a favoritos')}
      hitSlop={8}
    >
      <View style={{ alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: 'absolute',
              width: ringSize,
              height: ringSize,
              borderRadius: ringSize / 2,
              borderWidth: 2,
              borderColor: resolvedActive,
            },
            ringStyle,
          ]}
        />
        <Animated.View style={iconStyle}>
          <Ionicons
            name={active ? 'heart' : 'heart-outline'}
            size={size}
            color={active ? resolvedActive : resolvedInactive}
          />
        </Animated.View>
      </View>
    </Pressable>
  );
};
