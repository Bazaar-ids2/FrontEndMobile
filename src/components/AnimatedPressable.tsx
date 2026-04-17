import { useCallback } from "react";
import {
  TouchableOpacity,
  type TouchableOpacityProps,
} from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from "react-native-reanimated";

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

interface AnimatedPressableProps extends TouchableOpacityProps {
  /** Scale factor when pressed (default 0.96) */
  scaleDown?: number;
}

/**
 * A drop-in replacement for TouchableOpacity that adds a satisfying
 * spring scale-down animation on press.
 */
export const AnimatedPressable = ({
  scaleDown = 0.96,
  onPressIn,
  onPressOut,
  style,
  children,
  ...rest
}: AnimatedPressableProps) => {
  const scale = useSharedValue(1);

  const handlePressIn = useCallback(
    (e: any) => {
      scale.value = withSpring(scaleDown, { damping: 15, stiffness: 300 });
      onPressIn?.(e);
    },
    [scaleDown, onPressIn]
  );

  const handlePressOut = useCallback(
    (e: any) => {
      scale.value = withSpring(1, { damping: 10, stiffness: 200 });
      onPressOut?.(e);
    },
    [onPressOut]
  );

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedTouchable
      activeOpacity={0.85}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[animatedStyle, style]}
      {...rest}
    >
      {children}
    </AnimatedTouchable>
  );
};
