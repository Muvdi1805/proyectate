import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import React from 'react';
import {
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';

import { colors } from '@/src/core/theme/colors';
import { radii } from '@/src/core/theme/radii';
import { spacing } from '@/src/core/theme/spacing';
import { typography } from '@/src/core/theme/typography';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

export type TagChipVariant = 'neutral' | 'accent' | 'primary' | 'outline';

export interface TagChipProps {
  label: string;
  variant?: TagChipVariant;
  /** For backwards compatibility with original TagChip */
  accent?: boolean;
  icon?: IconName;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

export function TagChip({
  label,
  variant,
  accent = false,
  icon,
  onPress,
  style,
  textStyle,
}: TagChipProps) {
  // Backward compatibility: if accent prop is passed, map to variant
  const effectiveVariant: TagChipVariant =
    variant ?? (accent ? 'accent' : 'neutral');

  const chipContent = (
    <View
      style={[
        styles.tag,
        effectiveVariant === 'neutral' && styles.tagNeutral,
        effectiveVariant === 'accent' && styles.tagAccent,
        effectiveVariant === 'primary' && styles.tagPrimary,
        effectiveVariant === 'outline' && styles.tagOutline,
        style,
      ]}
    >
      {icon ? (
        <MaterialCommunityIcons
          name={icon}
          size={14}
          color={
            effectiveVariant === 'accent' || effectiveVariant === 'primary'
              ? colors.primaryDark
              : colors.textSoft
          }
          style={styles.icon}
        />
      ) : null}
      <Text
        style={[
          styles.tagText,
          (effectiveVariant === 'accent' || effectiveVariant === 'primary') && {
            color: colors.primaryDark,
          },
          textStyle,
        ]}
      >
        {label}
      </Text>
    </View>
  );

  if (onPress) {
    return (
      <Pressable onPress={onPress} hitSlop={4}>
        {chipContent}
      </Pressable>
    );
  }

  return chipContent;
}

const styles = StyleSheet.create({
  tag: {
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md + 2, // 14px
    paddingVertical: spacing.sm - 1, // 7px
    borderWidth: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  tagNeutral: {
    backgroundColor: colors.white,
    borderColor: colors.border,
  },
  tagAccent: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primaryBorder,
  },
  tagPrimary: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  tagOutline: {
    backgroundColor: 'transparent',
    borderColor: colors.border,
  },
  tagText: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.medium,
    color: colors.textSoft,
  },
  icon: {
    marginRight: spacing.xs,
  },
});
