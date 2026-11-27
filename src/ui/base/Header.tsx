import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import React from 'react';
import {
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';

import { cardShadow, colors } from '@/src/core/theme/colors';
import { radii } from '@/src/core/theme/radii';
import { spacing } from '@/src/core/theme/spacing';
import { typography } from '@/src/core/theme/typography';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

export type HeaderVariant = 'default' | 'centered' | 'compact';

export interface HeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  backIcon?: IconName;
  right?: React.ReactNode;
  variant?: HeaderVariant;
  style?: StyleProp<ViewStyle>;
}

export function Header({
  title,
  subtitle,
  onBack,
  backIcon = 'arrow-left',
  right,
  variant = 'default',
  style,
}: HeaderProps) {
  const isCentered = variant === 'centered';

  return (
    <View style={[styles.headerRow, isCentered && styles.headerCentered, style]}>
      {onBack ? (
        <Pressable onPress={onBack} style={styles.backButton} hitSlop={8}>
          <MaterialCommunityIcons
            name={backIcon}
            size={20}
            color={colors.textSoft}
          />
        </Pressable>
      ) : null}

      <View
        style={[
          styles.textContainer,
          onBack ? { marginLeft: spacing.md + 2 } : null,
          isCentered && styles.textContainerCentered,
        ]}
      >
        {subtitle ? (
          <Text
            style={[styles.headerSubtitle, isCentered && styles.textCentered]}
          >
            {subtitle}
          </Text>
        ) : null}
        <Text style={[styles.headerTitle, isCentered && styles.textCentered]}>
          {title}
        </Text>
      </View>

      {right ? <View style={styles.rightContainer}>{right}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  headerCentered: {
    justifyContent: 'space-between',
  },
  textContainer: {
    flex: 1,
  },
  textContainerCentered: {
    alignItems: 'center',
  },
  headerSubtitle: {
    fontSize: typography.sizes.sm,
    color: colors.subtle,
    marginBottom: spacing.xxs,
  },
  headerTitle: {
    fontSize: typography.sizes.title,
    fontWeight: typography.weights.extraBold,
    color: colors.textSoft,
  },
  textCentered: {
    textAlign: 'center',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: radii.xl,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...cardShadow,
  },
  rightContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: spacing.sm,
  },
});
