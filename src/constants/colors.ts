/**
 * Color System - Paleta centralizada
 * Todos los colores deben venir de aquí para asegurar consistencia
 */

export const COLORS = {
  // Primary Brand Colors
  primary: '#c2410c',
  primaryLight: '#ea580c',
  primaryLighter: '#f97316',
  primaryDark: '#7c2d0f',
  primaryDarker: '#5a1f09',
  primaryContainer: '#fef3c7',
  onPrimary: '#ffffff',

  // Status Colors
  success: '#16a34a',
  successLight: '#86efac',
  successLighter: '#bbf7d0',
  successDark: '#15803d',

  error: '#dc2626',
  errorLight: '#fca5a5',
  errorLighter: '#fee2e2',
  errorDark: '#b91c1c',

  warning: '#f97316',
  warningLight: '#fed7aa',
  warningLighter: '#ffedd5',
  warningDark: '#d97706',

  info: '#0369a1',
  infoLight: '#7dd3fc',
  infoLighter: '#cffafe',
  infoDark: '#0c4a6e',

  // Neutral Grays (from light to dark)
  gray: {
    50: '#f9fafb',
    100: '#f3f4f6',
    150: '#ececf1', // Subtle divider
    200: '#e5e7eb',
    300: '#d1d5db',
    400: '#9ca3af',
    500: '#6b7280',
    600: '#4b5563',
    700: '#374151',
    800: '#1f2937',
    900: '#111827',
  },

  // Semantic Colors
  surface: '#ffffff',
  surfaceVariant: '#f3f4f6',
  outline: '#d1d5db',
  outlineVariant: '#e5e7eb',
  scrim: 'rgba(0, 0, 0, 0.32)',
  inverseSurface: '#1f2937',
  inverseOnSurface: '#f3f4f6',

  // Semantic - Text
  textPrimary: '#111827',
  textSecondary: '#6b7280',
  textTertiary: '#9ca3af',
  textDisabled: '#d1d5db',
  textInverse: '#ffffff',

  // Special
  white: '#ffffff',
  black: '#000000',
  transparent: 'rgba(0, 0, 0, 0)',
} as const;

/**
 * Shadow System - Elevations predefinidas
 * Usar estas en lugar de hardcodear sombras
 */
export const SHADOWS = {
  // Subtle shadow
  xs: {
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 1,
    elevation: 1,
  },

  // Light shadow
  sm: {
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },

  // Medium shadow
  md: {
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
  },

  // Strong shadow
  lg: {
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },

  // Heavy shadow (use sparingly)
  xl: {
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 16,
  },
} as const;

/**
 * Border Radius System
 * Usar para mantener esquinas consistentes
 */
export const BORDER_RADIUS = {
  xs: 2,    // Muy pequeño (inputs, chips)
  sm: 4,    // Pequeño
  md: 8,    // Medio (default para la mayoría)
  lg: 12,   // Grande (cards)
  xl: 16,   // Extra grande
  xxl: 20,  // Jumbo
  full: 9999, // Circular
} as const;

/**
 * Opacity/Alpha - Para transparencias consistentes
 */
export const OPACITY = {
  disabled: 0.5,
  hover: 0.8,
  focus: 0.9,
  active: 1,
  overlay: 0.32,
  divider: 0.12,
} as const;

/**
 * Color Aliases - Nombres semánticos para estados comunes
 */
export const COLOR_STATES = {
  // Button states
  buttonPrimaryPressed: COLORS.primaryDark,
  buttonPrimaryDisabled: COLORS.gray[300],
  buttonOutlinePressed: COLORS.primaryLighter,

  // Input states
  inputFocusBorder: COLORS.primary,
  inputErrorBorder: COLORS.error,
  inputDisabledBg: COLORS.gray[100],
  inputPlaceholder: COLORS.gray[400],

  // Interactive
  pressedBg: COLORS.gray[100],
  hoverBg: COLORS.gray[50],
  disabledText: COLORS.gray[400],

  // System
  divider: COLORS.gray[200],
  border: COLORS.gray[300],
  backdrop: 'rgba(0, 0, 0, 0.32)',
} as const;
