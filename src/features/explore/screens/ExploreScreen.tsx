import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { CompositeScreenProps, useFocusEffect } from '@react-navigation/native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TextInput } from 'react-native-paper';

import { useDI } from '@/src/core/di/DIProvider';
import { TOKENS } from '@/src/core/di/tokens';
import { colors } from '@/src/core/theme/colors';
import { ExploreRepository } from '@/src/features/explore/data/ExploreRepository';
import { CommunityRepository } from '@/src/features/community/data/CommunityRepository';
import {
  FOR_YOU_CATEGORY,
  Project,
  ProjectRole,
} from '@/src/features/explore/domain/models';
import { CommunityChallenge } from '@/src/features/community/domain/models';
import { useUnreadNotifications } from '@/src/features/social/hooks/useUnreadNotifications';
import { useUnreadMessages } from '@/src/features/social/hooks/useUnreadMessages';
import { RootStackParamList, TabParamList } from '@/src/navigation/types';
import {
  Avatar,
  BrandLogo,
  Card,
  MatchBadge,
  TagChip,
} from '@/src/ui/components';
import { useAvatarUrl } from '@/src/features/profile/useAvatarUrl';
import { useAuth } from '@/src/features/auth/AuthContext';

type Props = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, 'Explore'>,
  NativeStackScreenProps<RootStackParamList>
>;

type ExploreMode = 'projects' | 'challenges';

const PAGE_SIZE = 20;
const FOR_YOU_POOL = 50;

const FIGMA_THEMES = [
  { id: 'Tecnología', label: 'Tecnología', icon: 'code-tags' as const },
  { id: 'Ambiente', label: 'Ambiente', icon: 'leaf' as const },
  { id: 'Sociedad', label: 'Sociedad', icon: 'account-group-outline' as const },
  { id: 'Educación', label: 'Educación', icon: 'school-outline' as const },
];

export default function ExploreScreen({ navigation }: Props) {
  const { user } = useAuth();
  const di = useDI();
  const repository = useMemo(
    () => di.resolve<ExploreRepository>(TOKENS.ExploreRepo),
    [di],
  );
  const communityRepo = useMemo(
    () => di.resolve<CommunityRepository>(TOKENS.CommunityRepo),
    [di],
  );

  const [mode, setMode] = useState<ExploreMode>('projects');
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const avatarUrl = useAvatarUrl();
  const [projects, setProjects] = useState<Project[]>([]);
  const [challenges, setChallenges] = useState<CommunityChallenge[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const { hasUnread } = useUnreadNotifications();
  const { hasUnreadMessages } = useUnreadMessages();

  const offsetRef = useRef(0);
  const poolRef = useRef<Project[]>([]);
  const categoriesRef = useRef<string[]>([]);
  const searchRef = useRef('');
  const categoryRef = useRef<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const requestRef = useRef(0);

  const isForYou = (category: string | null, term: string) =>
    category === FOR_YOU_CATEGORY && !term.trim();

  const loadProjects = useCallback(
    async (options?: { category?: string | null; term?: string; pull?: boolean }) => {
      const requestId = ++requestRef.current;
      const term = options?.term ?? searchRef.current;
      const category = options?.category ?? categoryRef.current;
      if (options?.pull) setRefreshing(true);
      else setLoading(true);
      setLoadingMore(false);
      setError(null);

      try {
        let nextCategories = categoriesRef.current;
        if (!nextCategories.length) {
          nextCategories = await repository.getCategories();
          if (requestId !== requestRef.current) return;
          categoriesRef.current = nextCategories;
          setCategories(nextCategories);
          if (!category) {
            const first = nextCategories[0] ?? null;
            categoryRef.current = first;
            setSelectedCategory(first);
          }
        }

        const activeCategory = categoryRef.current;

        if (isForYou(activeCategory, term)) {
          const pool = await repository.getProjects({
            category: FOR_YOU_CATEGORY,
            limit: FOR_YOU_POOL,
            offset: 0,
          });
          if (requestId !== requestRef.current) return;
          pool.sort((a, b) => b.matchPercentage - a.matchPercentage);
          poolRef.current = pool;
          offsetRef.current = Math.min(PAGE_SIZE, pool.length);
          setProjects(pool.slice(0, PAGE_SIZE));
          setHasMore(pool.length > PAGE_SIZE);
        } else {
          poolRef.current = [];
          offsetRef.current = 0;
          const page = await repository.getProjects({
            category: activeCategory,
            search: term,
            limit: PAGE_SIZE,
            offset: 0,
          });
          if (requestId !== requestRef.current) return;
          page.sort((a, b) => b.matchPercentage - a.matchPercentage);
          setProjects(page);
          offsetRef.current = page.length;
          setHasMore(page.length >= PAGE_SIZE);
        }
      } catch {
        if (requestId !== requestRef.current) return;
        setError('No se pudieron cargar los proyectos.');
        setProjects([]);
        setHasMore(false);
      } finally {
        if (requestId === requestRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [repository],
  );

  const loadChallenges = useCallback(async () => {
    setLoading(true);
    try {
      const data = await communityRepo.getChallenges({
        area: selectedCategory && selectedCategory !== FOR_YOU_CATEGORY ? selectedCategory : undefined,
        search,
      });
      setChallenges(data);
    } catch {
      setChallenges([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [communityRepo, selectedCategory, search]);

  const load = useCallback(
    (options?: { category?: string | null; term?: string; pull?: boolean }) => {
      if (mode === 'projects') {
        loadProjects(options);
      } else {
        loadChallenges();
      }
    },
    [mode, loadProjects, loadChallenges],
  );

  useEffect(() => {
    load();
  }, [mode, load]);

  useFocusEffect(
    useCallback(() => {
      load();
      return () => {
        if (debounceRef.current) clearTimeout(debounceRef.current);
      };
    }, [load]),
  );

  const selectCategory = (category: string) => {
    if (categoryRef.current === category) {
      // Toggle off
      categoryRef.current = null;
      setSelectedCategory(null);
      load({ category: null });
      return;
    }
    categoryRef.current = category;
    setSelectedCategory(category);
    load({ category });
  };

  const changeSearch = (value: string) => {
    setSearch(value);
    searchRef.current = value;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => load({ term: value }), 350);
  };

  const userName = user?.name ? user.name.split(' ')[0].toUpperCase() : 'ESTUDIANTE';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Top Brand Bar with Icons */}
      <View style={styles.topBar}>
        <Text style={styles.brandTitle}>
          proyéctate<Text style={{ color: colors.accentOrange }}>.</Text>
        </Text>
        <View style={styles.topIcons}>
          <Pressable
            style={styles.iconCircle}
            onPress={() => navigation.navigate('Notifications')}
          >
            <MaterialCommunityIcons name="bell-outline" size={20} color={colors.text} />
            {hasUnread ? <View style={styles.notificationDot} /> : null}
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
            {hasUnreadMessages ? <View style={styles.notificationDot} /> : null}
          </Pressable>
          <Pressable onPress={() => navigation.navigate('Profile')}>
            <Avatar url={avatarUrl} name={user?.name} size={36} />
          </Pressable>
        </View>
      </View>

      <FlatList
        data={mode === 'projects' ? (projects as any[]) : (challenges as any[])}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load({ pull: true });
            }}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
        ListHeaderComponent={
          <View>
            <Text style={styles.kicker}>HOLA, {userName}</Text>
            <Text style={styles.greetingTitle}>¿Qué quieres descubrir hoy?</Text>

            {/* Search Bar */}
            <View style={styles.searchContainer}>
              <MaterialCommunityIcons name="magnify" size={20} color={colors.muted} />
              <TextInput
                placeholder={
                  mode === 'projects'
                    ? 'Busca ideas, proyectos, personas...'
                    : 'Busca retos, áreas o intereses...'
                }
                value={search}
                onChangeText={changeSearch}
                style={styles.searchInput}
                underlineColor="transparent"
                activeUnderlineColor="transparent"
              />
              <Pressable style={styles.filterBtn}>
                <MaterialCommunityIcons
                  name="tune-variant"
                  size={18}
                  color={colors.white}
                />
              </Pressable>
            </View>

            {/* Mode Switch: Proyectos vs Retos e iniciativas */}
            <View style={styles.modeSegment}>
              <Pressable
                style={[
                  styles.modeTab,
                  mode === 'projects' && styles.modeTabActive,
                ]}
                onPress={() => setMode('projects')}
              >
                <Text
                  style={[
                    styles.modeTabText,
                    mode === 'projects' && styles.modeTabTextActive,
                  ]}
                >
                  Proyectos
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.modeTab,
                  mode === 'challenges' && styles.modeTabActive,
                ]}
                onPress={() => setMode('challenges')}
              >
                <Text
                  style={[
                    styles.modeTabText,
                    mode === 'challenges' && styles.modeTabTextActive,
                  ]}
                >
                  Retos e iniciativas
                </Text>
              </Pressable>
            </View>

            {/* "Lo que te mueve" 4 themes */}
            <Text style={styles.sectionHeader}>EXPLORA POR</Text>
            <Text style={styles.sectionTitle}>Lo que te mueve</Text>

            <View style={styles.themesRow}>
              {FIGMA_THEMES.map((theme) => {
                const isSelected = selectedCategory === theme.id;
                return (
                  <Pressable
                    key={theme.id}
                    style={[
                      styles.themeCard,
                      isSelected && styles.themeCardSelected,
                    ]}
                    onPress={() => selectCategory(theme.id)}
                  >
                    <View
                      style={[
                        styles.themeIconCircle,
                        isSelected && { backgroundColor: '#F3E8FF' },
                      ]}
                    >
                      <MaterialCommunityIcons
                        name={theme.icon}
                        size={22}
                        color={isSelected ? colors.primary : colors.textSoft}
                      />
                    </View>
                    <Text
                      style={[
                        styles.themeText,
                        isSelected && { color: colors.primary, fontWeight: '800' },
                      ]}
                    >
                      {theme.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.divider} />

            <View style={styles.resultsHeader}>
              <Text style={styles.resultsKicker}>
                {mode === 'projects'
                  ? `${projects.length} RESULTADOS`
                  : `${challenges.length} RETOS PARA EXPLORAR`}
              </Text>
              <Text style={styles.resultsTitle}>
                {mode === 'projects'
                  ? 'Proyectos encontrados'
                  : 'Retos de la comunidad'}
              </Text>
            </View>

            {loading && !(mode === 'projects' ? projects.length : challenges.length) ? (
              <View style={styles.state}>
                <ActivityIndicator color={colors.primary} />
              </View>
            ) : null}
          </View>
        }
        renderItem={({ item }) =>
          mode === 'projects' ? (
            <View style={{ marginBottom: 16 }}>
              <ProjectCard
                project={item as Project}
                onOpen={() =>
                  navigation.navigate('ProjectDetail', { projectId: item.id })
                }
              />
            </View>
          ) : (
            <ChallengeCard
              challenge={item as CommunityChallenge}
              onOpen={() =>
                navigation.navigate('CommunityChallengeDetail', {
                  challengeId: item.id,
                })
              }
            />
          )
        }
        ListEmptyComponent={
          !loading ? (
            <View style={{ alignItems: 'center', paddingVertical: 40, paddingHorizontal: 24 }}>
              <MaterialCommunityIcons
                name={mode === 'projects' ? 'lightbulb-outline' : 'flag-outline'}
                size={48}
                color={colors.muted}
              />
              <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text, marginTop: 12 }}>
                {mode === 'projects' ? 'No hay proyectos disponibles' : 'No hay retos aún'}
              </Text>
              <Text
                style={{
                  fontSize: 13,
                  color: colors.muted,
                  textAlign: 'center',
                  marginTop: 6,
                  lineHeight: 18,
                }}
              >
                {mode === 'projects'
                  ? 'Aún no se han publicado proyectos en esta área. ¡Sé el primero en crear uno!'
                  : 'No se encontraron retos en la base de datos. Comparte una pregunta o reto con la comunidad.'}
              </Text>
            </View>
          ) : null
        }
      />
    </SafeAreaView>
  );
}

function ChallengeCard({
  challenge,
  onOpen,
}: {
  challenge: CommunityChallenge;
  onOpen: () => void;
}) {
  return (
    <Pressable style={styles.challengeCard} onPress={onOpen}>
      <View style={styles.challengeCardTop}>
        <Text style={styles.challengeArea}>{challenge.area.toUpperCase()}</Text>
        <Text style={styles.challengeDate}>
          {challenge.createdAt.toLocaleDateString()}
        </Text>
      </View>
      <Text style={styles.challengeCardTitle}>{challenge.title}</Text>
      <Text style={styles.challengeCardDesc} numberOfLines={2}>
        {challenge.description}
      </Text>

      <View style={styles.guidingBoxMini}>
        <Text style={styles.guidingTextMini} numberOfLines={2}>
          {challenge.guidingQuestion}
        </Text>
      </View>

      <View style={styles.challengeFooter}>
        <View style={styles.challengeAuthor}>
          <Avatar url={challenge.authorAvatarUrl} name={challenge.authorName} size={24} />
          <Text style={styles.authorNameText}>{challenge.authorName}</Text>
        </View>
        <View style={styles.likesPill}>
          <MaterialCommunityIcons name="heart-outline" size={16} color={colors.error} />
          <Text style={styles.likesCountText}>{challenge.likesCount}</Text>
        </View>
      </View>
    </Pressable>
  );
}

function ProjectCard({
  project,
  onOpen,
}: {
  project: Project;
  onOpen: () => void;
}) {
  return (
    <Pressable onPress={onOpen}>
      <Card style={styles.card}>
      {project.imageUrl ? (
        <View style={styles.imageContainer}>
          <Image
            source={{ uri: project.imageUrl }}
            style={styles.cardImage}
            resizeMode="cover"
          />
          <View style={styles.statusPill}>
            <Text style={styles.statusPillText}>Buscando equipo</Text>
          </View>
          <View style={styles.bookmarkBtn}>
            <MaterialCommunityIcons name="bookmark-outline" size={18} color={colors.text} />
          </View>
        </View>
      ) : null}

      <View style={{ padding: 16 }}>
        <Text style={styles.cardArea}>
          {project.categories[0]?.toUpperCase() || 'SOSTENIBILIDAD'}
        </Text>
        <Text style={styles.title}>{project.title}</Text>
        <Text style={styles.description} numberOfLines={2}>
          {project.description}
        </Text>

        <View style={styles.authorRow}>
          <Text style={styles.authorText}>
            {project.authorName || 'Tutor del proyecto'}
          </Text>
          <Text style={styles.participantsText}>
            {project.members.length + 1} participantes
          </Text>
        </View>

        <Pressable onPress={onOpen} style={styles.viewProjectLink}>
          <Text style={styles.viewProjectText}>Ver proyecto</Text>
          <MaterialCommunityIcons name="chevron-right" size={18} color={colors.primary} />
        </Pressable>
      </View>
    </Card>
  </Pressable>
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
    paddingHorizontal: 22,
    paddingVertical: 12,
  },
  brandTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: colors.text,
    letterSpacing: -0.5,
  },
  topIcons: {
    flexDirection: 'row',
    alignItems: 'center',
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
  notificationDot: {
    position: 'absolute',
    top: 9,
    right: 10,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.accentOrange,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  kicker: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1.2,
    color: colors.primary,
    marginTop: 8,
  },
  greetingTitle: {
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: -0.5,
    color: colors.text,
    marginTop: 4,
    lineHeight: 32,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 18,
    paddingLeft: 14,
    paddingRight: 6,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 16,
  },
  searchInput: {
    flex: 1,
    backgroundColor: 'transparent',
    fontSize: 13,
    height: 40,
  },
  filterBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeSegment: {
    flexDirection: 'row',
    backgroundColor: colors.chipBg,
    borderRadius: 16,
    padding: 4,
    marginTop: 18,
  },
  modeTab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  modeTabActive: {
    backgroundColor: colors.white,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  modeTabText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.muted,
  },
  modeTabTextActive: {
    color: colors.primary,
  },
  sectionHeader: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    color: colors.primary,
    marginTop: 22,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: colors.text,
    marginTop: 2,
  },
  themesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  themeCard: {
    width: '23%',
    backgroundColor: colors.white,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  themeCardSelected: {
    borderColor: colors.primary,
    backgroundColor: '#FAF5FF',
  },
  themeIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.chipBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  themeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSoft,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 20,
  },
  resultsHeader: {
    marginBottom: 14,
  },
  resultsKicker: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    color: colors.primary,
  },
  resultsTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: colors.text,
    marginTop: 2,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  imageContainer: {
    position: 'relative',
    height: 170,
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  statusPill: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.text,
  },
  bookmarkBtn: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardArea: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: '#00897B',
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
    marginTop: 4,
  },
  description: {
    fontSize: 13,
    color: colors.muted,
    lineHeight: 18,
    marginTop: 6,
  },
  authorRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  authorText: {
    fontSize: 12,
    color: colors.textSoft,
    fontWeight: '600',
  },
  participantsText: {
    fontSize: 12,
    color: colors.muted,
  },
  viewProjectLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
    gap: 4,
  },
  viewProjectText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.primary,
  },
  challengeCard: {
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
  challengeCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  challengeArea: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.accentOrange,
    letterSpacing: 0.8,
  },
  challengeDate: {
    fontSize: 11,
    color: colors.muted,
  },
  challengeCardTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
    marginTop: 8,
    lineHeight: 22,
  },
  challengeCardDesc: {
    fontSize: 13,
    color: colors.textSoft,
    lineHeight: 18,
    marginTop: 6,
  },
  guidingBoxMini: {
    backgroundColor: '#F3E8FF',
    borderRadius: 12,
    padding: 10,
    marginTop: 10,
  },
  guidingTextMini: {
    fontSize: 12,
    color: colors.primaryDark,
    fontWeight: '600',
    lineHeight: 16,
  },
  challengeFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  challengeAuthor: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  authorNameText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
  },
  likesPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  likesCountText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.muted,
  },
  state: {
    alignItems: 'center',
    paddingVertical: 32,
  },
});
