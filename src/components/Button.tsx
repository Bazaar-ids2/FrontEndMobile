import React, { useCallback } from 'react';
import {
  TouchableOpacityProps,
  Text,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { AnimatedPressable } from './AnimatedPressable';
import {
  SHADOWS,
  BORDER_RADIUS,
  AppColors,
} from '@/constants/colors';
import { useColors } from '@context/ThemeContext';
import { SPACING, BUTTON_SPACING, ICON_SIZES } from '@/constants/spacing';

export type ButtonVariant = 'solid' | 'outline' | 'ghost' | 'text';
export type ButtonSize = 'sm' | 'md' | 'lg';
export type ButtonColor = 'primary' | 'success' | 'error' | 'warning' | 'info';

interface ButtonProps extends Omit<TouchableOpacityProps, 'style'> {
  /** Text to display */
  text: string;

  /** Visual variant */
  variant?: ButtonVariant;

  /** Button size */
  size?: ButtonSize;

  /** Color semantic */
  color?: ButtonColor;

  /** Show loading spinner */
  loading?: boolean;

  /** Disable button */
  disabled?: boolean;

  /** Stretch to full width */
  fullWidth?: boolean;

  /** Icon name from Ionicons */
  icon?: keyof typeof Ionicons.glyphMap;

  /** Icon position relative to text */
  iconPosition?: 'left' | 'right';

  /** Custom left element */
  leftElement?: React.ReactNode;

  /** Custom right element */
  rightElement?: React.ReactNode;

  /** Custom styles */
  style?: ViewStyle;

  /** Text color override */
  textColor?: string;
}

const getVariantStyles = (
  variant: ButtonVariant,
  color: ButtonColor,
  disabled: boolean,
  COLORS: AppColors,
): {
  bgColor: string;
  textColor: string;
  borderColor: string;
  pressedBgColor: string;
} => {
  const colorMap: Record<ButtonColor, string> = {
    primary: COLORS.primary,
    success: COLORS.success,
    error: COLORS.error,
    warning: COLORS.warning,
    info: COLORS.info,
  };

  const colorValue = colorMap[color];

  if (disabled) {
    return {
      bgColor: COLORS.gray[300],
      textColor: COLORS.gray[500],
      borderColor: COLORS.gray[300],
      pressedBgColor: COLORS.gray[300],
    };
  }

  switch (variant) {
    case 'solid':
      return {
        bgColor: colorValue,
        textColor: COLORS.onPrimary,
        borderColor: colorValue,
        pressedBgColor: colorValue,
      };
    case 'outline':
      return {
        bgColor: COLORS.surface,
        textColor: colorValue,
        borderColor: colorValue,
        pressedBgColor: colorValue === COLORS.primary ? COLORS.primaryContainer : `${colorValue}15`,
      };
    case 'ghost':
      return {
        bgColor: COLORS.transparent,
        textColor: colorValue,
        borderColor: COLORS.transparent,
        pressedBgColor: `${colorValue}15`,
      };
    case 'text':
      return {
        bgColor: COLORS.transparent,
        textColor: colorValue,
        borderColor: COLORS.transparent,
        pressedBgColor: `${colorValue}08`,
      };
  }
};

const getSizeStyles = (
  size: ButtonSize,
): {
  paddingV: number;
  paddingH: number;
  fontSize: number;
  iconSize: number;
} => {
  switch (size) {
    case 'sm':
      return {
        paddingV: BUTTON_SPACING.smPaddingV,
        paddingH: BUTTON_SPACING.smPaddingH,
        fontSize: 12,
        iconSize: ICON_SIZES.sm,
      };
    case 'md':
      return {
        paddingV: BUTTON_SPACING.mdPaddingV,
        paddingH: BUTTON_SPACING.mdPaddingH,
        fontSize: 14,
        iconSize: ICON_SIZES.md,
      };
    case 'lg':
      return {
        paddingV: BUTTON_SPACING.lgPaddingV,
        paddingH: BUTTON_SPACING.lgPaddingH,
        fontSize: 16,
        iconSize: ICON_SIZES.lg,
      };
  }
};

/**
 * Modern, animated button component with multiple variants
 * Ensures visual consistency across the entire app
 *
 * @example
 * <Button text="Guardar" onPress={handleSave} />
 * <Button text="Agregar" variant="outline" color="success" icon="add" onPress={handleAdd} />
 * <Button text="Eliminar" variant="ghost" color="error" loading={isDeleting} onPress={handleDelete} />
 */
export const Button: React.FC<ButtonProps> = ({
  text,
  variant = 'solid',
  size = 'md',
  color = 'primary',
  loading = false,
  disabled = false,
  fullWidth = false,
  icon,
  iconPosition = 'left',
  leftElement,
  rightElement,
  style,
  textColor: customTextColor,
  onPress,
  ...props
}) => {
  const scale = useSharedValue(1);
  const COLORS = useColors();
  const styles = getVariantStyles(variant, color, disabled || loading, COLORS);
  const sizeStyles = getSizeStyles(size);

  const handlePressIn = useCallback(() => {
    if (!disabled && !loading) {
      scale.value = withSpring(0.95, { damping: 20, stiffness: 300 });
    }
  }, [disabled, loading, scale]);

  const handlePressOut = useCallback(() => {
    scale.value = withSpring(1, { damping: 15, stiffness: 200 });
  }, [scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const buttonStyle: ViewStyle = {
    paddingHorizontal: sizeStyles.paddingH * 1.5,
    paddingVertical: sizeStyles.paddingV,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: styles.bgColor,
    borderWidth: variant === 'outline' ? 2 : 0,
    borderColor: styles.borderColor,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: BUTTON_SPACING.iconGap,
    minHeight: size === 'sm' ? 32 : size === 'md' ? 44 : 52,
    ...(variant === 'solid' && !disabled && !loading && SHADOWS.md),
    width: fullWidth ? '100%' : 'auto',
  };

  const textStyle: TextStyle = {
    color: customTextColor || styles.textColor,
    fontSize: sizeStyles.fontSize,
    fontWeight: '600',
  };

  const iconColor = customTextColor || styles.textColor;

  return (
    <Animated.View style={[animatedStyle, style]}>
      <AnimatedPressable
        style={buttonStyle}
        disabled={disabled || loading}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={onPress}
        {...props}
      >
        {leftElement}

        {icon && iconPosition === 'left' && !loading && (
          <Ionicons
            name={icon}
            size={sizeStyles.iconSize}
            color={iconColor}
            style={{ marginRight: SPACING[1] }}
          />
        )}

        {loading ? (
          <ActivityIndicator
            size="small"
            color={iconColor}
            style={{ marginHorizontal: SPACING[1] }}
          />
        ) : (
          <Text style={textStyle}>{text}</Text>
        )}

        {icon && iconPosition === 'right' && !loading && (
          <Ionicons
            name={icon}
            size={sizeStyles.iconSize}
            color={iconColor}
            style={{ marginLeft: SPACING[1] }}
          />
        )}

        {rightElement}
      </AnimatedPressable>
    </Animated.View>
  );
};
