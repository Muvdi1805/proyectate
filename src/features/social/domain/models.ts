import { DEFAULT_AVATAR } from '@/src/core/roble/constants';
import { RobleRecord } from '@/src/core/roble/client';

export type NotificationKind = 'application' | 'comment' | 'connection' | 'system';

export interface SocialNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  detail: string;
  createdAt: Date | null;
  isRead: boolean;
}

export interface ConnectionRequest {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatarUrl: string;
  senderCareer: string;
  commonInterests: number;
  status: 'pending' | 'accepted' | 'declined';
}

/**
 * Friendship state between the current user and another person:
 * - none: no request between them (or the last one was declined)
 * - pending: I sent a request and they haven't answered
 * - incoming: they sent me a request and I haven't answered
 * - connected: a request between us was accepted
 */
export type ConnectionStatus = 'none' | 'pending' | 'incoming' | 'connected';

export interface DiscoverPerson {
  id: string;
  name: string;
  career: string;
  avatarUrl: string;
  tags: string[];
  status: ConnectionStatus;
}

export interface SocialGraph {
  /** Everyone except me, each with their status towards me. */
  people: DiscoverPerson[];
  /** Accepted friends. */
  connections: DiscoverPerson[];
  /** Requests other people sent me, waiting for my answer. */
  received: ConnectionRequest[];
  /** People I sent a request to that is still pending. */
  sent: DiscoverPerson[];
}

export interface DirectConversation {
  id: string;
  partnerId: string;
  partnerName: string;
  partnerAvatarUrl: string;
  partnerCareer: string;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
}

export interface DirectMessage {
  id: string;
  senderId: string;
  recipientId: string;
  text: string;
  sentAt: Date;
}

export function notificationFromJson(row: RobleRecord): SocialNotification {
  const kind = String(row.kind ?? 'system');
  return {
    id: String(row._id ?? row.id ?? ''),
    kind: kind === 'application' || kind === 'comment' || kind === 'connection' ? kind : 'system',
    title: String(row.title ?? 'Nueva notificación'),
    detail: String(row.detail ?? row.message ?? ''),
    createdAt: parseDate(row.created_at ?? row.createdAt),
    isRead: row.is_read === true || row.isRead === true,
  };
}

export function connectionRequestFromJson(
  row: RobleRecord,
  profile?: RobleRecord | null,
): ConnectionRequest {
  const status = String(row.status ?? 'pending');
  return {
    id: String(row._id ?? row.id ?? ''),
    senderId: String(row.sender_id ?? row.senderId ?? ''),
    senderName: String(profile?.name ?? row.sender_name ?? 'Colaborador'),
    senderAvatarUrl: String(profile?.avatar_url ?? profile?.avatarUrl ?? DEFAULT_AVATAR),
    senderCareer: String(profile?.career ?? row.sender_career ?? 'Estudiante'),
    commonInterests: Number(row.common_interests ?? row.commonInterests ?? 0) || 0,
    status: status === 'accepted' || status === 'declined' ? status : 'pending',
  };
}

function parseDate(value: unknown): Date | null {
  if (!value) return null;
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date;
}
