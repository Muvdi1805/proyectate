/**
 * Centralized Spacing Design Tokens
 * Standard spacing scale: 4, 8, 12, 16, 24, 32, etc.
 */
export const spacing = {
  none: 0,
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 40,
  // Direct numeric keys for convenience
  4: 4,
  8: 8,
  12: 12,
  16: 16,
  24: 24,
  32: 32,
} as const;

export type SpacingKey = keyof typeof spacing;
