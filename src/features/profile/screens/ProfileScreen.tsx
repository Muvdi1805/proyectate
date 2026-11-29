import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { CompositeScreenProps, useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useDI } from '@/src/core/di/DIProvider';
import { TOKENS } from '@/src/core/di/tokens';
import { resolveAvatarUrl } from '@/src/core/roble/constants';
import { colors, cardShadow } from '@/src/core/theme/colors';
import { useAuth } from '@/src/features/auth/AuthContext';
import { ACCOUNT_TYPE_LABEL } from '@/src/features/auth/domain/models';
import { CollaboratorProfile } from '@/src/features/home/domain/models';
import { AccountTypeBadge } from '@/src/features/profile/AccountTypeBadge';
import { ProfileRepository } from '@/src/features/profile/data/ProfileRepository';
import { useUnreadNotifications } from '@/src/features/social/hooks/useUnreadNotifications';
import { useUnreadMessages } from '@/src/features/social/hooks/useUnreadMessages';
import { RootStackParamList, TabParamList } from '@/src/navigation/types';
import { Avatar, Card, OutlineButton } from '@/src/ui/components';
import { useDialog } from '@/src/ui/dialogs';
import { useFeedback } from '@/src/ui/feedback';

type Props = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, 'Profile'>,
  NativeStackScreenProps<RootStackParamList>
>;

export default function ProfileScreen({ navigation }: Props) {
  const di = useDI();
  const repository = useMemo(
    () => di.resolve<ProfileRepository>(TOKENS.ProfileRepo),
    [di],
  );
  const { user, logout } = useAuth();
  const { confirm, prompt } = useDialog();
  const { showError, showSuccess } = useFeedback();

  const [profile, setProfile] = useState<CollaboratorProfile | null>(null);
  const [stats, setStats] = useState<Record<string, number>>({
    created: 0,
    member: 0,
    applied: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isTutorView, setIsTutorView] = useState(false);
  const { hasUnread } = useUnreadNotifications();
  const { hasUnreadMessages } = useUnreadMessages();

  const load = useCallback(async () => {
    try {
      const [nextProfile, nextStats] = await Promise.all([
        repository.getProfile(),
        repository.getStats(),
      ]);
      setProfile(nextProfile);
      setStats(nextStats);
    } catch (error) {
      showError('Error al cargar perfil', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [repository, showError]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const addSkill = async () => {
    const value = await prompt({
      title: 'Nueva Habilidad',
      hint: 'Ej. Flutter, Figma, Python, UX...',
    });
    if (!value) return;
    try {
      await repository.addSkill(value);
      setProfile((current) =>
        current && !current.skills.includes(value)
          ? { ...current, skills: [...current.skills, value] }
          : current,
      );
      showSuccess('Habilidad agregada', value);
    } catch (error) {
      showError('No se pudo agregar la habilidad', error);
    }
  };

  const removeSkill = async (skill: string) => {
    try {
      await repository.removeSkill(skill);
      setProfile((current) =>
        current
          ? { ...current, skills: current.skills.filter((item) => item !== skill) }
          : current,
      );
    } catch (error) {
      showError('No se pudo quitar la habilidad', error);
    }
  };

  const addInterest = async () => {
    const value = await prompt({
      title: 'Nueva Área de Interés',
      hint: 'Ej. Sostenibilidad, IA, Robótica...',
    });
    if (!value) return;
    try {
      await repository.addInterest(value);
      setProfile((current) =>
        current && !current.interests.includes(value)
          ? { ...current, interests: [...current.interests, value] }
          : current,
      );
      showSuccess('Interés agregado', value);
    } catch (error) {
      showError('No se pudo agregar el área', error);
    }
  };

  const removeInterest = async (interest: string) => {
    try {
      await repository.removeInterest(interest);
      setProfile((current) =>
        current
          ? {
              ...current,
              interests: current.interests.filter((item) => item !== interest),
            }
          : current,
      );
    } catch (error) {
      showError('No se pudo quitar el área', error);
    }
  };

  const confirmLogout = async () => {
    const ok = await confirm({
      title: 'Cerrar Sesión',
      message: '¿Estás seguro de que deseas salir de tu cuenta?',
      confirmText: 'Cerrar Sesión',
      danger: true,
    });
    if (ok) {
      try {
        await logout();
      } catch (error) {
        showError('Error al cerrar sesión', error);
      }
    }
  };

  const toggleTutorView = () => {
    setIsTutorView((curr) => {
      const next = !curr;
      showSuccess(
        next ? 'Modo Tutor activado' : 'Modo Estudiante activado',
        next
          ? 'Ahora ves métricas de orientación y tutorías.'
          : 'Regresaste a la vista de estudiante.',
      );
      return next;
    });
  };

  const fullName = profile?.name ?? user?.name ?? 'Usuario';
  const initials =
    fullName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('') || 'US';

  const userSkills = profile?.skills ?? [];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Top Header */}
      <View style={styles.topBar}>
        <View>
          <Text style={styles.kicker}>TU RECORRIDO</Text>
          <Text style={styles.title}>Mi perfil</Text>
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

      <ScrollView
        contentContainerStyle={styles.content}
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
      >
        {/* Profile Card Banner matching Figma */}
        <View style={styles.profileHeroCard}>
          <LinearGradient
            colors={['#5E35B1', '#4527A0']}
            style={styles.heroBackground}
          />

          <View style={styles.heroBody}>
            <View style={styles.avatarRow}>
              <View style={styles.avatarInitialsBox}>
                {resolveAvatarUrl(profile?.avatarUrl) ? (
                  <Image
                    source={{ uri: resolveAvatarUrl(profile?.avatarUrl) }}
                    style={styles.avatarImage}
                  />
                ) : (
                  <Text style={styles.avatarInitialsText}>{initials}</Text>
                )}
              </View>

              <Pressable
                style={styles.editProfileBtn}
                onPress={() => navigation.navigate('EditProfile')}
              >
                <MaterialCommunityIcons
                  name="pencil-outline"
                  size={15}
                  color={colors.text}
                />
                <Text style={styles.editProfileBtnText}>Editar</Text>
              </Pressable>
            </View>

            <Text style={styles.nameText}>{fullName}</Text>
            <Text style={styles.careerText}>
              {profile?.career ?? user?.career ?? 'Estudiante'}
            </Text>
            {user?.email ? (
              <Text style={styles.cityText}>{user.email}</Text>
            ) : null}

            <Text style={styles.bioText}>
              Colaborador activo en Proyéctate.
            </Text>

            <View style={styles.divider} />

            {/* Metrics: Proyectos, Solicitudes, Liderados */}
            <View style={styles.metricsRow}>
              <View style={styles.metricItem}>
                <Text style={styles.metricNumber}>
                  {stats.created + stats.member}
                </Text>
                <Text style={styles.metricLabel}>Proyectos</Text>
              </View>
              <View style={styles.metricDivider} />
              <View style={styles.metricItem}>
                <Text style={styles.metricNumber}>{stats.applied}</Text>
                <Text style={styles.metricLabel}>Solicitudes</Text>
              </View>
              <View style={styles.metricDivider} />
              <View style={styles.metricItem}>
                <Text style={styles.metricNumber}>{stats.created}</Text>
                <Text style={styles.metricLabel}>Liderados</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Section: Intereses y Habilidades */}
        <View style={styles.sectionHeaderRow}>
          <View>
            <Text style={styles.sectionKicker}>MI MAPA CREATIVO</Text>
            <Text style={styles.sectionTitle}>Intereses y habilidades</Text>
          </View>
          <Pressable onPress={addSkill}>
            <Text style={styles.sectionAction}>+ Agregar</Text>
          </Pressable>
        </View>

        <View style={styles.chipsWrap}>
          {userSkills.length > 0 ? (
            userSkills.map((s) => (
              <Pressable
                key={s}
                style={styles.skillChip}
                onLongPress={() => removeSkill(s)}
              >
                <Text style={styles.skillChipText}>{s}</Text>
              </Pressable>
            ))
          ) : (
            <Text style={{ fontSize: 13, color: colors.muted, fontStyle: 'italic', paddingVertical: 4 }}>
              Aún no has agregado habilidades. Toca + Agregar para registrarlas en la base de datos.
            </Text>
          )}
        </View>

        {/* CARNET DIGITAL Banner (Figma Page 19) */}
        <Pressable
          style={styles.carnetBanner}
          onPress={() => navigation.navigate('CarnetDigital')}
        >
          <View style={{ flex: 1 }}>
            <Text style={styles.carnetKicker}>CARNET DIGITAL</Text>
            <Text style={styles.carnetTitle}>Tu identidad Proyéctate</Text>
            <Text style={styles.carnetDesc}>
              Comparte tu perfil con QR o NFC
            </Text>
          </View>

          {/* Mini Card Graphic */}
          <View style={styles.miniCardIcon}>
            <Text style={styles.miniCardP}>P.</Text>
            <MaterialCommunityIcons name="qrcode" size={18} color={colors.white} />
          </View>

          <MaterialCommunityIcons
            name="chevron-right"
            size={22}
            color="rgba(255, 255, 255, 0.7)"
          />
        </Pressable>

        {/* Mis Proyectos (Figma Page 19) */}
        <View style={[styles.sectionHeaderRow, { marginTop: 26 }]}>
          <View>
            <Text style={styles.sectionKicker}>EN MOVIMIENTO</Text>
            <Text style={styles.sectionTitle}>Mis proyectos</Text>
          </View>
          <Pressable onPress={() => navigation.navigate('MyProjects')}>
            <Text style={styles.sectionAction}>Ver todos</Text>
          </Pressable>
        </View>

        {/* Active Project Card */}
        {stats.created + stats.member > 0 ? (
          <Pressable
            style={styles.projectPreviewCard}
            onPress={() => navigation.navigate('MyProjects')}
          >
            <View style={styles.projectCardImg}>
              <MaterialCommunityIcons
                name="folder-outline"
                size={32}
                color={colors.primary}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.projectCardArea}>PROYECTOS ACTIVOS</Text>
              <Text style={styles.projectCardTitle}>
                Tienes {stats.created + stats.member} proyecto(s)
              </Text>
              <Text style={{ fontSize: 13, color: colors.primary, fontWeight: '700', marginTop: 4 }}>
                Toca para gestionar en el Workspace →
              </Text>
            </View>
          </Pressable>
        ) : (
          <Pressable
            style={[styles.projectPreviewCard, { borderStyle: 'dashed' }]}
            onPress={() => navigation.navigate('Tabs', { screen: 'Create' } as any)}
          >
            <View style={styles.projectCardImg}>
              <MaterialCommunityIcons
                name="plus"
                size={32}
                color={colors.primary}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.projectCardArea}>SIN PROYECTOS AÚN</Text>
              <Text style={styles.projectCardTitle}>Crea o únete a un proyecto</Text>
              <Text style={{ fontSize: 13, color: colors.muted, marginTop: 2 }}>
                Comienza publicando tu idea o explorando convocatorias
              </Text>
            </View>
          </Pressable>
        )}

        {/* Vista de Tutor Switch (Figma Page 19) */}
        <Pressable style={styles.menuRow} onPress={toggleTutorView}>
          <View style={styles.menuIconCircle}>
            <MaterialCommunityIcons
              name="account-switch-outline"
              size={22}
              color={colors.text}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.menuRowTitle}>
              {isTutorView ? 'Vista de estudiante' : 'Vista de tutor'}
            </Text>
            <Text style={styles.menuRowDesc}>Cambiar experiencia de usuario</Text>
          </View>
          <MaterialCommunityIcons
            name="chevron-right"
            size={20}
            color={colors.muted}
          />
        </Pressable>

        {/* Conocer el Tótem (Figma Page 19) */}
        <Pressable
          style={styles.menuRow}
          onPress={() => navigation.navigate('TotemCampus')}
        >
          <View style={styles.menuIconCircle}>
            <MaterialCommunityIcons
              name="monitor-dashboard"
              size={22}
              color={colors.text}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.menuRowTitle}>Conocer el tótem</Text>
            <Text style={styles.menuRowDesc}>Experiencia en campus</Text>
          </View>
          <MaterialCommunityIcons
            name="chevron-right"
            size={20}
            color={colors.muted}
          />
        </Pressable>

        {/* Cerrar Sesión */}
        <Pressable onPress={confirmLogout} style={styles.logoutButton}>
          <MaterialCommunityIcons name="logout" size={18} color={colors.red} />
          <Text style={styles.logoutText}>Cerrar Sesión</Text>
        </Pressable>
      </ScrollView>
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
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
  },
  profileHeroCard: {
    backgroundColor: colors.white,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  heroBackground: {
    height: 90,
    width: '100%',
  },
  heroBody: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  avatarRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: -42,
  },
  avatarInitialsBox: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: '#8E24AA',
    borderWidth: 4,
    borderColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarInitialsText: {
    fontSize: 26,
    fontWeight: '900',
    color: colors.white,
  },
  editProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 14,
    backgroundColor: colors.chipBg,
  },
  editProfileBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.text,
  },
  nameText: {
    fontSize: 24,
    fontWeight: '900',
    color: colors.text,
    letterSpacing: -0.5,
    marginTop: 14,
  },
  careerText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: colors.textSoft,
    marginTop: 2,
  },
  cityText: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
  bioText: {
    fontSize: 13.5,
    color: colors.textSoft,
    lineHeight: 19,
    marginTop: 12,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 18,
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  metricItem: {
    alignItems: 'center',
  },
  metricNumber: {
    fontSize: 22,
    fontWeight: '900',
    color: colors.text,
  },
  metricLabel: {
    fontSize: 11.5,
    color: colors.muted,
    marginTop: 2,
  },
  metricDivider: {
    width: 1,
    height: 28,
    backgroundColor: colors.border,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: 24,
    marginBottom: 12,
  },
  sectionKicker: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    color: colors.primary,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: colors.text,
    marginTop: 2,
  },
  sectionAction: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  skillChip: {
    backgroundColor: '#F3E8FF',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 14,
  },
  skillChipText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  carnetBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E172A',
    borderRadius: 22,
    padding: 20,
    marginTop: 22,
    gap: 14,
  },
  carnetKicker: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    color: '#B39DDB',
  },
  carnetTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.white,
    marginTop: 2,
  },
  carnetDesc: {
    fontSize: 12,
    color: '#9E9E9E',
    marginTop: 4,
  },
  miniCardIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#673AB7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniCardP: {
    fontSize: 12,
    fontWeight: '900',
    color: colors.accentOrange,
  },
  projectPreviewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 14,
  },
  projectCardImg: {
    width: 64,
    height: 64,
    borderRadius: 14,
    backgroundColor: '#EDE7F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  projectCardArea: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: colors.primary,
  },
  projectCardTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: colors.text,
    marginTop: 2,
  },
  progressBarBg: {
    height: 6,
    backgroundColor: colors.chipBg,
    borderRadius: 3,
    marginTop: 8,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 3,
  },
  progressPercentText: {
    fontSize: 11,
    color: colors.muted,
    marginTop: 4,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 18,
    padding: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 14,
  },
  menuIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.chipBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuRowTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: colors.text,
  },
  menuRowDesc: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 28,
    paddingVertical: 14,
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FFCDD2',
  },
  logoutText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.red,
  },
});
