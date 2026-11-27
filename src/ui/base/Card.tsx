import React from 'react';
import {
  Pressable,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';

import { cardShadow, colors } from '@/src/core/theme/colors';
import { radii } from '@/src/core/theme/radii';
import { spacing } from '@/src/core/theme/spacing';

export type CardVariant = 'elevated' | 'outline' | 'flat';

export interface CardProps {
  children: React.ReactNode;
  variant?: CardVariant;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
}

export function Card({
  children,
  variant = 'elevated',
  style,
  onPress,
}: CardProps) {
  const containerStyle = [
    styles.card,
    variant === 'elevated' && styles.cardElevated,
    variant === 'outline' && styles.cardOutline,
    variant === 'flat' && styles.cardFlat,
    style,
  ];

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          containerStyle,
          { opacity: pressed ? 0.92 : 1 },
        ]}
      >
        {children}
      </Pressable>
    );
  }

  return <View style={containerStyle}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: radii.xl,
    padding: spacing.lg + 2, // 18px matching original design
  },
  cardElevated: {
    borderWidth: 1,
    borderColor: 'rgba(234,226,216,0.72)',
    ...cardShadow,
  },
  cardOutline: {
    borderWidth: 1.2,
    borderColor: colors.border,
  },
  cardFlat: {
    backgroundColor: colors.chipBg,
    borderWidth: 0,
  },
});
