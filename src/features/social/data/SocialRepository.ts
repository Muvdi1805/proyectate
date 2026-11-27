import AsyncStorage from '@react-native-async-storage/async-storage';

import { DEFAULT_AVATAR } from '@/src/core/roble/constants';
import { RobleRecord } from '@/src/core/roble/client';
import { RobleService } from '@/src/core/roble/service';
import { generateUuidV4 } from '@/src/core/uuid';
import {
  ConnectionRequest,
  DirectConversation,
  DirectMessage,
  DiscoverPerson,
  SocialNotification,
  connectionRequestFromJson,
} from '../domain/models';

const CONNECTION_REQUEST_TABLE = 'connection_request';
const DIRECT_MESSAGE_TABLE = 'direct_message';
const DIRECT_MESSAGES_STORAGE_KEY = '@proyectate_direct_messages';
const CONNECTED_USERS_KEY = '@proyectate_connected_users';

export class SocialRepository {
  private messagesMemory: Map<string, DirectMessage[]> = new Map();

  constructor(private readonly roble: RobleService) {}

  // ----------------------------------------------------
  // NOTIFICACIONES
  // ----------------------------------------------------

  async getNotifications(): Promise<SocialNotification[]> {
    const userId = this.roble.currentUserId;
    if (!userId) return [];

    const notices: SocialNotification[] = [];

    try {
      // 1. Mensajes directos recibidos (direct_message)
      const dmMessages = await this.roble.client
        .read(DIRECT_MESSAGE_TABLE, { recipient_id: userId })
        .catch(() => []);

      const unreadBySender = new Map<string, RobleRecord[]>();
      for (const msg of dmMessages) {
        if (!msg.is_read) {
          const s = String(msg.sender_id ?? '');
          if (!unreadBySender.has(s)) unreadBySender.set(s, []);
          unreadBySender.get(s)!.push(msg);
        }
      }

      if (unreadBySender.size > 0) {
        const collaborators = await this.roble.client
          .read('collaborator')
          .catch(() => []);
        const collabsMap = new Map<string, string>();
        for (const c of collaborators) {
          const cid = String(c.id ?? c._id ?? '');
          if (cid) collabsMap.set(cid, String(c.name ?? 'Usuario'));
        }

        for (const [senderId, msgs] of unreadBySender.entries()) {
          const senderName = collabsMap.get(senderId) || 'Un compañero';
          const lastMsg = msgs[msgs.length - 1];
          notices.push({
            id: `notif_dm_${senderId}`,
            kind: 'comment',
            title: `Nuevo mensaje de ${senderName}`,
            detail: String(lastMsg.content ?? lastMsg.text ?? 'Te envió un mensaje directo.'),
            createdAt: lastMsg.sent_at ? new Date(lastMsg.sent_at) : new Date(),
            isRead: false,
          });
        }
      }

      // 2. Postulaciones recibidas en mis proyectos y postulaciones mías aceptadas
      const [myApplications, myProjects] = await Promise.all([
        this.roble.client
          .read('application', { applicant_id: userId })
          .catch(() => []),
        this.roble.client
          .read('project', { author_id: userId })
          .catch(() => []),
      ]);

      // Mis solicitudes aceptadas
      for (const app of myApplications) {
        const status = String(app.status ?? '');
        if (status === 'accepted') {
          notices.push({
            id: `notif_app_acc_${app._id ?? app.id}`,
            kind: 'application',
            title: '¡Tu postulación fue aceptada!',
            detail: `Te uniste en el rol de "${app.requested_role || 'Colaborador'}".`,
            createdAt: app.applied_date ? new Date(app.applied_date) : new Date(),
            isRead: false,
          });
        }
      }

      // Nuevos postulantes en proyectos que lidero
      if (myProjects.length > 0) {
        const projectIds = new Set(myProjects.map((p) => String(p._id ?? p.id)));
        const allApps = await this.roble.client.read('application').catch(() => []);
        const appsOnMyProjects = allApps.filter((a) => projectIds.has(String(a.project_id)));

        for (const app of appsOnMyProjects) {
          const status = String(app.status ?? '');
          if (status === 'underReview' || status === 'pending') {
            notices.push({
              id: `notif_app_rev_${app._id ?? app.id}`,
              kind: 'application',
              title: 'Nueva postulación a tu proyecto',
              detail: `Un estudiante solicitó unirse como "${app.requested_role || 'Colaborador'}".`,
              createdAt: app.applied_date ? new Date(app.applied_date) : new Date(),
              isRead: false,
            });
          }
        }
      }

      // 3. Tareas asignadas en proyectos (project_task)
      const myTasks = await this.roble.client
        .read('project_task', { assignee_id: userId })
        .catch(() => []);

      for (const task of myTasks) {
        const status = String(task.status ?? '');
        if (status === 'pending' || status === 'in_progress') {
          notices.push({
            id: `notif_task_${task._id ?? task.id}`,
            kind: 'system',
            title: 'Tarea pendiente asignada',
            detail: `Tienes la tarea "${task.title}".`,
            createdAt: task.created_at ? new Date(task.created_at) : new Date(),
            isRead: true,
          });
        }
      }

      notices.sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
      return notices;
    } catch {
      return [];
    }
  }

  async markAllNotificationsRead(): Promise<void> {
    const userId = this.roble.currentUserId;
    if (!userId) return;
    try {
      const dmMessages = await this.roble.client
        .read(DIRECT_MESSAGE_TABLE, { recipient_id: userId })
        .catch(() => []);

      await Promise.all(
        dmMessages.map((m) => {
          if (!m.is_read) {
            const id = String(m._id ?? m.id ?? '');
            if (id) {
              return this.roble.client.update(DIRECT_MESSAGE_TABLE, id, { is_read: true });
            }
          }
          return Promise.resolve();
        }),
      );
    } catch {
      // ignore
    }
  }

  // ----------------------------------------------------
  // CONEXIONES Y PERSONAS
  // ----------------------------------------------------

  private async getConnectedUserIds(): Promise<Set<string>> {
    try {
      const raw = await AsyncStorage.getItem(CONNECTED_USERS_KEY);
      return new Set<string>(raw ? JSON.parse(raw) : []);
    } catch {
      return new Set();
    }
  }

  async getDiscoverPeople(): Promise<DiscoverPerson[]> {
    const myId = this.roble.currentUserId;
    try {
      const [collaboratorRows, myConnections] = await Promise.all([
        this.roble.client.read('collaborator'),
        this.getConnectedUserIds(),
      ]);

      const others = (collaboratorRows || []).filter((r) => {
        const id = String(r.id ?? r._id ?? '');
        return id && id !== myId;
      });

      return others.map((r) => {
        const id = String(r.id ?? r._id ?? '');
        return {
          id,
          name: String(r.name ?? 'Usuario'),
          career: String(r.career ?? 'Estudiante'),
          avatarUrl: r.avatar_url ? String(r.avatar_url) : DEFAULT_AVATAR,
          tags: r.career ? [String(r.career)] : ['Comunidad'],
          status: myConnections.has(id) ? 'connected' : 'none',
        };
      });
    } catch {
      return [];
    }
  }

  async getAcceptedConnections(): Promise<DiscoverPerson[]> {
    const all = await this.getDiscoverPeople();
    return all.filter((p) => p.status === 'connected');
  }

  async getConnectionRequests(): Promise<ConnectionRequest[]> {
    const userId = this.roble.currentUserId;
    if (!userId) return [];
    try {
      const rows = await this.roble.client.read(CONNECTION_REQUEST_TABLE, {
        recipient_id: userId,
      });
      if (rows && rows.length > 0) {
        const requests = await Promise.all(rows.map((row) => this.enrichRequest(row)));
        return requests.filter((request) => request.status === 'pending');
      }
    } catch {
      // fallback
    }
    return [];
  }

  async respondToConnectionRequest(
    requestId: string,
    status: 'accepted' | 'declined',
  ): Promise<void> {
    try {
      await this.roble.client.update(CONNECTION_REQUEST_TABLE, requestId, { status });
    } catch {
      // ignore
    }

    if (status === 'accepted') {
      try {
        const raw = await AsyncStorage.getItem(CONNECTED_USERS_KEY);
        const set = new Set<string>(raw ? JSON.parse(raw) : []);
        set.add(requestId);
        await AsyncStorage.setItem(CONNECTED_USERS_KEY, JSON.stringify([...set]));
      } catch {
        // ignore
      }
    }
  }

  async createConnectionRequest(recipientId: string): Promise<void> {
    const senderId = this.roble.currentUserId || 'guest';
    try {
      await this.roble.client.create(CONNECTION_REQUEST_TABLE, {
        sender_id: senderId,
        recipient_id: recipientId,
        status: 'pending',
        created_at: new Date().toISOString(),
      });
    } catch {
      // fallback
    }
  }

  // ----------------------------------------------------
  // MENSAJES DIRECTOS (1-A-1)
  // ----------------------------------------------------

  async getDirectConversations(): Promise<DirectConversation[]> {
    const myId = this.roble.currentUserId;
    if (!myId) return [];

    try {
      const [allMsgs, allCollabs] = await Promise.all([
        this.roble.client.read(DIRECT_MESSAGE_TABLE).catch(() => []),
        this.roble.client.read('collaborator').catch(() => []),
      ]);

      const collabsMap = new Map<string, RobleRecord>();
      for (const c of allCollabs || []) {
        const cid = String(c.id ?? c._id ?? '');
        if (cid) collabsMap.set(cid, c);
      }

      const myMsgs = (allMsgs || []).filter(
        (m) => String(m.sender_id) === myId || String(m.recipient_id) === myId,
      );

      const conversationsMap = new Map<
        string,
        { lastMsg: any; unread: number }
      >();

      for (const m of myMsgs) {
        const sId = String(m.sender_id ?? '');
        const rId = String(m.recipient_id ?? '');
        const partnerId = sId === myId ? rId : sId;
        if (!partnerId) continue;

        const existing = conversationsMap.get(partnerId);
        const mTime = m.sent_at ? new Date(m.sent_at).getTime() : 0;
        const exTime = existing?.lastMsg?.sent_at
          ? new Date(existing.lastMsg.sent_at).getTime()
          : 0;

        const isUnread = String(m.recipient_id) === myId && !m.is_read;

        if (!existing || mTime > exTime) {
          conversationsMap.set(partnerId, {
            lastMsg: m,
            unread: (existing?.unread ?? 0) + (isUnread ? 1 : 0),
          });
        } else if (isUnread) {
          existing.unread += 1;
        }
      }

      const convs: DirectConversation[] = [];
      for (const [partnerId, info] of conversationsMap.entries()) {
        const partner = collabsMap.get(partnerId);
        const name = String(partner?.name ?? 'Colaborador');
        const career = String(partner?.career ?? 'Estudiante');
        const avatarUrl = partner?.avatar_url
          ? String(partner.avatar_url)
          : DEFAULT_AVATAR;

        const sentDate = info.lastMsg?.sent_at ? new Date(info.lastMsg.sent_at) : new Date();
        const diffMin = Math.round((Date.now() - sentDate.getTime()) / 60000);
        const timeStr =
          diffMin < 1
            ? 'ahora'
            : diffMin < 60
            ? `${diffMin} min`
            : `${Math.round(diffMin / 60)} h`;

        convs.push({
          id: `conv_${partnerId}`,
          partnerId,
          partnerName: name,
          partnerAvatarUrl: avatarUrl,
          partnerCareer: career,
          lastMessage: String(info.lastMsg?.content ?? info.lastMsg?.text ?? ''),
          lastMessageTime: timeStr,
          unreadCount: info.unread,
        });
      }

      return convs;
    } catch {
      return [];
    }
  }

  async getDirectMessages(partnerId: string): Promise<DirectMessage[]> {
    const myId = this.roble.currentUserId || 'me';

    try {
      const rows = await this.roble.client.read(DIRECT_MESSAGE_TABLE);
      if (rows && rows.length > 0) {
        const filtered = rows.filter((r) => {
          const s = String(r.sender_id ?? '');
          const rec = String(r.recipient_id ?? '');
          return (s === myId && rec === partnerId) || (s === partnerId && rec === myId);
        });

        filtered.sort((a, b) => {
          const ta = a.sent_at ? new Date(a.sent_at).getTime() : 0;
          const tb = b.sent_at ? new Date(b.sent_at).getTime() : 0;
          return ta - tb;
        });

        const mapped = filtered.map((r) => ({
          id: String(r._id ?? r.id),
          senderId: String(r.sender_id),
          recipientId: String(r.recipient_id),
          text: String(r.content ?? r.text ?? ''),
          sentAt: r.sent_at ? new Date(r.sent_at) : new Date(),
        }));

        this.messagesMemory.set(partnerId, mapped);
        return mapped;
      }
    } catch {
      // ignore
    }

    try {
      const raw = await AsyncStorage.getItem(`${DIRECT_MESSAGES_STORAGE_KEY}_${partnerId}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        const mapped = parsed.map((m: any) => ({ ...m, sentAt: new Date(m.sentAt) }));
        this.messagesMemory.set(partnerId, mapped);
        return mapped;
      }
    } catch {
      // ignore
    }

    return [];
  }

  async sendDirectMessage(partnerId: string, text: string): Promise<DirectMessage> {
    const myId = this.roble.currentUserId || 'me';
    const msg: DirectMessage = {
      id: generateUuidV4(),
      senderId: myId,
      recipientId: partnerId,
      text: text.trim(),
      sentAt: new Date(),
    };

    try {
      await this.roble.client.create(DIRECT_MESSAGE_TABLE, {
        id: msg.id,
        sender_id: myId,
        recipient_id: partnerId,
        content: msg.text,
        is_read: false,
        sent_at: msg.sentAt.toISOString(),
      });
    } catch {
      // ignore
    }

    const current = await this.getDirectMessages(partnerId);
    const updated = [...current, msg];
    this.messagesMemory.set(partnerId, updated);
    try {
      await AsyncStorage.setItem(
        `${DIRECT_MESSAGES_STORAGE_KEY}_${partnerId}`,
        JSON.stringify(updated),
      );
    } catch {
      // ignore
    }

    return msg;
  }

  private async enrichRequest(row: RobleRecord): Promise<ConnectionRequest> {
    const senderId = String(row.sender_id ?? row.senderId ?? '');
    const profile = senderId ? await this.roble.findCollaborator(senderId) : null;
    return connectionRequestFromJson(row, profile);
  }
}
