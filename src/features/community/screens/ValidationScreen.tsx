import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { CompositeScreenProps, useFocusEffect } from '@react-navigation/native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActionSheetIOS,
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { pickAndUploadImage, takeAndUploadPhoto } from '@/src/core/cloudinary/upload';
import { useDI } from '@/src/core/di/DIProvider';
import { TOKENS } from '@/src/core/di/tokens';
import { colors } from '@/src/core/theme/colors';
import { useAuth } from '@/src/features/auth/AuthContext';
import { CommunityRepository } from '@/src/features/community/data/CommunityRepository';
import { ValidationPost } from '@/src/features/community/domain/models';
import { useAvatarUrl } from '@/src/features/profile/useAvatarUrl';
import { useUnreadNotifications } from '@/src/features/social/hooks/useUnreadNotifications';
import { useUnreadMessages } from '@/src/features/social/hooks/useUnreadMessages';
import { RootStackParamList, TabParamList } from '@/src/navigation/types';
import { Avatar } from '@/src/ui/components';
import { useDialog } from '@/src/ui/dialogs';
import { useFeedback } from '@/src/ui/feedback';

type Props = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, 'Validate'>,
  NativeStackScreenProps<RootStackParamList>
>;

const FILTERS = ['Para ti', 'Recientes', 'Preguntas', 'Encuestas'];

type MenuAction = 'share' | 'hide' | 'report' | 'delete';
const MENU_OPTIONS: Record<
  MenuAction,
  {
    key: MenuAction;
    icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
    label: string;
  }
> = {
  share: { key: 'share', icon: 'send-outline', label: 'Compartir' },
  hide: { key: 'hide', icon: 'eye-off-outline', label: 'Ocultar publicación' },
  report: { key: 'report', icon: 'flag-outline', label: 'Reportar' },
  delete: { key: 'delete', icon: 'trash-can-outline', label: 'Eliminar publicación' },
};

export default function ValidationScreen({ navigation }: Props) {
  const { user } = useAuth();
  const di = useDI();
  const repo = useMemo(
    () => di.resolve<CommunityRepository>(TOKENS.CommunityRepo),
    [di],
  );
  const { showSuccess, showError } = useFeedback();

  const [posts, setPosts] = useState<ValidationPost[]>([]);
  const [filter, setFilter] = useState('Para ti');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { hasUnread } = useUnreadNotifications();
  const { hasUnreadMessages } = useUnreadMessages();

  // Modal State
  const [modalVisible, setModalVisible] = useState(false);
  const [postTitle, setPostTitle] = useState('');
  const [postContent, setPostContent] = useState('');
  const [postImageUrl, setPostImageUrl] = useState('');
  const [uploadingPostImage, setUploadingPostImage] = useState(false);
  const [isPoll, setIsPoll] = useState(false);
  const [pollOptions, setPollOptions] = useState(['', '']);
  const [submitting, setSubmitting] = useState(false);

  // "..." menu state
  const [menuPost, setMenuPost] = useState<ValidationPost | null>(null);
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(new Set());
  const { confirm } = useDialog();
  const myId = user?.userId || user?.id || '';
  const myAvatarUrl = useAvatarUrl();

  const load = useCallback(async () => {
    try {
      const data = await repo.getValidationPosts(filter);
      setPosts(data);
    } catch {
      setPosts([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filter, repo]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const handleVote = async (post: ValidationPost, optionIdx: number) => {
    try {
      const updated = await repo.votePoll(post.id, optionIdx);
      setPosts((curr) => curr.map((p) => (p.id === post.id ? updated : p)));
      showSuccess('¡Voto registrado!', 'Tu opinión fue sumada a la encuesta.');
    } catch {
      // ignore
    }
  };

  const handleLike = async (post: ValidationPost) => {
    try {
      const updated = await repo.toggleLikePost(post.id);
      setPosts((curr) => curr.map((p) => (p.id === post.id ? updated : p)));
    } catch {
      // ignore
    }
  };

  const handleShare = async (post: ValidationPost) => {
    try {
      await Share.share({
        message: `¡Mira esta validación de ${post.teamName} en Proyéctate!\n${post.title}\n${post.content}`,
      });
    } catch {
      // ignore
    }
  };

  const handleMenuAction = async (action: MenuAction) => {
    const post = menuPost;
    setMenuPost(null);
    if (!post) return;

    if (action === 'share') {
      handleShare(post);
    } else if (action === 'hide') {
      setHiddenIds((curr) => new Set(curr).add(post.id));
      showSuccess('Publicación oculta', 'Ya no verás esta publicación en tu feed.');
    } else if (action === 'report') {
      showSuccess('Reporte enviado', 'Gracias, revisaremos esta publicación.');
    } else if (action === 'delete') {
      const ok = await confirm({
        title: 'Eliminar publicación',
        message: `¿Eliminar "${post.title}"? Esta acción no se puede deshacer.`,
        confirmText: 'Eliminar',
        danger: true,
      });
      if (!ok) return;
      try {
        await repo.deleteValidationPost(post.id);
        setPosts((curr) => curr.filter((p) => p.id !== post.id));
        showSuccess('Publicación eliminada', 'Tu publicación fue eliminada.');
      } catch (err) {
        showError('No se pudo eliminar', err);
      }
    }
  };

  const visiblePosts = useMemo(
    () => posts.filter((p) => !hiddenIds.has(p.id)),
    [posts, hiddenIds],
  );

  const handleCreatePost = async () => {
    if (!postContent.trim() || submitting) return;
    setSubmitting(true);
    try {
      const created = await repo.createValidationPost({
        title: postTitle.trim() || 'Nuevo avance',
        content: postContent.trim(),
        imageUrl: postImageUrl || undefined,
        kind: isPoll ? 'poll' : 'update',
        pollOptions: isPoll ? pollOptions.filter(Boolean) : undefined,
      });
      setPosts((curr) => [created, ...curr]);
      setModalVisible(false);
      setPostTitle('');
      setPostContent('');
      setPostImageUrl('');
      setIsPoll(false);
      setPollOptions(['', '']);
      showSuccess('Publicado', 'Tu aporte ya es visible en la comunidad.');
    } catch (err) {
      showError('Error al publicar avance', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePickPostImage = () => {
    const doUpload = async (source: 'gallery' | 'camera') => {
      setUploadingPostImage(true);
      try {
        const result =
          source === 'camera'
            ? await takeAndUploadPhoto({ aspect: [4, 3], quality: 0.85 })
            : await pickAndUploadImage({ aspect: [4, 3], quality: 0.85 });
        if (result.success) {
          setPostImageUrl(result.url);
        } else if (
          result.error !== 'Selección cancelada.' &&
          result.error !== 'Captura cancelada.'
        ) {
          showError('Error al subir imagen', result.error);
        }
      } finally {
        setUploadingPostImage(false);
      }
    };

    // Alert/ActionSheet with buttons don't exist on web: open the file picker.
    if (Platform.OS === 'web') {
      doUpload('gallery');
    } else if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: ['Cancelar', 'Elegir de la galería', 'Tomar foto'], cancelButtonIndex: 0 },
        (idx) => {
          if (idx === 1) doUpload('gallery');
          if (idx === 2) doUpload('camera');
        },
      );
    } else {
      Alert.alert('Subir foto del avance', 'Elige de dónde quieres cargar la foto:', [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Galería', onPress: () => doUpload('gallery') },
        { text: 'Cámara', onPress: () => doUpload('camera') },
      ]);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Brand Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.kicker}>COMPARTE · APRENDE · MEJORA</Text>
          <Text style={styles.title}>Validar</Text>
        </View>
        <View style={styles.headerIcons}>
          <Pressable
            style={styles.iconCircle}
            onPress={() => navigation.navigate('Notifications')}
          >
            <MaterialCommunityIcons name="bell-outline" size={21} color={colors.text} />
            {hasUnread ? <View style={styles.unreadDot} /> : null}
          </Pressable>
          <Pressable
            style={styles.iconCircle}
            onPress={() => navigation.navigate('Messages')}
          >
            <MaterialCommunityIcons
              name="message-text-outline"
              size={21}
              color={colors.text}
            />
            {hasUnreadMessages ? <View style={styles.unreadDot} /> : null}
          </Pressable>
        </View>
      </View>

      {/* Input Banner to create an update */}
      <View style={styles.inputCard}>
        <Avatar url={myAvatarUrl ?? user?.avatarUrl} name={user?.name} size={36} />
        <Pressable
          style={styles.inputFakeField}
          onPress={() => setModalVisible(true)}
        >
          <Text style={styles.inputFakePlaceholder}>
            Comparte un avance o una pregunta...
          </Text>
        </Pressable>
        <Pressable
          style={styles.plusBtn}
          onPress={() => setModalVisible(true)}
        >
          <MaterialCommunityIcons name="plus" size={20} color={colors.primary} />
        </Pressable>
      </View>

      {/* Filter Chips */}
      <View style={styles.filtersRow}>
        {FILTERS.map((f) => {
          const sel = f === filter;
          return (
            <Pressable
              key={f}
              style={[styles.filterChip, sel && styles.filterChipSel]}
              onPress={() => setFilter(f)}
            >
              <Text style={[styles.filterText, sel && styles.filterTextSel]}>
                {f}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Posts Feed */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={visiblePosts}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.feedList}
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
          renderItem={({ item }) => {
            const totalVotes =
              item.pollOptions?.reduce((acc, curr) => acc + curr.votes, 0) || 0;
            return (
              <View style={styles.postCard}>
                {/* Team Tag Header */}
                <View style={styles.postTop}>
                  <View style={styles.teamBadge}>
                    <Text style={styles.teamBadgeText}>
                      {item.teamName.slice(0, 2).toUpperCase()}
                    </Text>
                  </View>
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text style={styles.teamName}>{item.teamName}</Text>
                    <Text style={styles.postTime}>
                      {item.createdAt.toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </Text>
                  </View>
                  <Pressable
                    hitSlop={10}
                    style={styles.dotsBtn}
                    onPress={() => setMenuPost(item)}
                    accessibilityLabel="Más opciones"
                  >
                    <MaterialCommunityIcons
                      name="dots-horizontal"
                      size={20}
                      color={colors.muted}
                    />
                  </Pressable>
                </View>

                {/* Content */}
                <Text style={styles.postTitle}>{item.title}</Text>
                <Text style={styles.postContent}>{item.content}</Text>

                {/* Optional Image */}
                {item.imageUrl ? (
                  <Image
                    source={{ uri: item.imageUrl }}
                    style={styles.postImage}
                    resizeMode="cover"
                  />
                ) : null}

                {/* Poll Options (if kind === 'poll') */}
                {item.kind === 'poll' && item.pollOptions ? (
                  <View style={styles.pollContainer}>
                    {item.pollOptions.map((opt, idx) => {
                      const pct = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
                      const isVoted = item.userVotedIndex === idx;
                      return (
                        <Pressable
                          key={idx}
                          style={[styles.pollOption, isVoted && styles.pollOptionVoted]}
                          onPress={() => handleVote(item, idx)}
                          disabled={item.userVotedIndex !== undefined}
                        >
                          <Text
                            style={[
                              styles.pollOptionText,
                              isVoted && { color: colors.primary, fontWeight: '700' },
                            ]}
                          >
                            {opt.text}
                          </Text>
                          {item.userVotedIndex !== undefined ? (
                            <Text style={styles.pollPctText}>{pct}%</Text>
                          ) : null}
                        </Pressable>
                      );
                    })}
                    {item.userVotedIndex !== undefined ? (
                      <Text style={styles.pollFooter}>
                        ¡Voto registrado! · {totalVotes} votos
                      </Text>
                    ) : null}
                  </View>
                ) : null}

                {/* Action Bar */}
                <View style={styles.postActions}>
                  <Pressable
                    style={styles.actionBtn}
                    onPress={() => handleLike(item)}
                  >
                    <MaterialCommunityIcons
                      name={item.likedByMe ? 'heart' : 'heart-outline'}
                      size={18}
                      color={item.likedByMe ? colors.error : colors.textSoft}
                    />
                    <Text style={styles.actionCount}>{item.likesCount}</Text>
                  </Pressable>

                  <Pressable
                    style={styles.actionBtn}
                    onPress={() =>
                      showSuccess('Comentarios', 'Próximamente hilo completo.')
                    }
                  >
                    <MaterialCommunityIcons
                      name="comment-outline"
                      size={18}
                      color={colors.textSoft}
                    />
                    <Text style={styles.actionCount}>{item.commentsCount}</Text>
                  </Pressable>

                  <Pressable
                    style={styles.actionBtn}
                    onPress={() => handleShare(item)}
                  >
                    <MaterialCommunityIcons
                      name="send-outline"
                      size={18}
                      color={colors.textSoft}
                    />
                    <Text style={styles.actionCount}>Compartir</Text>
                  </Pressable>
                </View>
              </View>
            );
          }}
        />
      )}

      {/* Modal: "..." options for a post */}
      <Modal
        visible={!!menuPost}
        animationType="fade"
        transparent
        onRequestClose={() => setMenuPost(null)}
      >
        <Pressable style={styles.menuOverlay} onPress={() => setMenuPost(null)}>
          <Pressable style={styles.menuSheet} onPress={() => {}}>
            <Text style={styles.menuTitle} numberOfLines={1}>
              {menuPost?.title}
            </Text>
            {[
              MENU_OPTIONS.share,
              MENU_OPTIONS.hide,
              menuPost && menuPost.authorId === myId
                ? MENU_OPTIONS.delete
                : MENU_OPTIONS.report,
            ].map((opt) => {
              const danger = opt.key === 'delete' || opt.key === 'report';
              return (
                <Pressable
                  key={opt.key}
                  style={styles.menuItem}
                  onPress={() => handleMenuAction(opt.key)}
                >
                  <MaterialCommunityIcons
                    name={opt.icon}
                    size={20}
                    color={danger ? colors.error : colors.text}
                  />
                  <Text style={[styles.menuItemText, danger && { color: colors.error }]}>
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
            <Pressable style={styles.menuCancel} onPress={() => setMenuPost(null)}>
              <Text style={styles.menuCancelText}>Cancelar</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Modal: Compartir Avance */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Compartir avance</Text>
              <Pressable onPress={() => setModalVisible(false)}>
                <MaterialCommunityIcons name="close" size={22} color={colors.text} />
              </Pressable>
            </View>

            <TextInput
              placeholder="Título breve (opcional)..."
              placeholderTextColor={colors.subtle}
              value={postTitle}
              onChangeText={setPostTitle}
              style={styles.modalTitleInput}
            />

            <TextInput
              placeholder="¿Qué aprendiste? ¿En qué necesitas ayuda?"
              placeholderTextColor={colors.subtle}
              value={postContent}
              onChangeText={setPostContent}
              style={styles.modalTextArea}
              multiline
            />

            {/* Image preview (when not poll) */}
            {!isPoll && postImageUrl ? (
              <View style={styles.postImagePreview}>
                <Image source={{ uri: postImageUrl }} style={styles.postImageThumb} resizeMode="cover" />
                <Pressable style={styles.postImageRemove} onPress={() => setPostImageUrl('')}>
                  <MaterialCommunityIcons name="close-circle" size={22} color={colors.white} />
                </Pressable>
              </View>
            ) : null}

            {/* Poll toggling and fields */}
            {isPoll ? (
              <View style={styles.modalPollBox}>
                <Text style={styles.modalPollLabel}>OPCIONES DE ENCUESTA</Text>
                {pollOptions.map((opt, idx) => (
                  <TextInput
                    key={idx}
                    placeholder={`Opción ${idx + 1}...`}
                    placeholderTextColor={colors.subtle}
                    value={opt}
                    onChangeText={(val) => {
                      const next = [...pollOptions];
                      next[idx] = val;
                      setPollOptions(next);
                    }}
                    style={styles.pollInput}
                  />
                ))}
                {pollOptions.length < 4 ? (
                  <Pressable
                    style={styles.addOptionBtn}
                    onPress={() => setPollOptions((curr) => [...curr, ''])}
                  >
                    <Text style={styles.addOptionText}>+ Agregar opción</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}

            <View style={styles.modalToolbar}>
              <Pressable
                style={[styles.toolBtn, !isPoll && styles.toolBtnActive]}
                onPress={() => setIsPoll(false)}
              >
                <MaterialCommunityIcons
                  name="image-outline"
                  size={18}
                  color={!isPoll ? colors.primary : colors.muted}
                />
                <Text
                  style={[
                    styles.toolBtnText,
                    !isPoll && { color: colors.primary, fontWeight: '700' },
                  ]}
                >
                  Avance
                </Text>
              </Pressable>

              <Pressable
                style={[styles.toolBtn, isPoll && styles.toolBtnActive]}
                onPress={() => setIsPoll(true)}
              >
                <MaterialCommunityIcons
                  name="poll"
                  size={18}
                  color={isPoll ? colors.primary : colors.muted}
                />
                <Text
                  style={[
                    styles.toolBtnText,
                    isPoll && { color: colors.primary, fontWeight: '700' },
                  ]}
                >
                  Encuesta
                </Text>
              </Pressable>

              {/* Image upload button (only for updates, not polls) */}
              {!isPoll ? (
                <Pressable
                  style={styles.toolBtn}
                  onPress={handlePickPostImage}
                  disabled={uploadingPostImage}
                >
                  {uploadingPostImage ? (
                    <ActivityIndicator size={18} color={colors.primary} />
                  ) : (
                    <MaterialCommunityIcons
                      name={postImageUrl ? 'image-check' : 'camera-plus-outline'}
                      size={18}
                      color={postImageUrl ? colors.green : colors.muted}
                    />
                  )}
                  <Text style={[styles.toolBtnText, postImageUrl && { color: colors.green }]}>
                    {postImageUrl ? 'Foto ✓' : 'Foto'}
                  </Text>
                </Pressable>
              ) : null}
            </View>

            <Pressable
              style={[
                styles.publishBtn,
                (!postContent.trim() || submitting) && { opacity: 0.6 },
              ]}
              onPress={handleCreatePost}
              disabled={!postContent.trim() || submitting}
            >
              <Text style={styles.publishBtnText}>
                {submitting ? 'Publicando...' : 'Publicar en la comunidad'}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  dotsBtn: {
    padding: 4,
    borderRadius: 12,
  },
  menuOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'flex-end',
  },
  menuSheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 28,
  },
  menuTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.muted,
    marginBottom: 8,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
  },
  menuItemText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  menuCancel: {
    marginTop: 8,
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: colors.chipBg,
  },
  menuCancelText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.muted,
  },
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
  headerIcons: {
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
  inputCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    marginHorizontal: 20,
    marginTop: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
  },
  inputFakeField: {
    flex: 1,
  },
  inputFakePlaceholder: {
    fontSize: 13,
    color: colors.muted,
  },
  plusBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3E8FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filtersRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginTop: 14,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipSel: {
    backgroundColor: colors.text,
    borderColor: colors.text,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSoft,
  },
  filterTextSel: {
    color: colors.white,
  },
  feedList: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 24,
  },
  postCard: {
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
  postTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  teamBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#80CBC4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  teamBadgeText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.white,
  },
  teamName: {
    fontSize: 13.5,
    fontWeight: '800',
    color: colors.text,
  },
  postTime: {
    fontSize: 11,
    color: colors.muted,
    marginTop: 2,
  },
  postTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
    marginTop: 12,
  },
  postContent: {
    fontSize: 13.5,
    color: colors.textSoft,
    lineHeight: 19,
    marginTop: 6,
  },
  postImage: {
    width: '100%',
    height: 180,
    borderRadius: 14,
    marginTop: 12,
  },
  pollContainer: {
    marginTop: 12,
    gap: 8,
  },
  pollOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: colors.chipBg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pollOptionVoted: {
    borderColor: colors.primary,
    backgroundColor: '#F3E8FF',
  },
  pollOptionText: {
    fontSize: 13,
    color: colors.text,
    fontWeight: '600',
  },
  pollPctText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.primary,
  },
  pollFooter: {
    fontSize: 11.5,
    color: colors.muted,
    marginTop: 4,
    marginLeft: 4,
  },
  postActions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 20,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionCount: {
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.textSoft,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 22,
    paddingBottom: 36,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
  },
  modalTitleInput: {
    fontSize: 14,
    fontWeight: '700',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingVertical: 8,
    color: colors.text,
    marginBottom: 10,
  },
  modalTextArea: {
    height: 100,
    backgroundColor: colors.chipBg,
    borderRadius: 16,
    padding: 14,
    fontSize: 13.5,
    textAlignVertical: 'top',
    color: colors.text,
  },
  modalPollBox: {
    marginTop: 12,
  },
  modalPollLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1,
    color: colors.primary,
    marginBottom: 6,
  },
  pollInput: {
    backgroundColor: colors.chipBg,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: colors.text,
    marginBottom: 6,
  },
  addOptionBtn: {
    alignSelf: 'flex-start',
    paddingVertical: 4,
  },
  addOptionText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  modalToolbar: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 14,
  },
  toolBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: colors.chipBg,
  },
  toolBtnActive: {
    backgroundColor: '#F3E8FF',
  },
  toolBtnText: {
    fontSize: 12.5,
    color: colors.muted,
  },
  publishBtn: {
    marginTop: 20,
    backgroundColor: colors.primary,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  publishBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.white,
  },
  postImagePreview: {
    marginBottom: 10,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  postImageThumb: {
    width: '100%',
    height: 160,
    borderRadius: 12,
  },
  postImageRemove: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 12,
  },
});
