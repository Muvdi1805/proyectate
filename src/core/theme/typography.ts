/**
 * Centralized Typography Design Tokens
 * Font sizes, weights, and line heights.
 */
import { TextStyle } from 'react-native';

export const typography = {
  sizes: {
    caption: 11,
    xs: 12,
    sm: 13,
    bodySm: 14,
    body: 15,
    md: 16,
    subtitle: 18,
    titleSm: 20,
    title: 22,
    titleLg: 24,
    display: 28,
  },
  weights: {
    regular: '400' as TextStyle['fontWeight'],
    medium: '500' as TextStyle['fontWeight'],
    semiBold: '600' as TextStyle['fontWeight'],
    bold: '700' as TextStyle['fontWeight'],
    extraBold: '800' as TextStyle['fontWeight'],
    black: '900' as TextStyle['fontWeight'],
  },
  lineHeights: {
    tight: 16,
    normal: 20,
    relaxed: 24,
    loose: 28,
  },
} as const;

export type FontSizeKey = keyof typeof typography.sizes;
export type FontWeightKey = keyof typeof typography.weights;
