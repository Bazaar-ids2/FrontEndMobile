/**
 * Color System - Paleta centralizada (con soporte para tema claro/oscuro)
 *
 * Todos los colores deben venir de aquí para asegurar consistencia.
 *
 * Cómo funciona el theming:
 * - `lightColors` y `darkColors` tienen EXACTAMENTE la misma forma.
 * - `COLORS` se mantiene exportado (= tema claro) para compatibilidad con el
 *   código que aún importa la paleta de forma estática. Las pantallas/componentes
 *   que quieran reaccionar al tema deben usar `useColors()` del ThemeContext.
 * - `getColors(scheme)` devuelve la paleta correspondiente.
 *
 * Decisión de diseño para el modo oscuro:
 * - El naranja de marca (`primary`) se mantiene en ambos temas.
 * - La escala de grises se INVIERTE en oscuro: así el código que usa `gray[900]`
 *   para texto y `gray[100]` para fondos suaves se adapta casi sin cambios.
 * - `white`/`black` se mantienen literales (para texto sobre colores). Para
 *   superficies se debe usar `surface`/`surfaceVariant`.
 */

const lightColors = {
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
  background: '#fef3c7', // App screen background (warm cream)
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
};

/** Forma de la paleta de colores (compartida por light y dark). */
export type AppColors = typeof lightColors;

/**
 * Paleta oscura. Misma forma que `lightColors`.
 * Tonos neutros cálidos para combinar con el naranja de marca.
 */
const darkColors: AppColors = {
  // Primary Brand Colors (la marca se mantiene; el container se oscurece)
  primary: '#f97316', // un poco más brillante para destacar sobre fondo oscuro
  primaryLight: '#fb923c',
  primaryLighter: '#fdba74',
  primaryDark: '#ea580c',
  primaryDarker: '#c2410c',
  primaryContainer: '#2e2114', // cream oscuro
  onPrimary: '#ffffff',

  // Status Colors — "Lighter/Light" pasan a fondos oscuros y "Dark" a textos claros
  success: '#4ade80',
  successLight: '#166534',
  successLighter: '#14532d',
  successDark: '#86efac',

  error: '#f87171',
  errorLight: '#7f1d1d',
  errorLighter: '#450a0a',
  errorDark: '#fca5a5',

  warning: '#fb923c',
  warningLight: '#7c2d12',
  warningLighter: '#431407',
  warningDark: '#fdba74',

  info: '#38bdf8',
  infoLight: '#075985',
  infoLighter: '#083344',
  infoDark: '#7dd3fc',

  // Neutral Grays — INVERTIDOS (50 = más oscuro, 900 = más claro), tono cálido
  gray: {
    50: '#1a1714',
    100: '#211d18',
    150: '#262119',
    200: '#2c2720',
    300: '#3a342c',
    400: '#8a8678',
    500: '#a8a294',
    600: '#bdb7a9',
    700: '#d2ccbe',
    800: '#e6e1d5',
    900: '#f5f1e8',
  },

  // Semantic Colors
  background: '#15120d', // App screen background (warm near-black)
  surface: '#1f1b16',
  surfaceVariant: '#2a251e',
  outline: '#3a342c',
  outlineVariant: '#2c2720',
  scrim: 'rgba(0, 0, 0, 0.6)',
  inverseSurface: '#f5f1e8',
  inverseOnSurface: '#1f2937',

  // Semantic - Text
  textPrimary: '#f5f1e8',
  textSecondary: '#b0a99b',
  textTertiary: '#8c8475',
  textDisabled: '#5c564c',
  textInverse: '#1c1917',

  // Special (literales: se mantienen)
  white: '#ffffff',
  black: '#000000',
  transparent: 'rgba(0, 0, 0, 0)',
};

export type ColorSchemeName = 'light' | 'dark';

/** Devuelve la paleta para un esquema dado. */
export const getColors = (scheme: ColorSchemeName): AppColors =>
  scheme === 'dark' ? darkColors : lightColors;

/**
 * Pares de color (fondo + texto) theme-aware para badges/píldoras de estado.
 *
 * Resuelve el problema de los "status config" que hardcodeaban tintes claros
 * (p. ej. `bg: '#f0fdf4'`) y quedaban iluminados sobre fondos oscuros.
 *
 * - En claro: fondo suave + texto saturado oscuro.
 * - En oscuro: fondo profundo + texto claro.
 *
 * Uso: `const status = getStatusColors(COLORS); status.success.bg / .fg`.
 */
export const getStatusColors = (c: AppColors) => ({
  warning: { bg: c.warningLighter, fg: c.warningDark },
  success: { bg: c.successLighter, fg: c.successDark },
  error: { bg: c.errorLighter, fg: c.errorDark },
  info: { bg: c.infoLighter, fg: c.infoDark },
  primary: { bg: c.primaryContainer, fg: c.primary },
  neutral: { bg: c.gray[100], fg: c.gray[600] },
});

export type StatusColorKind = keyof ReturnType<typeof getStatusColors>;

/**
 * Compatibilidad hacia atrás: `COLORS` sigue disponible como import estático
 * (equivale al tema claro). El código nuevo debería preferir `useColors()`.
 */
export const COLORS = lightColors;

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
