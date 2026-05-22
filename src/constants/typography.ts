/**
 * Typography System - Estilos de texto centralizados
 * Define heading, body, label y other text styles
 */

import { TextStyle } from 'react-native';

/**
 * Font Families
 * Cambiar aquí si se usa una fuente diferente
 */
export const FONTS = {
  default: 'System', // Usa la fuente del sistema (Inter en web simulado)
  mono: 'Menlo',
} as const;

/**
 * Font Weights
 */
export const FONT_WEIGHTS = {
  light: '300',
  normal: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
  heavy: '800',
} as const;

/**
 * Font Sizes
 */
export const FONT_SIZES = {
  xs: 11,    // Extra small (captions)
  sm: 12,    // Small (labels, hints)
  base: 14,  // Base/body text
  md: 16,    // Medium (body emphasis)
  lg: 18,    // Large (subheadings)
  xl: 20,    // Extra large (headings)
  xxl: 24,   // 2XL (page titles)
  xxxl: 28,  // 3XL (hero text)
  display: 32, // Display size
} as const;

/**
 * Line Heights - en pixels (React Native)
 */
export const LINE_HEIGHTS = {
  tight: 18,
  snug: 20,
  normal: 22,
  relaxed: 24,
  loose: 28,
  spacing: 32,
} as const;

/**
 * Letter Spacing
 */
export const LETTER_SPACING = {
  tight: -0.5,
  normal: 0,
  wide: 0.5,
  wider: 1,
  widest: 2,
} as const;

/**
 * Text Styles - Predefinidos para consistencia
 * Usar estos en StyleSheet.create() o como base para variaciones
 */
export const TEXT_STYLES: Record<string, TextStyle> = {
  // Display - Para títulos grandes y hero sections
  displayLarge: {
    fontSize: FONT_SIZES.display,
    fontWeight: FONT_WEIGHTS.bold,
    lineHeight: LINE_HEIGHTS.tight,
  },

  displayMedium: {
    fontSize: FONT_SIZES.xxxl,
    fontWeight: FONT_WEIGHTS.bold,
    lineHeight: LINE_HEIGHTS.tight,
  },

  // Headlines - Para títulos principales
  headlineXL: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: FONT_WEIGHTS.bold,
    lineHeight: LINE_HEIGHTS.snug,
  },

  headlineLarge: {
    fontSize: FONT_SIZES.xl,
    fontWeight: FONT_WEIGHTS.semibold,
    lineHeight: LINE_HEIGHTS.snug,
  },

  headlineMedium: {
    fontSize: FONT_SIZES.lg,
    fontWeight: FONT_WEIGHTS.semibold,
    lineHeight: LINE_HEIGHTS.normal,
  },

  headlineSmall: {
    fontSize: FONT_SIZES.md,
    fontWeight: FONT_WEIGHTS.semibold,
    lineHeight: LINE_HEIGHTS.normal,
  },

  // Titles - Para subtítulos
  titleLarge: {
    fontSize: FONT_SIZES.lg,
    fontWeight: FONT_WEIGHTS.semibold,
    lineHeight: LINE_HEIGHTS.normal,
  },

  titleMedium: {
    fontSize: FONT_SIZES.md,
    fontWeight: FONT_WEIGHTS.semibold,
    lineHeight: LINE_HEIGHTS.normal,
  },

  titleSmall: {
    fontSize: FONT_SIZES.base,
    fontWeight: FONT_WEIGHTS.semibold,
    lineHeight: LINE_HEIGHTS.normal,
  },

  // Body - Para contenido principal
  bodyLarge: {
    fontSize: FONT_SIZES.md,
    fontWeight: FONT_WEIGHTS.normal,
    lineHeight: LINE_HEIGHTS.relaxed,
  },

  bodyMedium: {
    fontSize: FONT_SIZES.base,
    fontWeight: FONT_WEIGHTS.normal,
    lineHeight: LINE_HEIGHTS.relaxed,
  },

  bodySmall: {
    fontSize: FONT_SIZES.sm,
    fontWeight: FONT_WEIGHTS.normal,
    lineHeight: LINE_HEIGHTS.normal,
  },

  // Labels - Para inputs, buttons, tags
  labelLarge: {
    fontSize: FONT_SIZES.sm,
    fontWeight: FONT_WEIGHTS.semibold,
    lineHeight: LINE_HEIGHTS.snug,
    letterSpacing: LETTER_SPACING.wide,
  },

  labelMedium: {
    fontSize: FONT_SIZES.xs,
    fontWeight: FONT_WEIGHTS.semibold,
    lineHeight: LINE_HEIGHTS.snug,
    letterSpacing: LETTER_SPACING.wide,
  },

  labelSmall: {
    fontSize: FONT_SIZES.xs,
    fontWeight: FONT_WEIGHTS.medium,
    lineHeight: LINE_HEIGHTS.snug,
  },

  // Button text
  buttonText: {
    fontSize: FONT_SIZES.base,
    fontWeight: FONT_WEIGHTS.semibold,
    lineHeight: LINE_HEIGHTS.snug,
  },

  buttonSmall: {
    fontSize: FONT_SIZES.sm,
    fontWeight: FONT_WEIGHTS.semibold,
    lineHeight: LINE_HEIGHTS.snug,
  },

  // Helper/Caption text
  caption: {
    fontSize: FONT_SIZES.xs,
    fontWeight: FONT_WEIGHTS.normal,
    lineHeight: LINE_HEIGHTS.snug,
  },

  captionMedium: {
    fontSize: FONT_SIZES.sm,
    fontWeight: FONT_WEIGHTS.normal,
    lineHeight: LINE_HEIGHTS.normal,
  },

  // Error/Helper text
  hint: {
    fontSize: FONT_SIZES.xs,
    fontWeight: FONT_WEIGHTS.normal,
    lineHeight: LINE_HEIGHTS.snug,
  },

  errorText: {
    fontSize: FONT_SIZES.xs,
    fontWeight: FONT_WEIGHTS.medium,
    lineHeight: LINE_HEIGHTS.snug,
  },

  // Special - Monospace para códigos
  code: {
    fontSize: FONT_SIZES.sm,
    fontFamily: FONTS.mono,
    fontWeight: FONT_WEIGHTS.normal,
    lineHeight: LINE_HEIGHTS.snug,
  },

  codeSmall: {
    fontSize: FONT_SIZES.xs,
    fontFamily: FONTS.mono,
    fontWeight: FONT_WEIGHTS.normal,
    lineHeight: LINE_HEIGHTS.snug,
  },
} as const;

/**
 * Convenience function to create a text style with custom color
 */
export function createTextStyle(
  variant: keyof typeof TEXT_STYLES,
  color: string,
): TextStyle {
  return {
    ...TEXT_STYLES[variant],
    color,
  };
}

/**
 * Quick access to common text combinations
 */
export const QUICK_TEXT = {
  h1: { ...TEXT_STYLES.headlineXL },
  h2: { ...TEXT_STYLES.headlineLarge },
  h3: { ...TEXT_STYLES.headlineMedium },
  h4: { ...TEXT_STYLES.headlineSmall },
  body: { ...TEXT_STYLES.bodyMedium },
  bodySmall: { ...TEXT_STYLES.bodySmall },
  button: { ...TEXT_STYLES.buttonText },
  label: { ...TEXT_STYLES.labelMedium },
  caption: { ...TEXT_STYLES.caption },
  error: { ...TEXT_STYLES.errorText },
} as const;
