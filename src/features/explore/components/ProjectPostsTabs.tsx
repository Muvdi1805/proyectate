import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { colors } from '@/src/core/theme/colors';
import { ExploreRepository } from '@/src/features/explore/data/ExploreRepository';
import { ProjectPost } from '@/src/features/explore/domain/models';
import { Avatar } from '@/src/ui/components';
import { useFeedback } from '@/src/ui/feedback';

interface Props {
  repository: ExploreRepository;
  projectId: string;
  /** Owner id, to label the leader's posts. */
  ownerId: string;
  /** Current user id ('' when not signed in). */
  myId: string;
  /** Owner or accepted member: can publish updates and reply. */
  isTeam: boolean;
}

function formatDate(date: Date): string {
  if (!date.getTime()) return '';
  const diffMin = Math.round((Date.now() - date.getTime()) / 60000);
  if (diffMin < 1) return 'ahora';
  if (diffMin < 60) return `hace ${diffMin} min`;
  if (diffMin < 60 * 24) return `hace ${Math.round(diffMin / 60)} h`;
  return date.toLocaleDateString();
}

/** Loads the project's posts and reloads after each publish. */
function useProjectPosts(repository: ExploreRepository, projectId: string) {
  const [posts, setPosts] = useState<ProjectPost[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setPosts(await repository.getProjectPosts(projectId));
    } finally {
      setLoading(false);
    }
  }, [repository, projectId]);

  useEffect(() => {
    load();
  }, [load]);

  return { posts, setPosts, loading };
}

function Composer({
  placeholder,
  buttonLabel,
  onSubmit,
  autoFocus,
}: {
  placeholder: string;
  buttonLabel: string;
  onSubmit: (text: string) => Promise<void>;
  autoFocus?: boolean;
}) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  const submit = async () => {
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      await onSubmit(text.trim());
      setText('');
    } catch {
      // The caller shows the error.
    } finally {
      setSending(false);
    }
  };

  return (
    <View style={styles.composer}>
      <TextInput
        value={text}
        onChangeText={setText}
        placeholder={placeholder}
        placeholderTextColor={colors.subtle}
        multiline
        autoFocus={autoFocus}
        style={styles.composerInput}
      />
      <Pressable
        style={[styles.composerBtn, (!text.trim() || sending) && { opacity: 0.5 }]}
        disabled={!text.trim() || sending}
        onPress={submit}
      >
        {sending ? (
          <ActivityIndicator size="small" color={colors.white} />
        ) : (
          <Text style={styles.composerBtnText}>{buttonLabel}</Text>
        )}
      </Pressable>
    </View>
  );
}

function PostHeader({
  post,
  ownerId,
  isTeamAuthor,
  size = 34,
}: {
  post: ProjectPost;
  ownerId: string;
  isTeamAuthor: boolean;
  size?: number;
}) {
  const label = post.authorId === ownerId ? 'Líder' : isTeamAuthor ? 'Equipo' : null;
  return (
    <View style={styles.postHeader}>
      <Avatar name={post.authorName} size={size} />
      <View style={{ flex: 1 }}>
        <View style={styles.nameRow}>
          <Text style={styles.authorName} numberOfLines={1}>
            {post.authorName}
          </Text>
          {label ? (
            <View style={styles.teamBadge}>
              <Text style={styles.teamBadgeText}>{label}</Text>
            </View>
          ) : null}
        </View>
        <Text style={styles.postDate}>{formatDate(post.createdAt)}</Text>
      </View>
    </View>
  );
}

function Empty({ icon, title, desc }: { icon: string; title: string; desc: string }) {
  return (
    <View style={styles.empty}>
      <MaterialCommunityIcons
        name={icon as React.ComponentProps<typeof MaterialCommunityIcons>['name']}
        size={36}
        color={colors.primary}
      />
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyDesc}>{desc}</Text>
    </View>
  );
}

/** "Avances": everyone reads, only the team publishes. */
export function ProjectUpdatesTab({ repository, projectId, ownerId, isTeam }: Props) {
  const { showSuccess, showError } = useFeedback();
  const { posts, setPosts, loading } = useProjectPosts(repository, projectId);

  const updates = useMemo(
    () => posts.filter((p) => p.kind === 'update').reverse(),
    [posts],
  );

  const publish = async (text: string) => {
    try {
      const created = await repository.createProjectUpdate(projectId, text);
      setPosts((curr) => [...curr, created]);
      showSuccess('Avance publicado', 'La comunidad ya puede ver cómo va el proyecto.');
    } catch (error) {
      showError('No se pudo publicar el avance', error);
      throw error;
    }
  };

  return (
    <View>
      {isTeam ? (
        <Composer
          placeholder="Cuenta cómo va el proyecto: logros, prototipos, resultados..."
          buttonLabel="Publicar avance"
          onSubmit={publish}
        />
      ) : null}

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 24 }} />
      ) : updates.length === 0 ? (
        <Empty
          icon="chart-timeline-variant"
          title="Aún no hay avances"
          desc={
            isTeam
              ? 'Publica el primer avance para mostrar cómo va el proyecto.'
              : 'El equipo todavía no ha compartido avances.'
          }
        />
      ) : (
        updates.map((post) => (
          <View key={post.id} style={styles.card}>
            <PostHeader post={post} ownerId={ownerId} isTeamAuthor />
            <Text style={styles.content}>{post.content}</Text>
          </View>
        ))
      )}
    </View>
  );
}

/** "Comunidad": anyone comments, only the team replies. */
export function ProjectCommunityTab({ repository, projectId, ownerId, myId, isTeam }: Props) {
  const { showSuccess, showError } = useFeedback();
  const { posts, setPosts, loading } = useProjectPosts(repository, projectId);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);

  const comments = useMemo(
    () => posts.filter((p) => p.kind === 'comment').reverse(),
    [posts],
  );
  const repliesByComment = useMemo(() => {
    const map = new Map<string, ProjectPost[]>();
    for (const post of posts) {
      if (post.kind !== 'reply' || !post.parentId) continue;
      map.set(post.parentId, [...(map.get(post.parentId) ?? []), post]);
    }
    return map;
  }, [posts]);

  const comment = async (text: string) => {
    try {
      const created = await repository.createProjectComment(projectId, text);
      setPosts((curr) => [...curr, created]);
      showSuccess('Comentario publicado', 'El equipo podrá leer tu opinión.');
    } catch (error) {
      showError('No se pudo publicar', error);
      throw error;
    }
  };

  const reply = async (commentId: string, text: string) => {
    try {
      const created = await repository.replyToProjectComment(projectId, commentId, text);
      setPosts((curr) => [...curr, created]);
      setReplyingTo(null);
    } catch (error) {
      showError('No se pudo responder', error);
      throw error;
    }
  };

  return (
    <View>
      {myId ? (
        <Composer
          placeholder="¿Qué te parece el proyecto? Comparte una opinión o una idea..."
          buttonLabel="Comentar"
          onSubmit={comment}
        />
      ) : (
        <Text style={styles.hint}>Inicia sesión para comentar.</Text>
      )}

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 24 }} />
      ) : comments.length === 0 ? (
        <Empty
          icon="account-group"
          title="Sé el primero en opinar"
          desc="Comparte ideas o retroalimentación para ayudar al equipo."
        />
      ) : (
        comments.map((post) => {
          const replies = repliesByComment.get(post.id) ?? [];
          return (
            <View key={post.id} style={styles.card}>
              <PostHeader post={post} ownerId={ownerId} isTeamAuthor={false} />
              <Text style={styles.content}>{post.content}</Text>

              {replies.map((r) => (
                <View key={r.id} style={styles.reply}>
                  <PostHeader post={r} ownerId={ownerId} isTeamAuthor size={28} />
                  <Text style={styles.content}>{r.content}</Text>
                </View>
              ))}

              {isTeam ? (
                replyingTo === post.id ? (
                  <View style={{ marginTop: 10 }}>
                    <Composer
                      placeholder={`Responder a ${post.authorName}...`}
                      buttonLabel="Responder"
                      onSubmit={(text) => reply(post.id, text)}
                      autoFocus
                    />
                    <Pressable onPress={() => setReplyingTo(null)}>
                      <Text style={styles.cancelText}>Cancelar</Text>
                    </Pressable>
                  </View>
                ) : (
                  <Pressable style={styles.replyBtn} onPress={() => setReplyingTo(post.id)}>
                    <MaterialCommunityIcons name="reply-outline" size={16} color={colors.primary} />
                    <Text style={styles.replyBtnText}>Responder</Text>
                  </Pressable>
                )
              ) : null}
            </View>
          );
        })
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  composer: {
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    marginBottom: 16,
  },
  composerInput: {
    minHeight: 60,
    fontSize: 14,
    color: colors.text,
    textAlignVertical: 'top',
  },
  composerBtn: {
    alignSelf: 'flex-end',
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 9,
    marginTop: 8,
    minWidth: 110,
    alignItems: 'center',
  },
  composerBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.white,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 12,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  authorName: {
    fontSize: 13.5,
    fontWeight: '800',
    color: colors.text,
    flexShrink: 1,
  },
  teamBadge: {
    backgroundColor: '#F3E8FF',
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  teamBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: colors.primary,
  },
  postDate: {
    fontSize: 11.5,
    color: colors.muted,
    marginTop: 1,
  },
  content: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSoft,
    marginTop: 10,
  },
  reply: {
    marginTop: 12,
    marginLeft: 14,
    paddingLeft: 12,
    borderLeftWidth: 2,
    borderLeftColor: '#E1BEE7',
  },
  replyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    marginTop: 12,
  },
  replyBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.primary,
  },
  cancelText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.muted,
    textAlign: 'right',
    marginTop: -6,
  },
  hint: {
    fontSize: 12.5,
    color: colors.muted,
    marginBottom: 14,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
    marginTop: 12,
  },
  emptyDesc: {
    fontSize: 13,
    color: colors.muted,
    textAlign: 'center',
    maxWidth: 280,
    marginTop: 6,
    lineHeight: 18,
  },
});
