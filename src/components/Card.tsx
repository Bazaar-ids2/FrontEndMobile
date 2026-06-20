import React from 'react';
import {
  View,
  ViewStyle,
  StyleProp,
  TouchableOpacityProps,
} from 'react-native';
import { AnimatedPressable } from './AnimatedPressable';
import {
  SHADOWS,
  BORDER_RADIUS,
} from '@/constants/colors';
import { useColors } from '@context/ThemeContext';
import { SPACING } from '@/constants/spacing';

export type CardVariant = 'elevated' | 'filled' | 'outlined';

interface CardProps {
  /** Card content */
  children: React.ReactNode;

  /** Visual style variant */
  variant?: CardVariant;

  /** Make card pressable/interactive */
  pressable?: boolean;

  /** Callback when card is pressed */
  onPress?: () => void;

  /** Custom container styles */
  style?: StyleProp<ViewStyle>;

  /** Padding inside the card */
  padding?: number;

  /** Accessible role */
  accessibilityRole?: 'button' | 'menuitem' | 'tab';

  /** Accessible label for screen readers */
  accessibilityLabel?: string;

  /** Accessibility hint */
  accessibilityHint?: string;
}

/**
 * Reusable card component with consistent styling
 * Used for product cards, order cards, and other container elements
 *
 * @example
 * <Card variant="elevated" pressable onPress={handlePress}>
 *   <Text>Card content</Text>
 * </Card>
 */
export const Card: React.FC<CardProps> = ({
  children,
  variant = 'elevated',
  pressable = false,
  onPress,
  style,
  padding = SPACING[4],
  accessibilityRole = 'button',
  accessibilityLabel,
  accessibilityHint,
  ...props
}) => {
  const COLORS = useColors();
  const cardStyle: ViewStyle = {
    borderRadius: BORDER_RADIUS.lg,
    padding,
    backgroundColor:
      variant === 'filled' ? COLORS.gray[100] :
      variant === 'outlined' ? COLORS.surface :
      COLORS.surface,
    borderWidth: variant === 'outlined' ? 1 : 0,
    borderColor: variant === 'outlined' ? COLORS.outline : 'transparent',
    ...(variant === 'elevated' && SHADOWS.md),
    overflow: 'hidden',
  };

  if (pressable) {
    return (
      <AnimatedPressable
        onPress={onPress}
        style={[cardStyle, style]}
        accessibilityRole={accessibilityRole}
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        {...(props as TouchableOpacityProps)}
      >
        {children}
      </AnimatedPressable>
    );
  }

  return <View style={[cardStyle, style]}>{children}</View>;
};

/**
 * Skeleton card for loading states
 */
export const CardSkeleton: React.FC<{ height?: number }> = ({ height = 200 }) => {
  const COLORS = useColors();
  return (
    <View
      style={{
        borderRadius: BORDER_RADIUS.lg,
        padding: SPACING[4],
        backgroundColor: COLORS.gray[200],
        height,
        ...SHADOWS.sm,
      }}
    />
  );
};
