/**
 * Centralized Border Radii Design Tokens
 * Standard radii for cards, buttons, chips, and modals.
 */
export const radii = {
  none: 0,
  xs: 4,
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  xxl: 28,
  pill: 30,
  full: 9999,
} as const;

export type RadiiKey = keyof typeof radii;
