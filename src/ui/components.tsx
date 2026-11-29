import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import {
  Image,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';

import { resolveAvatarUrl } from '@/src/core/roble/constants';
import { cardShadow, colors, gradient } from '@/src/core/theme/colors';
import {
  APPLICATION_STATUS_LABEL,
  ApplicationStatus,
  CREATED_PROJECT_STATUS_LABEL,
  CreatedProjectStatus,
} from '@/src/features/project/domain/models';
import {
  Button,
  ButtonProps,
  ButtonVariant,
  Card,
  CardProps,
  CardVariant,
  Header,
  HeaderProps,
  HeaderVariant,
  Input,
  InputProps,
  InputVariant,
  TagChip,
  TagChipProps,
  TagChipVariant,
} from './base';

export {
  Button,
  Card,
  Header,
  TagChip,
  Input,
};

export { layout, Spacer } from './layout';
export type { SpacerProps } from './layout';

export type {
  ButtonProps,
  ButtonVariant,
  CardProps,
  CardVariant,
  HeaderProps,
  HeaderVariant,
  TagChipProps,
  TagChipVariant,
  InputProps,
  InputVariant,
};

export const ScreenHeader = Header;
export const AppTextInput = Input;

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

export function Screen({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return <View style={[styles.screen, style]}>{children}</View>;
}

export function BrandLogo({
  avatarUrl,
  avatarName,
  onAvatarTap,
  onNotificationsTap,
  onLogoTap,
}: {
  avatarUrl?: string;
  avatarName?: string | null;
  onAvatarTap?: () => void;
  onNotificationsTap?: () => void;
  onLogoTap?: () => void;
}) {
  const wordmark = (
    <View style={styles.wordmark}>
      <View style={styles.wordmarkMark}>
        <MaterialCommunityIcons name="orbit-variant" size={18} color={colors.primary} />
      </View>
      <Text style={styles.brandText}>proyectate</Text>
    </View>
  );

  return (
    <View style={styles.brandRow}>
      {onLogoTap ? (
        <Pressable
          onPress={onLogoTap}
          hitSlop={8}
          style={({ pressed }) => [{ opacity: pressed ? 0.75 : 1 }]}
          accessibilityRole="button"
          accessibilityLabel="Ir al inicio"
        >
          {wordmark}
        </Pressable>
      ) : (
        wordmark
      )}
      <View style={styles.brandActions}>
        {onNotificationsTap ? (
          <Pressable onPress={onNotificationsTap} hitSlop={8} style={styles.notificationButton}>
            <MaterialCommunityIcons name="bell-outline" size={19} color={colors.primary} />
          </Pressable>
        ) : null}
        <Pressable onPress={onAvatarTap} hitSlop={8}>
          <Avatar uri={avatarUrl} name={avatarName} size={40} />
        </Pressable>
      </View>
    </View>
  );
}

export function SectionLabel({ children }: { children: React.ReactNode }) {
  return <Text style={styles.sectionLabel}>{children}</Text>;
}

export function GradientButton(props: {
  label: string;
  icon?: IconName;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return <Button variant="primary" iconPosition="right" {...props} />;
}

export function OutlineButton(props: {
  label: string;
  icon?: IconName;
  onPress: () => void;
  color?: string;
  disabled?: boolean;
}) {
  return <Button variant="outline" iconPosition="left" {...props} />;
}

const AVATAR_PALETTE = ['#8E24AA', '#5E35B1', '#1E88E5', '#00897B', '#43A047', '#F4511E', '#D81B60'];

/** Up to two initials from a name: "Laura Martínez" -> "LM". */
export function initialsOf(name?: string | null): string {
  return (name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('');
}

/** Stable color per name, so each person keeps the same color. */
function avatarColorOf(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash << 5) - hash + name.charCodeAt(i);
  }
  return AVATAR_PALETTE[Math.abs(hash) % AVATAR_PALETTE.length];
}

/**
 * Shows the person's photo; without a real photo it shows the initials of
 * `name` on a colored circle, or a neutral icon when there is no name.
 */
export function Avatar({
  uri,
  url,
  name,
  size = 44,
}: {
  uri?: string | null;
  url?: string | null;
  name?: string | null;
  size?: number;
}) {
  const imageUri = resolveAvatarUrl(uri) || resolveAvatarUrl(url);
  const radius = size / 2;
  if (imageUri) {
    return (
      <Image
        source={{ uri: imageUri }}
        style={{ width: size, height: size, borderRadius: radius, backgroundColor: colors.avatarBg }}
      />
    );
  }
  const initials = initialsOf(name);
  if (initials) {
    return (
      <View
        style={{
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: avatarColorOf(name ?? ''),
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text
          style={{ color: colors.white, fontWeight: '800', fontSize: size * 0.38 }}
          numberOfLines={1}
        >
          {initials}
        </Text>
      </View>
    );
  }
  return (
    <View
      style={[
        styles.avatarFallback,
        { width: size, height: size, borderRadius: radius },
      ]}
    >
      <MaterialCommunityIcons
        name="account-outline"
        size={size * 0.55}
        color={colors.subtle}
      />
    </View>
  );
}


export function StatusBadge({
  kind,
  status,
}: {
  kind: 'application';
  status: ApplicationStatus;
} | {
  kind: 'project';
  status: CreatedProjectStatus;
}) {
  const style =
    kind === 'application'
      ? {
          accepted: { fg: colors.green, bg: colors.greenBg },
          underReview: { fg: colors.amber, bg: colors.amberBg },
          rejected: { fg: colors.red, bg: colors.redBg },
        }[status]
      : {
          recruiting: { fg: colors.amber, bg: colors.amberBg },
          active: { fg: colors.green, bg: colors.greenBg },
          completed: { fg: colors.muted, bg: colors.chipBg },
        }[status];
  const label =
    kind === 'application'
      ? APPLICATION_STATUS_LABEL[status]
      : CREATED_PROJECT_STATUS_LABEL[status];
  return (
    <View style={[styles.badge, { backgroundColor: style.bg }]}>
      <Text style={[styles.badgeText, { color: style.fg }]}>{label}</Text>
    </View>
  );
}

export function MatchBadge({ percentage }: { percentage: number }) {
  const high = percentage >= 85;
  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: high ? colors.greenBg : colors.amberBg },
      ]}
    >
      <Text
        style={[styles.badgeText, { color: high ? colors.green : colors.amber }]}
      >
        {percentage}% Match
      </Text>
    </View>
  );
}

export function SegmentedTabs<T extends string>({
  segments,
  selected,
  onSelect,
}: {
  segments: { label: string; value: T }[];
  selected: T;
  onSelect: (value: T) => void;
}) {
  return (
    <View style={styles.segmented}>
      {segments.map((segment) => {
        const active = segment.value === selected;
        return (
          <Pressable
            key={segment.value}
            onPress={() => onSelect(segment.value)}
            style={styles.segmentItem}
          >
            {active ? (
              <LinearGradient
                colors={[...gradient]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.segmentActive}
              >
                <Text style={styles.segmentActiveText}>{segment.label}</Text>
              </LinearGradient>
            ) : (
              <View style={styles.segmentIdle}>
                <Text style={styles.segmentIdleText}>{segment.label}</Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

export function EmptyState({
  icon = 'inbox-outline',
  title,
  message,
}: {
  icon?: IconName;
  title: string;
  message: string;
}) {
  return (
    <View style={styles.emptyState}>
      <View style={styles.emptyIcon}>
        <MaterialCommunityIcons name={icon} size={28} color={colors.primary} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyMessage}>{message}</Text>
    </View>
  );
}


export function CircleIconButton({
  icon,
  onPress,
  color = colors.textSoft,
}: {
  icon: IconName;
  onPress: () => void;
  color?: string;
}) {
  return (
    <Pressable onPress={onPress} style={styles.circleButton} hitSlop={8}>
      <MaterialCommunityIcons name={icon} size={20} color={color} />
    </Pressable>
  );
}


export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  card: {
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(234,226,216,0.72)',
    ...cardShadow,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  notificationButton: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border },
  wordmark: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  wordmarkMark: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  brandText: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.8,
    color: colors.primary,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1.1,
    color: colors.subtle,
    textTransform: 'uppercase',
  },
  gradientButton: {
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    shadowColor: colors.gradientEnd,
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  gradientButtonText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '700',
  },
  buttonRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  outlineButton: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1.4,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  outlineButtonText: { fontSize: 14, fontWeight: '700' },
  avatarFallback: {
    backgroundColor: colors.avatarBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tag: {
    borderRadius: 30,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderWidth: 1.2,
  },
  tagNeutral: { backgroundColor: colors.white, borderColor: colors.border },
  tagAccent: { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder },
  tagText: { fontSize: 13, fontWeight: '500', color: colors.textSoft },
  badge: {
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignSelf: 'flex-start',
  },
  badgeText: { fontSize: 11.5, fontWeight: '700' },
  segmented: {
    flexDirection: 'row',
    backgroundColor: colors.chipBg,
    borderRadius: 14,
    padding: 3,
  },
  segmentItem: { flex: 1 },
  segmentActive: {
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentActiveText: { color: colors.white, fontSize: 14, fontWeight: '700' },
  segmentIdle: { height: 38, alignItems: 'center', justifyContent: 'center' },
  segmentIdleText: { color: colors.textSoft, fontSize: 14, fontWeight: '500' },
  emptyState: {
    backgroundColor: 'rgba(255,255,255,0.6)',
    borderRadius: 20,
    borderWidth: 1.2,
    borderColor: colors.border,
    paddingHorizontal: 24,
    paddingVertical: 32,
    alignItems: 'center',
  },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textSoft,
    textAlign: 'center',
  },
  emptyMessage: {
    marginTop: 6,
    fontSize: 13,
    lineHeight: 19,
    color: colors.subtle,
    textAlign: 'center',
  },
  circleButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...cardShadow,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center' },
  headerSubtitle: { fontSize: 13, color: colors.subtle, marginBottom: 2 },
  headerTitle: { fontSize: 22, fontWeight: '800', color: colors.textSoft },
});
