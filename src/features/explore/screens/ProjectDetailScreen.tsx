import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDI } from '@/src/core/di/DIProvider';
import { TOKENS } from '@/src/core/di/tokens';
import { shareProject } from '@/src/core/project-share';
import { colors } from '@/src/core/theme/colors';
import { useAuth } from '@/src/features/auth/AuthContext';
import {
  ProjectCommunityTab,
  ProjectUpdatesTab,
} from '@/src/features/explore/components/ProjectPostsTabs';
import { ExploreRepository } from '@/src/features/explore/data/ExploreRepository';
import { Project } from '@/src/features/explore/domain/models';
import { RootStackParamList } from '@/src/navigation/types';
import {
  Avatar,
  CircleIconButton,
  GradientButton,
  OutlineButton,
  SectionLabel,
} from '@/src/ui/components';
import { useDialog } from '@/src/ui/dialogs';
import { useFeedback } from '@/src/ui/feedback';

type Props = NativeStackScreenProps<RootStackParamList, 'ProjectDetail'>;
type DetailTab = 'resumen' | 'avances' | 'comunidad';

export default function ProjectDetailScreen({ navigation, route }: Props) {
  const { projectId } = route.params;
  const di = useDI();
  const repository = useMemo(
    () => di.resolve<ExploreRepository>(TOKENS.ExploreRepo),
    [di],
  );
  const { user } = useAuth();
  const { confirm } = useDialog();
  const { showSuccess, showError } = useFeedback();
  const insets = useSafeAreaInsets();

  const [project, setProject] = useState<Project | null>(null);
  const [selectedRole, setSelectedRole] = useState<string | null>(null);
  const [tab, setTab] = useState<DetailTab>('resumen');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [isMember, setIsMember] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setProject(null);
    setSelectedRole(null);
    setIsMember(false);
    Promise.all([
      repository.getProjectById(projectId),
      repository.isMember(projectId).catch(() => false),
    ])
      .then(([loaded, member]) => {
        if (!active) return;
        setProject(loaded);
        setIsMember(member);
        const firstSkill = loaded.roles.find((role) => role.hasSkill);
        setSelectedRole(firstSkill?.name ?? null);
      })
      .catch(() => {
        if (active) setProject(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [projectId, repository]);

  const join = async () => {
    if (!project || submitting) return;
    setSubmitting(true);
    try {
      await repository.requestToJoin(project.id, selectedRole);
      setProject({ ...project, requestedToJoin: true });
      navigation.navigate('RequestSent', { projectId: project.id });
    } catch (error) {
      showError('No se pudo enviar la solicitud', error);
    } finally {
      setSubmitting(false);
    }
  };

  const cancel = async () => {
    if (!project || submitting) return;
    const ok = await confirm({
      title: 'Cancelar postulación',
      message: `¿Retirar tu postulación a "${project.title}"?`,
      confirmText: 'Sí, cancelar',
      danger: true,
    });
    if (!ok) return;

    setSubmitting(true);
    try {
      await repository.cancelRequest(project.id);
      setProject({ ...project, requestedToJoin: false });
      showSuccess('Postulación cancelada', `Cancelaste tu solicitud a "${project.title}".`);
    } catch (error) {
      showError('No se pudo cancelar', error);
    } finally {
      setSubmitting(false);
    }
  };

  const share = async () => {
    if (!project) return;
    try {
      await shareProject({
        projectId: project.id,
        title: project.title,
        description: project.description,
      });
    } catch {
      // ignore
    }
  };

  if (loading || !project) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  const isOwner =
    (user?.userId || user?.id) &&
    project.authorId === (user?.userId || user?.id);
  // Only the owner and accepted members can open the board and team chat.
  const canAccessTeam = !!isOwner || isMember;
  const myId = user?.userId && user.userId !== 'guest' ? user.userId : '';

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ paddingBottom: 40 }}>
      {/* Top Banner */}
      <View style={styles.hero}>
        {project.imageUrl ? (
          <Image
            source={{ uri: project.imageUrl }}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
          />
        ) : null}
        <LinearGradient
          colors={['rgba(0,0,0,0.6)', 'transparent', 'rgba(0,0,0,0.7)']}
          style={StyleSheet.absoluteFill}
        />
        <View style={[styles.heroActions, { top: insets.top + 8 }]}>
          <CircleIconButton icon="arrow-left" onPress={() => navigation.goBack()} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <CircleIconButton icon="share-variant-outline" onPress={share} />
            <CircleIconButton
              icon={bookmarked ? 'bookmark' : 'bookmark-outline'}
              onPress={() => {
                setBookmarked(!bookmarked);
                showSuccess(
                  !bookmarked ? 'Guardado' : 'Eliminado de guardados',
                  !bookmarked
                    ? 'Proyecto agregado a tus marcadores.'
                    : 'Proyecto retirado de tus marcadores.',
                );
              }}
            />
          </View>
        </View>

        <View style={styles.heroBottomText}>
          <View style={styles.areaPill}>
            <Text style={styles.areaPillText}>
              {project.categories[0]?.toUpperCase() || 'SOSTENIBILIDAD'}
            </Text>
          </View>
          <Text style={styles.heroTitle}>{project.title}</Text>
          <Text style={styles.heroSub}>
            Buscando equipo · {project.members.length + 1} participantes
          </Text>
        </View>
      </View>

      {/* Tabs matching Figma Page 20 */}
      <View style={styles.tabsRow}>
        <Pressable
          style={[styles.tabBtn, tab === 'resumen' && styles.tabBtnActive]}
          onPress={() => setTab('resumen')}
        >
          <Text style={[styles.tabBtnText, tab === 'resumen' && styles.tabBtnTextActive]}>
            Resumen
          </Text>
        </Pressable>
        <Pressable
          style={[styles.tabBtn, tab === 'avances' && styles.tabBtnActive]}
          onPress={() => setTab('avances')}
        >
          <Text style={[styles.tabBtnText, tab === 'avances' && styles.tabBtnTextActive]}>
            Avances
          </Text>
        </Pressable>
        <Pressable
          style={[styles.tabBtn, tab === 'comunidad' && styles.tabBtnActive]}
          onPress={() => setTab('comunidad')}
        >
          <Text style={[styles.tabBtnText, tab === 'comunidad' && styles.tabBtnTextActive]}>
            Comunidad
          </Text>
        </Pressable>
      </View>

      <View style={styles.body}>
        {tab === 'resumen' ? (
          <>
            <SectionLabel>EL RETO</SectionLabel>
            <Text style={styles.sectionHeaderTitle}>
              Transformar datos en cuidado colectivo
            </Text>
            <Text style={styles.paragraph}>{project.description}</Text>

            {project.vision ? (
              <>
                <View style={{ marginTop: 20 }}>
                  <SectionLabel>OBJETIVOS</SectionLabel>
                </View>
                <View style={styles.objectivesList}>
                  <View style={styles.objRow}>
                    <MaterialCommunityIcons name="check" size={18} color="#2E7D32" />
                    <Text style={styles.objText}>{project.vision}</Text>
                  </View>
                  <View style={styles.objRow}>
                    <MaterialCommunityIcons name="check" size={18} color="#2E7D32" />
                    <Text style={styles.objText}>
                      Crear una visualización clara de los hallazgos.
                    </Text>
                  </View>
                  <View style={styles.objRow}>
                    <MaterialCommunityIcons name="check" size={18} color="#2E7D32" />
                    <Text style={styles.objText}>
                      Conectar conocimiento científico y comunitario.
                    </Text>
                  </View>
                </View>
              </>
            ) : null}

            {/* Equipo actual */}
            <View style={{ marginTop: 22 }}>
              <SectionLabel>EQUIPO</SectionLabel>
            </View>
            <View style={styles.membersRow}>
              {project.members.map((member, index) => (
                <View key={`${member.name}-${index}`} style={styles.member}>
                  <Avatar uri={member.avatarUrl} name={member.name} size={44} />
                  <Text style={styles.memberText} numberOfLines={1}>
                    {member.name}
                  </Text>
                </View>
              ))}
              <View style={styles.memberLeaderText}>
                <Text style={styles.leaderLabel}>
                  Liderado por <Text style={{ fontWeight: '800' }}>{project.authorName || 'Tutor'}</Text>
                </Text>
              </View>
            </View>

            {canAccessTeam ? (
            <>
            {/* TABLERO COLABORATIVO (Activities calendar + tasks + chat!) */}
            <Pressable
              style={styles.workspaceCardBtn}
              onPress={() =>
                navigation.navigate('Workspace', {
                  projectId: project.id,
                  projectTitle: project.title,
                  isOwner: !!isOwner,
                })
              }
            >
              <View style={styles.workspaceIconBox}>
                <MaterialCommunityIcons
                  name="view-dashboard-outline"
                  size={24}
                  color={colors.primary}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.workspaceCardTitle}>
                  Abrir tablero colaborativo
                </Text>
                <Text style={styles.workspaceCardSub}>
                  Tareas, calendario de actividades y progreso
                </Text>
              </View>
              <MaterialCommunityIcons
                name="chevron-right"
                size={22}
                color={colors.primary}
              />
            </Pressable>

            {/* Chat Directo del Equipo */}
            <Pressable
              style={styles.chatCardBtn}
              onPress={() =>
                navigation.navigate('ProjectChat', {
                  projectId: project.id,
                  projectTitle: project.title,
                })
              }
            >
              <View style={[styles.workspaceIconBox, { backgroundColor: '#E0F2F1' }]}>
                <MaterialCommunityIcons
                  name="chat-processing-outline"
                  size={24}
                  color="#00897B"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.workspaceCardTitle}>
                  Chat del equipo
                </Text>
                <Text style={styles.workspaceCardSub}>
                  Canal de conversación en tiempo real
                </Text>
              </View>
              <MaterialCommunityIcons
                name="chevron-right"
                size={22}
                color="#00897B"
              />
            </Pressable>
            </>
            ) : (
              <View style={styles.lockedCard}>
                <MaterialCommunityIcons
                  name="lock-outline"
                  size={22}
                  color={colors.muted}
                />
                <Text style={styles.lockedText}>
                  El tablero colaborativo y el chat del equipo están disponibles
                  solo para los miembros aceptados en este proyecto.
                </Text>
              </View>
            )}

            {/* Roles para postularse */}
            <View style={{ marginTop: 24 }}>
              <SectionLabel>ROLES Y HABILIDADES REQUERIDAS</SectionLabel>
            </View>
            {project.roles.length && !canAccessTeam ? (
              <Text style={styles.hint}>Elige el rol al que quieres postularte:</Text>
            ) : null}
            <View style={{ marginTop: 12, gap: 10 }}>
              {project.roles.map((role) => {
                // Owner and members only see the roles; they can't pick one.
                if (canAccessTeam) {
                  return (
                    <View key={role.name} style={[styles.roleRow, styles.roleRowIdle]}>
                      <MaterialCommunityIcons
                        name="account-outline"
                        size={20}
                        color={colors.muted}
                      />
                      <Text style={styles.roleName}>{role.name}</Text>
                    </View>
                  );
                }
                const selected = role.name === selectedRole;
                return (
                  <Pressable
                    key={role.name}
                    onPress={() => setSelectedRole(role.name)}
                    style={[
                      styles.roleRow,
                      selected ? styles.roleRowSelected : styles.roleRowIdle,
                    ]}
                  >
                    <MaterialCommunityIcons
                      name={selected ? 'radiobox-marked' : 'radiobox-blank'}
                      size={20}
                      color={selected ? colors.primary : colors.disabled}
                    />
                    <Text
                      style={[
                        styles.roleName,
                        selected && { color: colors.primary, fontWeight: '700' },
                      ]}
                    >
                      {role.name}
                    </Text>
                    {role.hasSkill ? (
                      <Text style={styles.skillText}>Perfil afín</Text>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : tab === 'avances' ? (
          <View>
            <SectionLabel>AVANCES DEL PROYECTO</SectionLabel>
            <Text style={[styles.hint, { marginBottom: 14 }]}>
              {canAccessTeam
                ? 'Comparte con la comunidad cómo va el proyecto.'
                : 'El equipo publica aquí sus bitácoras, prototipos y resultados.'}
            </Text>
            <ProjectUpdatesTab
              repository={repository}
              projectId={project.id}
              ownerId={project.authorId}
              myId={myId}
              isTeam={canAccessTeam}
            />
            {canAccessTeam ? (
              <Pressable
                style={[styles.openBoardBtn, { alignSelf: 'center' }]}
                onPress={() =>
                  navigation.navigate('Workspace', {
                    projectId: project.id,
                    projectTitle: project.title,
                    isOwner: !!isOwner,
                  })
                }
              >
                <Text style={styles.openBoardText}>Ver en el tablero colaborativo</Text>
              </Pressable>
            ) : null}
          </View>
        ) : (
          <View>
            <SectionLabel>COMUNIDAD Y RETROALIMENTACIÓN</SectionLabel>
            <Text style={[styles.hint, { marginBottom: 14 }]}>
              {canAccessTeam
                ? 'Lee lo que opina la comunidad y responde como equipo.'
                : 'Deja tu opinión o una idea. El equipo del proyecto puede responderte.'}
            </Text>
            <ProjectCommunityTab
              repository={repository}
              projectId={project.id}
              ownerId={project.authorId}
              myId={myId}
              isTeam={canAccessTeam}
            />
          </View>
        )}

        {/* Bottom CTA Button (only on the Resumen tab) */}
        {tab === 'resumen' ? (
        <View style={{ marginTop: 28 }}>
          {isOwner ? (
            <View style={styles.ownerBadge}>
              <MaterialCommunityIcons name="star" size={20} color="#FFAA00" />
              <Text style={styles.ownerText}>Eres el creador de este proyecto</Text>
            </View>
          ) : isMember ? (
            <View style={styles.ownerBadge}>
              <MaterialCommunityIcons name="account-check" size={20} color="#2E7D32" />
              <Text style={styles.ownerText}>Eres parte del equipo</Text>
            </View>
          ) : project.requestedToJoin ? (
            <OutlineButton
              label="Cancelar postulación"
              icon="cancel"
              color={colors.danger}
              onPress={cancel}
              disabled={submitting}
            />
          ) : (
            <GradientButton
              label={
                project.roles.length && !selectedRole
                  ? 'Elige un rol para postularte'
                  : 'Solicitar participación'
              }
              icon="send"
              disabled={project.roles.length > 0 && !selectedRole}
              loading={submitting}
              onPress={join}
            />
          )}
        </View>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.cream,
  },
  hero: {
    height: 250,
    width: '100%',
    position: 'relative',
    justifyContent: 'space-between',
    paddingBottom: 20,
  },
  heroActions: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 10,
  },
  heroBottomText: {
    paddingHorizontal: 20,
    marginTop: 'auto',
  },
  areaPill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  areaPillText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: '#00897B',
  },
  heroTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: colors.white,
    letterSpacing: -0.5,
    marginTop: 6,
  },
  heroSub: {
    fontSize: 12.5,
    color: 'rgba(255, 255, 255, 0.85)',
    marginTop: 2,
  },
  tabsRow: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingHorizontal: 20,
  },
  tabBtn: {
    paddingVertical: 14,
    marginRight: 24,
  },
  tabBtnActive: {
    borderBottomWidth: 2.5,
    borderBottomColor: colors.primary,
  },
  tabBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.muted,
  },
  tabBtnTextActive: {
    color: colors.primary,
    fontWeight: '800',
  },
  body: { paddingHorizontal: 20, paddingTop: 20 },
  sectionHeaderTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: colors.text,
    letterSpacing: -0.5,
    marginTop: 4,
    marginBottom: 8,
  },
  paragraph: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.textSoft,
  },
  objectivesList: {
    marginTop: 8,
    gap: 8,
  },
  objRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  objText: {
    flex: 1,
    fontSize: 13.5,
    color: colors.textSoft,
    lineHeight: 19,
  },
  hint: { marginTop: 6, fontSize: 12.5, color: colors.subtle },
  roleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1.2,
    gap: 12,
  },
  roleRowSelected: {
    backgroundColor: '#F3E8FF',
    borderColor: colors.primary,
    borderWidth: 1.6,
  },
  roleRowIdle: { backgroundColor: colors.white, borderColor: colors.border },
  roleName: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.textSoft },
  skillText: { fontSize: 12, fontWeight: '700', color: colors.primary },
  membersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 10,
  },
  member: { alignItems: 'center' },
  memberText: {
    marginTop: 4,
    fontSize: 11,
    color: colors.muted,
    maxWidth: 70,
    textAlign: 'center',
  },
  memberLeaderText: {
    marginLeft: 6,
  },
  leaderLabel: {
    fontSize: 12.5,
    color: colors.muted,
  },
  workspaceCardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3E8FF',
    borderRadius: 20,
    padding: 16,
    marginTop: 22,
    borderWidth: 1,
    borderColor: '#E1BEE7',
    gap: 14,
  },
  chatCardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E0F2F1',
    borderRadius: 20,
    padding: 16,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#B2DFDB',
    gap: 14,
  },
  lockedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 16,
    marginTop: 22,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  lockedText: {
    flex: 1,
    fontSize: 12.5,
    color: colors.muted,
    lineHeight: 18,
  },
  workspaceIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  workspaceCardTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: colors.text,
  },
  workspaceCardSub: {
    fontSize: 11.5,
    color: colors.muted,
    marginTop: 2,
  },
  ownerBadge: {
    height: 54,
    borderRadius: 20,
    backgroundColor: colors.chipBg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ownerText: { fontSize: 14, fontWeight: '700', color: colors.muted },
  tabPlaceholder: {
    alignItems: 'center',
    paddingVertical: 36,
  },
  placeholderTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
    marginTop: 12,
  },
  placeholderDesc: {
    fontSize: 13,
    color: colors.muted,
    textAlign: 'center',
    maxWidth: 280,
    marginTop: 6,
    lineHeight: 18,
  },
  openBoardBtn: {
    marginTop: 18,
    backgroundColor: colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
  },
  openBoardText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.white,
  },
});
