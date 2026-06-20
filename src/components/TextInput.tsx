import React, { useState, useCallback } from 'react';
import {
  TextInput as RNTextInput,
  TextInputProps,
  View,
  Text,
  ViewStyle,
  TextStyle,
  TouchableOpacity,
  NativeSyntheticEvent,
  TargetedEvent,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing as ReanimatedEasing,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { BORDER_RADIUS } from '@/constants/colors';
import { useColors } from '@context/ThemeContext';
import {
  SPACING,
  INPUT_SPACING,
  ICON_SIZES,
} from '@/constants/spacing';
import {
  FONT_SIZES,
  FONT_WEIGHTS,
} from '@/constants/typography';

interface CustomTextInputProps extends TextInputProps {
  /** Label text above input */
  label?: string;

  /** Error message to display */
  error?: string | boolean;

  /** Helper text below input */
  helperText?: string;

  /** Icon on the left */
  icon?: keyof typeof Ionicons.glyphMap;

  /** Icon on the right side */
  rightIcon?: keyof typeof Ionicons.glyphMap;

  /** Callback when right icon is pressed */
  onRightIconPress?: () => void;

  /** Visual variant */
  variant?: 'default' | 'filled';

  /** Mark field as required (shows * in label) */
  required?: boolean;

  /** Container style override */
  containerStyle?: ViewStyle;
}

/**
 * Modern TextInput component with validation feedback, animations,
 * and consistent styling across the app
 *
 * @example
 * <TextInput
 *   label="Email"
 *   icon="mail-outline"
 *   error={emailError}
 *   placeholder="tu@email.com"
 * />
 */
export const TextInput: React.FC<CustomTextInputProps> = ({
  label,
  error,
  helperText,
  icon,
  rightIcon,
  onRightIconPress,
  variant = 'default',
  required = false,
  value,
  onFocus,
  onBlur,
  editable = true,
  secureTextEntry = false,
  containerStyle,
  placeholderTextColor,
  style,
  ...props
}) => {
  const COLORS = useColors();
  const [isFocused, setIsFocused] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  // Animations
  const borderColor = useSharedValue(0);
  const labelScale = useSharedValue(value ? 1 : 0);
  const errorShake = useSharedValue(0);

  const handleFocus = useCallback(
    (e: NativeSyntheticEvent<TargetedEvent>) => {
      setIsFocused(true);
      borderColor.value = withTiming(1, {
        duration: 200,
        easing: ReanimatedEasing.ease,
      });
      labelScale.value = withTiming(1, { duration: 200 });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      onFocus?.(e as any);
    },
    [borderColor, labelScale, onFocus]
  );

  const handleBlur = useCallback(
    (e: NativeSyntheticEvent<TargetedEvent>) => {
      if (!value) {
        setIsFocused(false);
        borderColor.value = withTiming(0, { duration: 200 });
        labelScale.value = withTiming(0, { duration: 200 });
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      onBlur?.(e as any);
    },
    [value, borderColor, labelScale, onBlur]
  );

  // Shake animation when error
  React.useEffect(() => {
    if (error) {
      errorShake.value = withTiming(1, { duration: 100 });
      setTimeout(() => {
        errorShake.value = withTiming(0, { duration: 150 });
      }, 100);
    }
  }, [error, errorShake]);

  const animatedBorderStyle = useAnimatedStyle(() => {
    const finalBorderColor = borderColor.value
      ? COLORS.primary
      : error
        ? COLORS.error
        : isFocused
          ? COLORS.primary
          : COLORS.outline;

    return {
      borderColor: finalBorderColor,
    };
  });

  const animatedShakeStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX: errorShake.value * 5,
      },
    ],
  }));

  const containerInnerStyle: ViewStyle = {
    marginBottom: SPACING[4],
  };

  const inputContainerStyle: ViewStyle = {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: error ? COLORS.error : COLORS.outline,
    backgroundColor:
      variant === 'filled' ? COLORS.gray[100] : COLORS.surface,
    paddingHorizontal: INPUT_SPACING.paddingH,
    paddingVertical: INPUT_SPACING.paddingV,
    gap: SPACING[2],
    opacity: editable ? 1 : 0.6,
  };

  const labelStyle: TextStyle = {
    fontSize: FONT_SIZES.sm,
    fontWeight: FONT_WEIGHTS.semibold,
    color: error ? COLORS.error : isFocused ? COLORS.primary : COLORS.gray[700],
    marginBottom: SPACING[1],
  };

  const helperTextStyle: TextStyle = {
    fontSize: FONT_SIZES.xs,
    marginTop: SPACING[1],
    fontWeight: FONT_WEIGHTS.normal,
  };

  const isPassword = secureTextEntry;

  return (
    <View style={[containerInnerStyle, containerStyle]}>
      {label && (
        <Text style={labelStyle}>
          {label}
          {required && <Text style={{ color: COLORS.error }}> *</Text>}
        </Text>
      )}

      <Animated.View style={[inputContainerStyle, animatedBorderStyle, animatedShakeStyle]}>
        {icon && (
          <Ionicons
            name={icon}
            size={ICON_SIZES.sm}
            color={
              isFocused ? COLORS.primary : error ? COLORS.error : COLORS.gray[500]
            }
          />
        )}

        <RNTextInput
          {...props}
          value={value}
          onFocus={handleFocus}
          onBlur={handleBlur}
          secureTextEntry={isPassword && !isPasswordVisible}
          editable={editable}
          placeholderTextColor={placeholderTextColor || COLORS.gray[400]}
          style={[
            {
              flex: 1,
              color: COLORS.textPrimary,
              fontSize: FONT_SIZES.base,
              padding: 0,
              fontWeight: FONT_WEIGHTS.normal,
            },
            style,
          ]}
        />

        {isPassword && (
          <TouchableOpacity
            onPress={() => setIsPasswordVisible(!isPasswordVisible)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons
              name={isPasswordVisible ? 'eye-outline' : 'eye-off-outline'}
              size={ICON_SIZES.sm}
              color={COLORS.gray[500]}
            />
          </TouchableOpacity>
        )}

        {rightIcon && !isPassword && (
          <TouchableOpacity
            onPress={onRightIconPress}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons
              name={rightIcon}
              size={ICON_SIZES.sm}
              color={error ? COLORS.error : COLORS.gray[500]}
            />
          </TouchableOpacity>
        )}
      </Animated.View>

      {error && typeof error === 'string' && (
        <Text style={[helperTextStyle, { color: COLORS.error }]}>
          {error}
        </Text>
      )}

      {helperText && !error && (
        <Text style={[helperTextStyle, { color: COLORS.gray[500] }]}>
          {helperText}
        </Text>
      )}
    </View>
  );
};
