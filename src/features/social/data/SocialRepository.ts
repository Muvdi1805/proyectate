import AsyncStorage from '@react-native-async-storage/async-storage';

import { DEFAULT_AVATAR } from '@/src/core/roble/constants';
import { RobleRecord } from '@/src/core/roble/client';
import { RobleService } from '@/src/core/roble/service';
import { generateUuidV4 } from '@/src/core/uuid';
import {
  ConnectionStatus,
  DirectConversation,
  DirectMessage,
  DiscoverPerson,
  SocialGraph,
  SocialNotification,
  connectionRequestFromJson,
} from '../domain/models';

const CONNECTION_REQUEST_TABLE = 'connection_request';
const DIRECT_MESSAGE_TABLE = 'direct_message';
const DIRECT_MESSAGES_STORAGE_KEY = '@proyectate_direct_messages';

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
  // CONEXIONES (AMISTADES)
  //
  // Todo sale de la tabla `connection_request` en Roble:
  //   sender_id    (texto)  quien envía la solicitud
  //   recipient_id (texto)  quien la recibe
  //   status       (texto)  'pending' | 'accepted' | 'declined'
  //   created_at   (texto)  fecha ISO
  // Dos personas son amigas si existe una fila 'accepted' entre ellas,
  // en cualquier dirección.
  // ----------------------------------------------------

  /** Rows where I am the sender or the recipient. */
  private async readMyConnectionRows(userId: string): Promise<RobleRecord[]> {
    const [sent, received] = await Promise.all([
      this.roble.client.read(CONNECTION_REQUEST_TABLE, { sender_id: userId }),
      this.roble.client.read(CONNECTION_REQUEST_TABLE, { recipient_id: userId }),
    ]);
    const seen = new Set<string>();
    return [...sent, ...received].filter((row) => {
      const id = String(row._id ?? row.id ?? '');
      if (!id || seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  }

  /** Status towards every other user, based on my connection rows. */
  private statusByPerson(
    rows: RobleRecord[],
    userId: string,
  ): Map<string, ConnectionStatus> {
    const rank: Record<ConnectionStatus, number> = {
      none: 0,
      pending: 1,
      incoming: 1,
      connected: 2,
    };
    const result = new Map<string, ConnectionStatus>();
    for (const row of rows) {
      const sender = String(row.sender_id ?? '');
      const recipient = String(row.recipient_id ?? '');
      const other = sender === userId ? recipient : sender;
      if (!other || other === userId) continue;

      const status = String(row.status ?? 'pending');
      let next: ConnectionStatus = 'none';
      if (status === 'accepted') next = 'connected';
      else if (status === 'pending') next = sender === userId ? 'pending' : 'incoming';

      const current = result.get(other) ?? 'none';
      if (rank[next] > rank[current]) result.set(other, next);
    }
    return result;
  }

  /** Loads people, friends and pending requests in one go. */
  async getSocialGraph(): Promise<SocialGraph> {
    const userId = this.roble.currentUserId;
    const empty: SocialGraph = { people: [], connections: [], received: [], sent: [] };
    if (!userId) return empty;

    const [collaboratorRows, connectionRows] = await Promise.all([
      this.roble.client.read('collaborator').catch(() => [] as RobleRecord[]),
      this.readMyConnectionRows(userId).catch(() => [] as RobleRecord[]),
    ]);

    const profiles = new Map<string, RobleRecord>();
    for (const row of collaboratorRows) {
      const id = String(row.id ?? row._id ?? '');
      if (id && !profiles.has(id)) profiles.set(id, row);
    }

    const statuses = this.statusByPerson(connectionRows, userId);

    const people: DiscoverPerson[] = [];
    for (const [id, row] of profiles) {
      if (id === userId) continue;
      people.push({
        id,
        name: String(row.name ?? 'Usuario'),
        career: String(row.career ?? 'Estudiante'),
        avatarUrl: row.avatar_url ? String(row.avatar_url) : DEFAULT_AVATAR,
        tags: row.career ? [String(row.career)] : ['Comunidad'],
        status: statuses.get(id) ?? 'none',
      });
    }

    const received = connectionRows
      .filter(
        (row) =>
          String(row.recipient_id ?? '') === userId &&
          String(row.status ?? 'pending') === 'pending' &&
          statuses.get(String(row.sender_id ?? '')) === 'incoming',
      )
      .map((row) =>
        connectionRequestFromJson(row, profiles.get(String(row.sender_id ?? ''))),
      );

    return {
      people,
      connections: people.filter((person) => person.status === 'connected'),
      received,
      sent: people.filter((person) => person.status === 'pending'),
    };
  }

  /**
   * Sends a friend request. If that person already sent me one, it is
   * accepted instead of creating a duplicate.
   */
  async createConnectionRequest(recipientId: string): Promise<ConnectionStatus> {
    const userId = this.roble.currentUserId;
    if (!userId) throw new Error('Usuario no autenticado');
    if (recipientId === userId) throw new Error('No puedes conectarte contigo mismo');

    const rows = await this.readMyConnectionRows(userId);
    const between = rows.filter((row) => {
      const s = String(row.sender_id ?? '');
      const r = String(row.recipient_id ?? '');
      return (s === userId && r === recipientId) || (s === recipientId && r === userId);
    });

    const current = this.statusByPerson(between, userId).get(recipientId) ?? 'none';
    if (current === 'connected' || current === 'pending') return current;

    if (current === 'incoming') {
      const incoming = between.find(
        (row) =>
          String(row.sender_id ?? '') === recipientId &&
          String(row.status ?? '') === 'pending',
      );
      const id = String(incoming?._id ?? incoming?.id ?? '');
      if (id) {
        await this.roble.client.update(CONNECTION_REQUEST_TABLE, id, {
          status: 'accepted',
        });
        return 'connected';
      }
    }

    await this.roble.client.create(CONNECTION_REQUEST_TABLE, {
      sender_id: userId,
      recipient_id: recipientId,
      status: 'pending',
      created_at: new Date().toISOString(),
    });
    return 'pending';
  }

  async respondToConnectionRequest(
    requestId: string,
    status: 'accepted' | 'declined',
  ): Promise<void> {
    await this.roble.client.update(CONNECTION_REQUEST_TABLE, requestId, { status });
  }

  /** Withdraws a pending request I sent to that person. */
  async cancelConnectionRequest(recipientId: string): Promise<void> {
    const userId = this.roble.currentUserId;
    if (!userId) throw new Error('Usuario no autenticado');
    const rows = await this.roble.client.read(CONNECTION_REQUEST_TABLE, {
      sender_id: userId,
      recipient_id: recipientId,
    });
    for (const row of rows) {
      if (String(row.status ?? '') !== 'pending') continue;
      const id = String(row._id ?? row.id ?? '');
      if (id) await this.roble.client.remove(CONNECTION_REQUEST_TABLE, id);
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

}
