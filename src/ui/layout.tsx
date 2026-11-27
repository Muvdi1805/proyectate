import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';

import { SpacingKey, spacing } from '@/src/core/theme/spacing';

/**
 * Common Layout Styles
 * Screens should use their local StyleSheet strictly for page structure
 * (flex: 1, columns/rows, distribution), or leverage these layout primitives.
 */
export const layout = StyleSheet.create({
  fill: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
  },
  rowCenter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  column: {
    flexDirection: 'column',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export interface SpacerProps {
  size?: SpacingKey | number;
  horizontal?: boolean;
}

export function Spacer({ size = 'md', horizontal = false }: SpacerProps) {
  const dimension = typeof size === 'number' ? size : spacing[size] ?? 12;
  const style: ViewStyle = horizontal ? { width: dimension } : { height: dimension };

  return <View style={style} />;
}
