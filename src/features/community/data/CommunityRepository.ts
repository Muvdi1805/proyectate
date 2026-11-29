import AsyncStorage from '@react-native-async-storage/async-storage';

import { DEFAULT_AVATAR } from '@/src/core/roble/constants';
import { RobleService } from '@/src/core/roble/service';
import { generateUuidV4 } from '@/src/core/uuid';
import {
  ChallengeContribution,
  CommunityChallenge,
  ValidationPost,
} from '../domain/models';

const CHALLENGES_STORAGE_KEY = '@proyectate_community_challenges';
const CONTRIBUTIONS_STORAGE_KEY = '@proyectate_challenge_contributions';
const VALIDATIONS_STORAGE_KEY = '@proyectate_validation_posts';

export class CommunityRepository {
  private challengesCache: CommunityChallenge[] | null = null;
  private contributionsCache: Map<string, ChallengeContribution[]> = new Map();
  private validationsCache: ValidationPost[] | null = null;

  constructor(private readonly roble: RobleService) {}

  private get currentUserId(): string {
    return this.roble.currentUserId || 'guest';
  }

  private get currentUserName(): string {
    const cached = this.roble.cachedUser;
    return String(cached?.name ?? cached?.userName ?? 'Colaborador');
  }

  private get currentUserAvatar(): string {
    const cached = this.roble.cachedUser;
    return String(cached?.avatar_url ?? cached?.avatarUrl ?? DEFAULT_AVATAR);
  }

  // ----------------------------------------------------
  // RETOS DE LA COMUNIDAD
  // ----------------------------------------------------

  async getChallenges(filters?: {
    area?: string | null;
    search?: string;
  }): Promise<CommunityChallenge[]> {
    let items = await this.loadChallenges();

    if (filters?.area && filters.area !== 'Todos') {
      const target = filters.area.toLowerCase();
      items = items.filter((c) => c.area.toLowerCase() === target);
    }

    if (filters?.search?.trim()) {
      const q = filters.search.trim().toLowerCase();
      items = items.filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q) ||
          c.guidingQuestion.toLowerCase().includes(q) ||
          c.area.toLowerCase().includes(q),
      );
    }

    return items;
  }

  async getChallengeById(id: string): Promise<CommunityChallenge | null> {
    const list = await this.loadChallenges();
    return list.find((c) => c.id === id) ?? null;
  }

  async createChallenge({
    title,
    area,
    description,
    guidingQuestion,
  }: {
    title: string;
    area: string;
    description: string;
    guidingQuestion: string;
  }): Promise<CommunityChallenge> {
    const newChallenge: CommunityChallenge = {
      id: generateUuidV4(),
      authorId: this.currentUserId,
      authorName: this.currentUserName,
      authorAvatarUrl: this.currentUserAvatar,
      title: title.trim(),
      area: area.trim(),
      description: description.trim(),
      guidingQuestion: guidingQuestion.trim(),
      likesCount: 0,
      likedByMe: false,
      contributionsCount: 0,
      createdAt: new Date(),
    };

    // Try persisting to Roble
    try {
      await this.roble.client.create('community_challenge', {
        id: newChallenge.id,
        author_id: newChallenge.authorId,
        author_name: newChallenge.authorName,
        author_avatar_url: newChallenge.authorAvatarUrl,
        title: newChallenge.title,
        area: newChallenge.area,
        description: newChallenge.description,
        guiding_question: newChallenge.guidingQuestion,
        likes_count: 0,
        created_at: newChallenge.createdAt.toISOString(),
      });
    } catch {
      // Local fallback
    }

    const current = await this.loadChallenges();
    const updated = [newChallenge, ...current];
    this.challengesCache = updated;
    await this.saveChallengesToStorage(updated);

    return newChallenge;
  }

  async toggleLikeChallenge(challengeId: string): Promise<CommunityChallenge> {
    const current = await this.loadChallenges();
    let updatedItem: CommunityChallenge | null = null;

    const next = current.map((item) => {
      if (item.id === challengeId) {
        const liked = !item.likedByMe;
        const count = liked ? item.likesCount + 1 : Math.max(0, item.likesCount - 1);
        updatedItem = { ...item, likedByMe: liked, likesCount: count };
        return updatedItem;
      }
      return item;
    });

    this.challengesCache = next;
    await this.saveChallengesToStorage(next);

    try {
      if (updatedItem) {
        await this.roble.client.update('community_challenge', challengeId, {
          likes_count: (updatedItem as CommunityChallenge).likesCount,
        });
      }
    } catch {
      // ignore
    }

    return updatedItem ?? current[0];
  }

  // ----------------------------------------------------
  // APORTES / COMENTARIOS EN RETOS
  // ----------------------------------------------------

  async getContributions(challengeId: string): Promise<ChallengeContribution[]> {
    if (this.contributionsCache.has(challengeId)) {
      return this.contributionsCache.get(challengeId)!;
    }

    try {
      const rows = await this.roble.client.read('challenge_contribution', {
        challenge_id: challengeId,
      });
      if (rows && rows.length > 0) {
        const parsed: ChallengeContribution[] = rows.map((r) => ({
          id: String(r._id ?? r.id),
          challengeId: String(r.challenge_id ?? challengeId),
          authorId: String(r.author_id ?? ''),
          authorName: String(r.author_name ?? 'Colaborador'),
          authorAvatarUrl: String(r.author_avatar_url ?? DEFAULT_AVATAR),
          text: String(r.text ?? ''),
          createdAt: r.created_at ? new Date(r.created_at) : new Date(),
        }));
        this.contributionsCache.set(challengeId, parsed);
        return parsed;
      }
    } catch {
      // fallback
    }

    const stored = await this.loadContributionsFromStorage(challengeId);
    this.contributionsCache.set(challengeId, stored);
    return stored;
  }

  async addContribution(
    challengeId: string,
    text: string,
  ): Promise<ChallengeContribution> {
    const contribution: ChallengeContribution = {
      id: generateUuidV4(),
      challengeId,
      authorId: this.currentUserId,
      authorName: this.currentUserName,
      authorAvatarUrl: this.currentUserAvatar,
      text: text.trim(),
      createdAt: new Date(),
    };

    try {
      await this.roble.client.create('challenge_contribution', {
        id: contribution.id,
        challenge_id: challengeId,
        author_id: contribution.authorId,
        author_name: contribution.authorName,
        author_avatar_url: contribution.authorAvatarUrl,
        text: contribution.text,
        created_at: contribution.createdAt.toISOString(),
      });
    } catch {
      // ignore
    }

    const current = await this.getContributions(challengeId);
    const updated = [...current, contribution];
    this.contributionsCache.set(challengeId, updated);
    await this.saveContributionsToStorage(challengeId, updated);

    // Also update contribution count on challenge
    const allChallenges = await this.loadChallenges();
    const updatedChallenges = allChallenges.map((c) =>
      c.id === challengeId
        ? { ...c, contributionsCount: c.contributionsCount + 1 }
        : c,
    );
    this.challengesCache = updatedChallenges;
    await this.saveChallengesToStorage(updatedChallenges);

    return contribution;
  }

  // ----------------------------------------------------
  // VALIDACIÓN / AVANCES / ENCUESTAS
  // ----------------------------------------------------

  async getValidationPosts(filter?: string): Promise<ValidationPost[]> {
    let posts = await this.loadValidations();

    if (filter === 'Preguntas') {
      posts = posts.filter((p) => p.kind === 'question');
    } else if (filter === 'Encuestas') {
      posts = posts.filter((p) => p.kind === 'poll');
    } else if (filter === 'Recientes') {
      posts = [...posts].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    }

    return posts;
  }

  async createValidationPost({
    title,
    content,
    kind = 'update',
    imageUrl,
    pollOptions,
    teamName,
  }: {
    title: string;
    content: string;
    kind?: 'update' | 'question' | 'poll';
    imageUrl?: string;
    pollOptions?: string[];
    teamName?: string;
  }): Promise<ValidationPost> {
    const options = pollOptions?.filter(Boolean).map((t) => ({ text: t.trim(), votes: 0 }));

    const post: ValidationPost = {
      id: generateUuidV4(),
      authorId: this.currentUserId,
      authorName: this.currentUserName,
      teamName: teamName || 'Mi Proyecto',
      title: title.trim(),
      content: content.trim(),
      imageUrl: imageUrl?.trim() || undefined,
      kind,
      likesCount: 0,
      likedByMe: false,
      commentsCount: 0,
      pollOptions: options && options.length > 0 ? options : undefined,
      createdAt: new Date(),
    };

    // `validation_post` has no `id` column: Roble assigns `_id` (uuid).
    // `author_id` is a uuid column, so it is only sent for a real session.
    try {
      const created = await this.roble.client.create('validation_post', {
        ...(this.roble.currentUserId ? { author_id: this.roble.currentUserId } : {}),
        author_name: post.authorName,
        team_name: post.teamName,
        title: post.title,
        content: post.content,
        image_url: post.imageUrl ?? null,
        kind: post.kind,
        likes_count: 0,
        comments_count: 0,
        poll_options: post.pollOptions ?? null,
        created_at: post.createdAt.toISOString(),
      });
      const robleId = created?._id ?? created?.id;
      if (robleId) post.id = String(robleId);
    } catch {
      // fallback: keep it locally
    }

    const current = await this.loadValidations();
    const updated = [post, ...current];
    this.validationsCache = updated;
    await this.saveValidationsToStorage(updated);

    return post;
  }

  async toggleLikePost(postId: string): Promise<ValidationPost> {
    const current = await this.loadValidations();
    let updatedItem: ValidationPost | null = null;

    const next = current.map((item) => {
      if (item.id === postId) {
        const liked = !item.likedByMe;
        const count = liked ? item.likesCount + 1 : Math.max(0, item.likesCount - 1);
        updatedItem = { ...item, likedByMe: liked, likesCount: count };
        return updatedItem;
      }
      return item;
    });

    this.validationsCache = next;
    await this.saveValidationsToStorage(next);

    return updatedItem ?? current[0];
  }

  /** Deletes a post. Only its author should call this. */
  async deleteValidationPost(postId: string): Promise<void> {
    const current = await this.loadValidations();
    const post = current.find((item) => item.id === postId);
    if (post && post.authorId !== this.currentUserId) {
      throw new Error('Solo puedes eliminar tus propias publicaciones.');
    }

    try {
      await this.roble.client.remove('validation_post', postId);
    } catch {
      // The post may only exist locally.
    }

    const next = current.filter((item) => item.id !== postId);
    this.validationsCache = next;
    await this.saveValidationsToStorage(next);
  }

  async votePoll(postId: string, optionIndex: number): Promise<ValidationPost> {
    const current = await this.loadValidations();
    let updatedItem: ValidationPost | null = null;

    const next = current.map((item) => {
      if (item.id === postId && item.pollOptions && item.userVotedIndex === undefined) {
        const nextOptions = item.pollOptions.map((opt, idx) =>
          idx === optionIndex ? { ...opt, votes: opt.votes + 1 } : opt,
        );
        updatedItem = {
          ...item,
          pollOptions: nextOptions,
          userVotedIndex: optionIndex,
        };
        return updatedItem;
      }
      return item;
    });

    this.validationsCache = next;
    await this.saveValidationsToStorage(next);

    return updatedItem ?? current[0];
  }

  // ----------------------------------------------------
  // STORAGE HELPERS
  // ----------------------------------------------------

  private async loadChallenges(): Promise<CommunityChallenge[]> {
    if (this.challengesCache) return this.challengesCache;

    try {
      const rows = await this.roble.client.read('community_challenge');
      if (rows && rows.length > 0) {
        this.challengesCache = rows.map((r) => ({
          id: String(r._id ?? r.id),
          authorId: String(r.author_id ?? ''),
          authorName: String(r.author_name ?? 'Colaborador'),
          authorAvatarUrl: String(r.author_avatar_url ?? DEFAULT_AVATAR),
          title: String(r.title ?? ''),
          area: String(r.area ?? 'General'),
          description: String(r.description ?? ''),
          guidingQuestion: String(r.guiding_question ?? ''),
          likesCount: Number(r.likes_count ?? 0),
          likedByMe: false,
          contributionsCount: Number(r.contributions_count ?? 0),
          createdAt: r.created_at ? new Date(r.created_at) : new Date(),
        }));
        return this.challengesCache;
      }
    } catch {
      // use local storage
    }

    try {
      const raw = await AsyncStorage.getItem(CHALLENGES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        this.challengesCache = parsed.map((item: any) => ({
          ...item,
          createdAt: new Date(item.createdAt),
        }));
        return this.challengesCache!;
      }
    } catch {
      // ignore
    }

    this.challengesCache = [];
    return this.challengesCache;
  }

  private async saveChallengesToStorage(items: CommunityChallenge[]): Promise<void> {
    try {
      await AsyncStorage.setItem(CHALLENGES_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
  }

  private async loadContributionsFromStorage(
    challengeId: string,
  ): Promise<ChallengeContribution[]> {
    try {
      const raw = await AsyncStorage.getItem(
        `${CONTRIBUTIONS_STORAGE_KEY}_${challengeId}`,
      );
      if (raw) {
        const parsed = JSON.parse(raw);
        return parsed.map((item: any) => ({
          ...item,
          createdAt: new Date(item.createdAt),
        }));
      }
    } catch {
      // ignore
    }
    return [];
  }

  private async saveContributionsToStorage(
    challengeId: string,
    items: ChallengeContribution[],
  ): Promise<void> {
    try {
      await AsyncStorage.setItem(
        `${CONTRIBUTIONS_STORAGE_KEY}_${challengeId}`,
        JSON.stringify(items),
      );
    } catch {
      // ignore
    }
  }

  private async loadValidations(): Promise<ValidationPost[]> {
    if (this.validationsCache) return this.validationsCache;

    try {
      const rows = await this.roble.client.read('validation_post');
      if (rows && rows.length > 0) {
        this.validationsCache = rows.map((r) => ({
          id: String(r._id ?? r.id),
          authorId: String(r.author_id ?? ''),
          authorName: String(r.author_name ?? 'Colaborador'),
          teamName: String(r.team_name ?? 'Equipo'),
          title: String(r.title ?? ''),
          content: String(r.content ?? ''),
          imageUrl: r.image_url ? String(r.image_url) : undefined,
          kind: (r.kind as any) || 'update',
          likesCount: Number(r.likes_count ?? 0),
          likedByMe: false,
          commentsCount: Number(r.comments_count ?? 0),
          pollOptions: r.poll_options
            ? typeof r.poll_options === 'string'
              ? JSON.parse(r.poll_options)
              : r.poll_options
            : undefined,
          createdAt: r.created_at ? new Date(r.created_at) : new Date(),
        }));
        return this.validationsCache;
      }
    } catch {
      // use local storage
    }

    try {
      const raw = await AsyncStorage.getItem(VALIDATIONS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        this.validationsCache = parsed.map((item: any) => ({
          ...item,
          createdAt: new Date(item.createdAt),
        }));
        return this.validationsCache!;
      }
    } catch {
      // ignore
    }

    this.validationsCache = [];
    return this.validationsCache;
  }

  private async saveValidationsToStorage(items: ValidationPost[]): Promise<void> {
    try {
      await AsyncStorage.setItem(VALIDATIONS_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
  }
}
