import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useDI } from '@/src/core/di/DIProvider';
import { TOKENS } from '@/src/core/di/tokens';
import { colors } from '@/src/core/theme/colors';
import { SocialNotification } from '@/src/features/social/domain/models';
import { SocialRepository } from '@/src/features/social/data/SocialRepository';
import { RootStackParamList } from '@/src/navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Notifications'>;

function getNoticeVisuals(kind: SocialNotification['kind']) {
  switch (kind) {
    case 'application':
      return { icon: 'check-circle-outline' as const, color: '#38AE7B' };
    case 'comment':
      return { icon: 'message-text-outline' as const, color: colors.primary };
    case 'connection':
      return { icon: 'account-group-outline' as const, color: '#3D86D9' };
    case 'system':
    default:
      return { icon: 'bell-outline' as const, color: colors.accentOrange };
  }
}

function formatTimeAgo(date: Date | null): string {
  if (!date) return 'Reciente';
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.round(diffMs / 60000);
  if (diffMin < 1) return 'Ahora';
  if (diffMin < 60) return `Hace ${diffMin} min`;
  const diffHours = Math.round(diffMin / 60);
  if (diffHours < 24) return `Hace ${diffHours} h`;
  const diffDays = Math.round(diffHours / 24);
  if (diffDays === 1) return 'Ayer';
  if (diffDays < 7) return `Hace ${diffDays} d`;
  return date.toLocaleDateString();
}

export default function NotificationsScreen({ navigation }: Props) {
  const di = useDI();
  const repo = useMemo(
    () => di.resolve<SocialRepository>(TOKENS.SocialRepo),
    [di],
  );

  const [notifications, setNotifications] = useState<SocialNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await repo.getNotifications();
      setNotifications(data);
    } catch {
      setNotifications([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [repo]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const handleMarkAllRead = async () => {
    try {
      await repo.markAllNotificationsRead();
      setNotifications((curr) => curr.map((n) => ({ ...n, isRead: true })));
    } catch {
      // ignore
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
          <MaterialCommunityIcons name="arrow-left" size={22} color={colors.textSoft} />
        </Pressable>
        <Text style={styles.title}>Notificaciones</Text>
        <Pressable hitSlop={8} onPress={handleMarkAllRead}>
          <Text style={styles.clear}>Marcar todo</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      >
        {loading && notifications.length === 0 ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : notifications.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconCircle}>
              <MaterialCommunityIcons name="bell-off-outline" size={36} color={colors.muted} />
            </View>
            <Text style={styles.emptyTitle}>Sin notificaciones</Text>
            <Text style={styles.emptyDesc}>
              No tienes notificaciones pendientes. Te avisaremos cuando recibas mensajes o novedades en tus proyectos.
            </Text>
          </View>
        ) : (
          notifications.map((notice) => (
            <NoticeRow key={notice.id} notice={notice} />
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function NoticeRow({ notice }: { notice: SocialNotification }) {
  const visuals = getNoticeVisuals(notice.kind);
  const time = formatTimeAgo(notice.createdAt);

  return (
    <Pressable style={styles.row}>
      <View style={[styles.icon, { backgroundColor: `${visuals.color}20` }]}>
        <MaterialCommunityIcons name={visuals.icon} size={19} color={visuals.color} />
      </View>
      <View style={styles.body}>
        <Text style={styles.noticeTitle}>{notice.title}</Text>
        <Text style={styles.detail}>{notice.detail}</Text>
        <Text style={styles.time}>{time}</Text>
      </View>
      {!notice.isRead ? <View style={styles.dot} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.cream },
  header: {
    height: 62,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
    backgroundColor: colors.white,
  },
  title: { fontSize: 16, fontWeight: '800', color: colors.textSoft },
  clear: { fontSize: 11, fontWeight: '800', color: colors.primary },
  content: { padding: 20, flexGrow: 1 },
  loadingBox: { paddingVertical: 60, alignItems: 'center' },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
    paddingHorizontal: 24,
  },
  emptyIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 8,
  },
  emptyDesc: {
    fontSize: 13,
    color: colors.muted,
    textAlign: 'center',
    lineHeight: 19,
    maxWidth: 280,
  },
  row: {
    minHeight: 82,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  icon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flex: 1 },
  noticeTitle: { fontSize: 13, fontWeight: '800', color: colors.textSoft },
  detail: { marginTop: 3, fontSize: 12, lineHeight: 17, color: colors.muted },
  time: { marginTop: 4, fontSize: 10.5, color: colors.subtle },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
    marginTop: 4,
  },
});
