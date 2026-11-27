import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useDI } from '@/src/core/di/DIProvider';
import { TOKENS } from '@/src/core/di/tokens';
import { colors } from '@/src/core/theme/colors';
import {
  ConnectionRequest,
  DiscoverPerson,
} from '@/src/features/social/domain/models';
import { SocialRepository } from '@/src/features/social/data/SocialRepository';
import { useUnreadNotifications } from '@/src/features/social/hooks/useUnreadNotifications';
import { useUnreadMessages } from '@/src/features/social/hooks/useUnreadMessages';
import { useFeedback } from '@/src/ui/feedback';

type Tab = 'discover' | 'connections' | 'requests';

const PALETTE = ['#FF8A80', '#82B1FF', '#81C784', '#FFD180', '#B388FF', '#80D8FF', '#FF80AB'];
function getAvatarColor(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash << 5) - hash + id.charCodeAt(i);
  }
  return PALETTE[Math.abs(hash) % PALETTE.length];
}

export default function ConnectionsScreen({ navigation }: any) {
  const di = useDI();
  const repo = useMemo(
    () => di.resolve<SocialRepository>(TOKENS.SocialRepo),
    [di],
  );
  const { showSuccess, showError } = useFeedback();

  const [tab, setTab] = useState<Tab>('discover');
  const [search, setSearch] = useState('');
  const [discoverList, setDiscoverList] = useState<DiscoverPerson[]>([]);
  const [connectionsList, setConnectionsList] = useState<DiscoverPerson[]>([]);
  const [requestsList, setRequestsList] = useState<ConnectionRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const { hasUnread } = useUnreadNotifications();
  const { hasUnreadMessages } = useUnreadMessages();

  const load = useCallback(async () => {
    try {
      const [disc, conns, reqs] = await Promise.all([
        repo.getDiscoverPeople(),
        repo.getAcceptedConnections(),
        repo.getConnectionRequests(),
      ]);
      setDiscoverList(disc);
      setConnectionsList(conns);
      setRequestsList(reqs);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [repo]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const handleConnect = async (person: DiscoverPerson) => {
    try {
      await repo.createConnectionRequest(person.id);
      setDiscoverList((curr) =>
        curr.map((p) => (p.id === person.id ? { ...p, status: 'connected' } : p)),
      );
      setConnectionsList((curr) => [...curr, { ...person, status: 'connected' }]);
      showSuccess('Conexión enviada', `Ahora estás conectado con ${person.name}.`);
    } catch (err) {
      showError('Error al conectar', err);
    }
  };

  const handleAccept = async (req: ConnectionRequest) => {
    try {
      await repo.respondToConnectionRequest(req.id, 'accepted');
      setRequestsList((curr) => curr.filter((r) => r.id !== req.id));
      await load();
      showSuccess('Conexión aceptada', `Ahora puedes chatear con ${req.senderName}.`);
    } catch (err) {
      showError('Error', err);
    }
  };

  const handleDecline = async (req: ConnectionRequest) => {
    try {
      await repo.respondToConnectionRequest(req.id, 'declined');
      setRequestsList((curr) => curr.filter((r) => r.id !== req.id));
    } catch {
      // ignore
    }
  };

  const filteredDiscover = useMemo(() => {
    if (!search.trim()) return discoverList;
    const q = search.trim().toLowerCase();
    return discoverList.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.career.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q)),
    );
  }, [discoverList, search]);

  const filteredConnections = useMemo(() => {
    if (!search.trim()) return connectionsList;
    const q = search.trim().toLowerCase();
    return connectionsList.filter(
      (p) =>
        p.name.toLowerCase().includes(q) || p.career.toLowerCase().includes(q),
    );
  }, [connectionsList, search]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.kicker}>CRECE EN COMUNIDAD</Text>
          <Text style={styles.title}>Conectar</Text>
        </View>
        <View style={styles.topIcons}>
          <Pressable
            style={styles.iconCircle}
            onPress={() => navigation.navigate('Notifications')}
          >
            <MaterialCommunityIcons name="bell-outline" size={20} color={colors.text} />
            {hasUnread ? <View style={styles.unreadDot} /> : null}
          </Pressable>
          <Pressable
            style={styles.iconCircle}
            onPress={() => navigation.navigate('Messages')}
          >
            <MaterialCommunityIcons
              name="message-text-outline"
              size={20}
              color={colors.text}
            />
            {hasUnreadMessages ? <View style={styles.unreadDot} /> : null}
          </Pressable>
        </View>
      </View>

      {/* Tabs */}
      <View style={styles.tabsRow}>
        <Pressable
          style={[styles.tabItem, tab === 'discover' && styles.tabItemActive]}
          onPress={() => setTab('discover')}
        >
          <Text
            style={[styles.tabText, tab === 'discover' && styles.tabTextActive]}
          >
            Descubrir
          </Text>
        </Pressable>

        <Pressable
          style={[styles.tabItem, tab === 'connections' && styles.tabItemActive]}
          onPress={() => setTab('connections')}
        >
          <Text
            style={[styles.tabText, tab === 'connections' && styles.tabTextActive]}
          >
            Conexiones
          </Text>
        </Pressable>

        <Pressable
          style={[styles.tabItem, tab === 'requests' && styles.tabItemActive]}
          onPress={() => setTab('requests')}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text
              style={[
                styles.tabText,
                tab === 'requests' && styles.tabTextActive,
              ]}
            >
              Solicitudes
            </Text>
            {requestsList.length > 0 ? (
              <View style={styles.badgeCount}>
                <Text style={styles.badgeCountText}>{requestsList.length}</Text>
              </View>
            ) : null}
          </View>
        </Pressable>
      </View>

      {/* Search Bar */}
      <View style={styles.searchBar}>
        <MaterialCommunityIcons name="magnify" size={18} color={colors.muted} />
        <TextInput
          placeholder="Nombre, habilidad o interés"
          placeholderTextColor={colors.subtle}
          value={search}
          onChangeText={setSearch}
          style={styles.searchInput}
        />
      </View>

      {/* Tab Content */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : tab === 'discover' ? (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Match de la semana banner */}
          <View style={styles.matchBanner}>
            <View style={{ flex: 1 }}>
              <Text style={styles.matchKicker}>MATCH DE LA SEMANA</Text>
              <Text style={styles.matchTitle}>
                Conoce a quienes complementan tus ideas
              </Text>
            </View>
            <View style={styles.matchCircles}>
              <View style={[styles.mCircle, { backgroundColor: '#BBDEFB' }]} />
              <View style={[styles.mCircle, { backgroundColor: '#FFCCBC' }]} />
            </View>
          </View>

          <View style={styles.subSectionRow}>
            <View>
              <Text style={styles.subKicker}>SEGÚN TUS INTERESES</Text>
              <Text style={styles.subTitle}>Personas para ti</Text>
            </View>
            <MaterialCommunityIcons name="tune-variant" size={20} color={colors.primary} />
          </View>

          {filteredDiscover.map((person) => {
            const initials = person.name
              .split(' ')
              .map((w) => w[0])
              .slice(0, 2)
              .join('')
              .toUpperCase();
            const color = getAvatarColor(person.id);
            const isConnected = person.status === 'connected';

            return (
              <View key={person.id} style={styles.personCard}>
                <View style={[styles.avatarBox, { backgroundColor: color }]}>
                  <Text style={styles.avatarText}>{initials}</Text>
                </View>

                <View style={styles.personInfo}>
                  <Text style={styles.personName}>{person.name}</Text>
                  <Text style={styles.personCareer}>{person.career}</Text>
                  <View style={styles.tagsRow}>
                    {person.tags.map((t) => (
                      <View key={t} style={styles.tagBadge}>
                        <Text style={styles.tagBadgeText}>{t}</Text>
                      </View>
                    ))}
                  </View>
                </View>

                <Pressable
                  style={[
                    styles.connectBtn,
                    isConnected && styles.connectBtnConnected,
                  ]}
                  onPress={() => !isConnected && handleConnect(person)}
                >
                  <MaterialCommunityIcons
                    name={isConnected ? 'check' : 'plus'}
                    size={20}
                    color={isConnected ? '#2E7D32' : colors.primary}
                  />
                </Pressable>
              </View>
            );
          })}
        </ScrollView>
      ) : tab === 'connections' ? (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {filteredConnections.length === 0 ? (
            <View style={styles.empty}>
              <MaterialCommunityIcons
                name="account-multiple-outline"
                size={36}
                color={colors.muted}
              />
              <Text style={styles.emptyTitle}>Sin conexiones aún</Text>
              <Text style={styles.emptyDesc}>
                Explora la pestaña Descubrir para conectar con compañeros.
              </Text>
            </View>
          ) : (
            filteredConnections.map((person) => {
              const initials = person.name
                .split(' ')
                .map((w) => w[0])
                .slice(0, 2)
                .join('')
                .toUpperCase();
              const color = getAvatarColor(person.id);

              return (
                <View key={person.id} style={styles.personCard}>
                  <View style={[styles.avatarBox, { backgroundColor: color }]}>
                    <Text style={styles.avatarText}>{initials}</Text>
                  </View>

                  <View style={styles.personInfo}>
                    <Text style={styles.personName}>{person.name}</Text>
                    <Text style={styles.personCareer}>{person.career}</Text>
                  </View>

                  <Pressable
                    style={styles.chatBtn}
                    onPress={() =>
                      navigation.navigate('DirectChat', {
                        recipientId: person.id,
                        recipientName: person.name,
                        fallbackAvatar: person.avatarUrl,
                      })
                    }
                  >
                    <MaterialCommunityIcons
                      name="message-text-outline"
                      size={20}
                      color={colors.text}
                    />
                  </Pressable>
                </View>
              );
            })
          )}
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {requestsList.length === 0 ? (
            <View style={styles.empty}>
              <MaterialCommunityIcons
                name="check-circle-outline"
                size={36}
                color={colors.muted}
              />
              <Text style={styles.emptyTitle}>No tienes solicitudes pendientes</Text>
            </View>
          ) : (
            requestsList.map((req) => {
              const initials = req.senderName
                .split(' ')
                .map((w) => w[0])
                .slice(0, 2)
                .join('')
                .toUpperCase();
              const color = getAvatarColor(req.senderId);

              return (
                <View key={req.id} style={styles.requestCard}>
                  <View style={[styles.avatarBox, { backgroundColor: color }]}>
                    <Text style={styles.avatarText}>{initials}</Text>
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={styles.personName}>{req.senderName}</Text>
                    <Text style={styles.requestSubtitle}>
                      Quiere conectar contigo
                    </Text>

                    <View style={styles.requestActions}>
                      <Pressable
                        style={styles.acceptBtn}
                        onPress={() => handleAccept(req)}
                      >
                        <Text style={styles.acceptBtnText}>Aceptar</Text>
                      </Pressable>
                      <Pressable
                        style={styles.laterBtn}
                        onPress={() => handleDecline(req)}
                      >
                        <Text style={styles.laterBtnText}>Ahora no</Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.cream,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingTop: 12,
  },
  kicker: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1.1,
    color: colors.primary,
  },
  title: {
    fontSize: 26,
    fontWeight: '900',
    color: colors.text,
    letterSpacing: -0.5,
    marginTop: 2,
  },
  topIcons: {
    flexDirection: 'row',
    gap: 10,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  unreadDot: {
    position: 'absolute',
    top: 9,
    right: 10,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.accentOrange,
  },
  tabsRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    marginTop: 16,
    paddingHorizontal: 20,
  },
  tabItem: {
    paddingVertical: 12,
    marginRight: 24,
  },
  tabItemActive: {
    borderBottomWidth: 2.5,
    borderBottomColor: colors.primary,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.muted,
  },
  tabTextActive: {
    color: colors.primary,
    fontWeight: '800',
  },
  badgeCount: {
    backgroundColor: colors.accentOrange,
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  badgeCountText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.white,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    marginHorizontal: 20,
    marginTop: 14,
    marginBottom: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: colors.text,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
  },
  matchBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3E8FF',
    borderRadius: 20,
    padding: 18,
    marginBottom: 18,
  },
  matchKicker: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    color: colors.primary,
  },
  matchTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
    lineHeight: 22,
    marginTop: 4,
  },
  matchCircles: {
    flexDirection: 'row',
    gap: -10,
    marginLeft: 12,
  },
  mCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    borderColor: colors.white,
  },
  subSectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  subKicker: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    color: colors.primary,
  },
  subTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: colors.text,
    marginTop: 2,
  },
  personCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 10,
    gap: 14,
  },
  avatarBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.white,
  },
  personInfo: {
    flex: 1,
  },
  personName: {
    fontSize: 14.5,
    fontWeight: '800',
    color: colors.text,
  },
  personCareer: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
  tagsRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 6,
  },
  tagBadge: {
    backgroundColor: colors.chipBg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  tagBadgeText: {
    fontSize: 11,
    color: colors.textSoft,
    fontWeight: '600',
  },
  connectBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#F3E8FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  connectBtnConnected: {
    backgroundColor: '#E8F5E9',
  },
  chatBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.chipBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  requestCard: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 10,
    gap: 14,
  },
  requestSubtitle: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
  requestActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  acceptBtn: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  acceptBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.white,
  },
  laterBtn: {
    backgroundColor: colors.chipBg,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  laterBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.muted,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
    marginTop: 12,
  },
  emptyDesc: {
    fontSize: 12.5,
    color: colors.muted,
    textAlign: 'center',
    marginTop: 4,
    maxWidth: 240,
  },
});
