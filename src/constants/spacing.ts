/**
 * Spacing System - Base 4px grid
 * Usar estos valores en lugar de hardcodear spacing
 */

export const SPACING = {
  // Base units (4px grid)
  0: 0,
  1: 4,   // Micro spacing
  2: 8,   // Extra small
  3: 12,  // Small
  4: 16,  // Standard
  5: 20,  // Medium
  6: 24,  // Large
  7: 28,  // Extra large
  8: 32,  // Jumbo
  9: 36,  // Huge
  10: 40, // Massive
  12: 48, // Extra massive
  16: 64, // Page level
} as const;

/**
 * Common spacing combinations for predictable layouts
 */
export const SPACING_PRESETS = {
  // Container paddings
  containerPaddingH: SPACING[4],     // 16px horizontal
  containerPaddingV: SPACING[4],     // 16px vertical
  containerPaddingTop: SPACING[6],   // 24px from top (safe area)

  // Card/Section spacing
  cardPadding: SPACING[4],           // 16px inside cards
  sectionGap: SPACING[4],            // 16px between sections
  elementGap: SPACING[2],            // 8px between inline elements

  // Form field spacing
  formFieldSpacing: SPACING[4],      // 16px between fields
  labelMarginBottom: SPACING[1],     // 4px below label
  helperMarginTop: SPACING[1],       // 4px above helper text

  // Modal/Dialog
  modalPadding: SPACING[6],          // 24px inside modals
  modalSpacing: SPACING[8],          // 32px between modal and edge

  // Animation
  animationDistance: SPACING[4],     // Distance for slide/fade animations
  animationSmallDistance: SPACING[2],// Small animation distance
} as const;

/**
 * Button-specific spacing
 */
export const BUTTON_SPACING = {
  smPaddingV: SPACING[2],      // 8px vertical
  smPaddingH: SPACING[3],      // 12px horizontal
  mdPaddingV: SPACING[3],      // 12px vertical
  mdPaddingH: SPACING[4],      // 16px horizontal
  lgPaddingV: SPACING[4],      // 16px vertical
  lgPaddingH: SPACING[6],      // 24px horizontal
  iconGap: SPACING[2],         // 8px between icon and text
} as const;

/**
 * Input field spacing (for TextInput component)
 */
export const INPUT_SPACING = {
  paddingV: SPACING[3],        // 12px vertical padding
  paddingH: SPACING[3],        // 12px horizontal padding
  iconPadding: SPACING[2],     // 8px around icons
  borderRadius: 8,             // Defined separately
} as const;

/**
 * Avatar/Image spacing
 */
export const AVATAR_SPACING = {
  smSize: 32,      // Small avatar
  mdSize: 48,      // Medium avatar
  lgSize: 64,      // Large avatar
  xlSize: 96,      // Extra large avatar
  defaultSize: 48, // Standard avatar
} as const;

/**
 * Icon sizing
 */
export const ICON_SIZES = {
  xs: 16,  // Very small icons in buttons/inputs
  sm: 18,  // Small icons
  md: 24,  // Medium icons (standard)
  lg: 32,  // Large icons (headers)
  xl: 40,  // Extra large icons
  xxl: 48, // Jumbo icons (illustrations)
} as const;

/**
 * Status bar and safe area constants
 */
export const INSET_SPACING = {
  statusBarHeight: 44,    // iOS status bar
  tabBarHeight: 49,       // Bottom tab bar on mobile
  safeAreaTopPadding: SPACING[6], // 24px from top
  safeAreaPadding: SPACING[4],    // Standard safe area padding
} as const;
