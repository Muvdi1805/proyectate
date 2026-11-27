import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';

import { colors, gradient } from '@/src/core/theme/colors';
import { radii } from '@/src/core/theme/radii';
import { spacing } from '@/src/core/theme/spacing';
import { typography } from '@/src/core/theme/typography';

export type ButtonVariant = 'primary' | 'outline' | 'secondary' | 'ghost';
type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

export interface ButtonProps {
  label?: string;
  variant?: ButtonVariant;
  icon?: IconName;
  iconPosition?: 'left' | 'right';
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  color?: string;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  children?: React.ReactNode;
}

export function Button({
  label,
  variant = 'primary',
  icon,
  iconPosition,
  onPress,
  loading = false,
  disabled = false,
  color,
  style,
  textStyle,
  children,
}: ButtonProps) {
  const isOutline = variant === 'outline';
  const isGhost = variant === 'ghost';
  const isSecondary = variant === 'secondary';
  const isPrimary = variant === 'primary';

  const outlineColor = color || colors.primaryDark;
  const resolvedIconPosition = iconPosition ?? (isOutline ? 'left' : 'right');

  const content = (
    <View style={styles.buttonRow}>
      {loading ? (
        <ActivityIndicator
          color={isPrimary ? colors.white : outlineColor}
          size="small"
        />
      ) : (
        <>
          {icon && resolvedIconPosition === 'left' ? (
            <MaterialCommunityIcons
              name={icon}
              size={18}
              color={isPrimary ? colors.white : outlineColor}
              style={styles.iconLeft}
            />
          ) : null}
          {label ? (
            <Text
              style={[
                styles.baseText,
                isPrimary && styles.primaryText,
                isOutline && [styles.outlineText, { color: outlineColor }],
                isSecondary && styles.secondaryText,
                isGhost && [styles.ghostText, { color: outlineColor }],
                textStyle,
              ]}
            >
              {label}
            </Text>
          ) : null}
          {children}
          {icon && resolvedIconPosition === 'right' ? (
            <MaterialCommunityIcons
              name={icon}
              size={18}
              color={isPrimary ? colors.white : outlineColor}
              style={styles.iconRight}
            />
          ) : null}
        </>
      )}
    </View>
  );

  if (isPrimary) {
    return (
      <Pressable
        disabled={disabled || loading}
        onPress={disabled || loading ? undefined : onPress}
        style={({ pressed }) => [
          style,
          { opacity: disabled || loading ? 0.65 : pressed ? 0.9 : 1 },
        ]}
      >
        <LinearGradient
          colors={[...gradient]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.primaryButton}
        >
          {content}
        </LinearGradient>
      </Pressable>
    );
  }

  return (
    <Pressable
      disabled={disabled || loading}
      onPress={disabled || loading ? undefined : onPress}
      style={({ pressed }) => [
        styles.baseButton,
        isOutline && [styles.outlineButton, { borderColor: outlineColor }],
        isSecondary && styles.secondaryButton,
        isGhost && styles.ghostButton,
        style,
        { opacity: disabled || loading ? 0.5 : pressed ? 0.85 : 1 },
      ]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  buttonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  baseButton: {
    height: 48,
    borderRadius: radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  primaryButton: {
    height: 52,
    borderRadius: radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    shadowColor: colors.gradientEnd,
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  outlineButton: {
    borderWidth: 1.4,
    backgroundColor: 'transparent',
  },
  secondaryButton: {
    backgroundColor: colors.primarySoft,
  },
  ghostButton: {
    backgroundColor: 'transparent',
  },
  baseText: {
    fontSize: typography.sizes.body,
    fontWeight: typography.weights.bold,
  },
  primaryText: {
    color: colors.white,
  },
  outlineText: {
    fontSize: typography.sizes.bodySm,
  },
  secondaryText: {
    color: colors.primaryDark,
  },
  ghostText: {
    fontSize: typography.sizes.bodySm,
  },
  iconLeft: {
    marginRight: spacing.sm,
  },
  iconRight: {
    marginLeft: spacing.sm,
  },
});
