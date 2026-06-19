import React from 'react';
import { View, Text, ViewStyle, TextStyle } from 'react-native';
import { BORDER_RADIUS, AppColors } from '@/constants/colors';
import { useColors } from '@context/ThemeContext';
import { SPACING } from '@/constants/spacing';
import { FONT_SIZES, FONT_WEIGHTS } from '@/constants/typography';
import { Ionicons } from '@expo/vector-icons';

export type BadgeVariant = 'success' | 'error' | 'warning' | 'info' | 'default' | 'filled';
export type BadgeSize = 'sm' | 'md' | 'lg';

interface BadgeProps {
  /** Text to display in badge */
  label: string;

  /** Visual variant / color */
  variant?: BadgeVariant;

  /** Size of badge */
  size?: BadgeSize;

  /** Optional icon */
  icon?: keyof typeof Ionicons.glyphMap;

  /** Custom background color override */
  backgroundColor?: string;

  /** Custom text color override */
  textColor?: string;

  /** Custom container style */
  style?: ViewStyle;
}

const getVariantColors = (
  variant: BadgeVariant,
  COLORS: AppColors,
): { bgColor: string; textColor: string } => {
  switch (variant) {
    case 'success':
      return { bgColor: COLORS.successLight, textColor: COLORS.successDark };
    case 'error':
      return { bgColor: COLORS.errorLight, textColor: COLORS.errorDark };
    case 'warning':
      return { bgColor: COLORS.warningLight, textColor: COLORS.warningDark };
    case 'info':
      return { bgColor: COLORS.infoLight, textColor: COLORS.infoDark };
    case 'filled':
      return { bgColor: COLORS.gray[200], textColor: COLORS.gray[700] };
    default:
      return { bgColor: COLORS.gray[200], textColor: COLORS.gray[700] };
  }
};

const getSizeStyles = (
  size: BadgeSize,
): {
  padding: number;
  fontSize: number;
  gap: number;
  iconSize: number;
} => {
  switch (size) {
    case 'sm':
      return {
        padding: SPACING[1],
        fontSize: FONT_SIZES.xs,
        gap: SPACING[1],
        iconSize: 12,
      };
    case 'md':
      return {
        padding: SPACING[2],
        fontSize: FONT_SIZES.sm,
        gap: SPACING[1],
        iconSize: 14,
      };
    case 'lg':
      return {
        padding: SPACING[3],
        fontSize: FONT_SIZES.base,
        gap: SPACING[2],
        iconSize: 16,
      };
  }
};

/**
 * Badge component for displaying status labels and tags
 * Used for success, error, warning, info indicators
 *
 * @example
 * <Badge label="En stock" variant="success" />
 * <Badge label="Error" variant="error" icon="alert-circle" />
 */
export const Badge: React.FC<BadgeProps> = ({
  label,
  variant = 'default',
  size = 'md',
  icon,
  backgroundColor,
  textColor,
  style,
}) => {
  const COLORS = useColors();
  const colors = getVariantColors(variant, COLORS);
  const bgColor = backgroundColor ?? colors.bgColor;
  const fgColor = textColor ?? colors.textColor;
  const sizes = getSizeStyles(size);

  const containerStyle: ViewStyle = {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sizes.gap,
    backgroundColor: bgColor,
    paddingHorizontal: sizes.padding * 2,
    paddingVertical: sizes.padding,
    borderRadius: BORDER_RADIUS.full,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  };

  const textStyle: TextStyle = {
    color: fgColor,
    fontSize: sizes.fontSize,
    fontWeight: FONT_WEIGHTS.semibold,
  };

  return (
    <View style={[containerStyle, style]}>
      {icon && (
        <Ionicons
          name={icon}
          size={sizes.iconSize}
          color={fgColor}
        />
      )}
      <Text style={textStyle}>{label}</Text>
    </View>
  );
};
