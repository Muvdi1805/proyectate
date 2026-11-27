import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useDI } from '@/src/core/di/DIProvider';
import { TOKENS } from '@/src/core/di/tokens';
import { colors } from '@/src/core/theme/colors';
import { DirectConversation } from '@/src/features/social/domain/models';
import { SocialRepository } from '@/src/features/social/data/SocialRepository';
import { RootStackParamList } from '@/src/navigation/types';
import { CircleIconButton } from '@/src/ui/components';
import { useFeedback } from '@/src/ui/feedback';

type Props = NativeStackScreenProps<RootStackParamList, 'Messages'>;

const PALETTE = ['#FF8A80', '#82B1FF', '#81C784', '#FFD180', '#B388FF', '#80D8FF', '#FF80AB'];
function getAvatarColor(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash << 5) - hash + id.charCodeAt(i);
  }
  return PALETTE[Math.abs(hash) % PALETTE.length];
}

export default function MessagesScreen({ navigation }: Props) {
  const di = useDI();
  const repo = useMemo(
    () => di.resolve<SocialRepository>(TOKENS.SocialRepo),
    [di],
  );
  const { showSuccess } = useFeedback();

  const [search, setSearch] = useState('');
  const [conversations, setConversations] = useState<DirectConversation[]>([]);

  React.useEffect(() => {
    repo.getDirectConversations().then(setConversations);
  }, [repo]);

  const filtered = useMemo(() => {
    if (!search.trim()) return conversations;
    const q = search.trim().toLowerCase();
    return conversations.filter(
      (c) =>
        c.partnerName.toLowerCase().includes(q) ||
        c.lastMessage.toLowerCase().includes(q) ||
        c.partnerCareer.toLowerCase().includes(q),
    );
  }, [conversations, search]);

  const handleMarkAllRead = () => {
    setConversations((curr) => curr.map((c) => ({ ...c, unreadCount: 0 })));
    showSuccess('Listo', 'Todos los mensajes marcados como leídos.');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      {/* Top Header */}
      <View style={styles.topBar}>
        <CircleIconButton icon="arrow-left" onPress={() => navigation.goBack()} />
        <Text style={styles.headerTitle}>Mensajes</Text>
        <Pressable onPress={handleMarkAllRead}>
          <Text style={styles.markAllText}>Marcar todo</Text>
        </Pressable>
      </View>

      {/* Search Bar */}
      <View style={styles.searchBar}>
        <MaterialCommunityIcons name="magnify" size={20} color={colors.muted} />
        <TextInput
          placeholder="Buscar conversación"
          placeholderTextColor={colors.subtle}
          value={search}
          onChangeText={setSearch}
          style={styles.searchInput}
        />
      </View>

      {/* Conversations List */}
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => {
          const initials = item.partnerName
            .split(' ')
            .map((w) => w[0])
            .slice(0, 2)
            .join('')
            .toUpperCase();
          const bgColor = getAvatarColor(item.partnerId);

          return (
            <Pressable
              style={styles.convCard}
              onPress={() =>
                navigation.navigate('DirectChat', {
                  recipientId: item.partnerId,
                  recipientName: item.partnerName,
                  fallbackAvatar: item.partnerAvatarUrl,
                })
              }
            >
              {/* Initials Avatar Box matching Figma */}
              <View style={[styles.avatarBox, { backgroundColor: bgColor }]}>
                <Text style={styles.avatarText}>{initials}</Text>
              </View>

              <View style={styles.convBody}>
                <View style={styles.convTopRow}>
                  <Text style={styles.partnerName}>{item.partnerName}</Text>
                  <Text style={styles.timeText}>{item.lastMessageTime}</Text>
                </View>
                <Text style={styles.lastMessage} numberOfLines={1}>
                  {item.lastMessage}
                </Text>
              </View>

              {item.unreadCount > 0 ? <View style={styles.unreadDot} /> : null}
            </Pressable>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.cream,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
  },
  markAllText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.primary,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    marginHorizontal: 20,
    marginVertical: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    color: colors.text,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  convCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 14,
  },
  avatarBox: {
    width: 50,
    height: 50,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.white,
  },
  convBody: {
    flex: 1,
  },
  convTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  partnerName: {
    fontSize: 14.5,
    fontWeight: '800',
    color: colors.text,
  },
  timeText: {
    fontSize: 11.5,
    color: colors.muted,
  },
  lastMessage: {
    fontSize: 13,
    color: colors.muted,
    marginTop: 4,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
});
