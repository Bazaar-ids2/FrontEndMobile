import React, { useCallback } from 'react';
import {
  TouchableOpacity,
  TouchableOpacityProps,
  View,
  Text,
  ViewStyle,
  TextStyle,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { BORDER_RADIUS } from '@/constants/colors';
import { useColors } from '@context/ThemeContext';
import { SPACING, ICON_SIZES } from '@/constants/spacing';
import { FONT_SIZES, FONT_WEIGHTS } from '@/constants/typography';

interface ChipProps extends Omit<TouchableOpacityProps, 'style'> {
  /** Label text */
  label: string;

  /** Whether chip is selected/active */
  selected?: boolean;

  /** Icon on left side */
  icon?: keyof typeof Ionicons.glyphMap;

  /** Icon on left side replacement */
  avatar?: React.ReactNode;

  /** Close/delete icon on right */
  onClose?: () => void;

  /** Custom container style */
  style?: ViewStyle;

  /** Callback when chip is pressed */
  onPress?: () => void;
}

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

/**
 * Chip component for filters, selections, and tags
 * Supports selected state, icons, and close button
 *
 * @example
 * <Chip label="Electronics" selected onPress={handleSelect} />
 * <Chip label="Price: High" icon="filter" onClose={handleRemove} />
 */
export const Chip: React.FC<ChipProps> = ({
  label,
  selected = false,
  icon,
  avatar,
  onClose,
  style,
  onPress,
  ...props
}) => {
  const COLORS = useColors();
  const scale = useSharedValue(1);

  const handlePressIn = useCallback(() => {
    scale.value = withSpring(0.95, { damping: 20, stiffness: 300 });
  }, [scale]);

  const handlePressOut = useCallback(() => {
    scale.value = withSpring(1, { damping: 15, stiffness: 200 });
  }, [scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const containerStyle: ViewStyle = {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING[2],
    paddingHorizontal: SPACING[3],
    paddingVertical: SPACING[2],
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: selected ? COLORS.primary : COLORS.gray[200],
    borderWidth: selected ? 0 : 1,
    borderColor: selected ? COLORS.primary : COLORS.gray[300],
  };

  const textStyle: TextStyle = {
    color: selected ? COLORS.white : COLORS.gray[700],
    fontSize: FONT_SIZES.sm,
    fontWeight: FONT_WEIGHTS.medium,
  };

  const iconColor = selected ? COLORS.white : COLORS.gray[600];

  return (
    <AnimatedTouchable
      style={[animatedStyle, containerStyle, style]}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={onPress}
      activeOpacity={0.8}
      {...props}
    >
      {avatar && <View>{avatar}</View>}

      {icon && !avatar && (
        <Ionicons name={icon} size={ICON_SIZES.sm} color={iconColor} />
      )}

      <Text style={textStyle}>{label}</Text>

      {onClose && (
        <TouchableOpacity onPress={onClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons
            name="close"
            size={ICON_SIZES.xs}
            color={iconColor}
          />
        </TouchableOpacity>
      )}
    </AnimatedTouchable>
  );
};
