import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useDI } from '@/src/core/di/DIProvider';
import { TOKENS } from '@/src/core/di/tokens';
import { colors } from '@/src/core/theme/colors';
import { CommunityRepository } from '@/src/features/community/data/CommunityRepository';
import {
  ChallengeContribution,
  CommunityChallenge,
} from '@/src/features/community/domain/models';
import { RootStackParamList } from '@/src/navigation/types';
import { Avatar, CircleIconButton } from '@/src/ui/components';
import { useFeedback } from '@/src/ui/feedback';

type Props = NativeStackScreenProps<RootStackParamList, 'CommunityChallengeDetail'>;

export default function CommunityChallengeDetailScreen({
  navigation,
  route,
}: Props) {
  const { challengeId } = route.params;
  const di = useDI();
  const repo = useMemo(
    () => di.resolve<CommunityRepository>(TOKENS.CommunityRepo),
    [di],
  );
  const { showError, showSuccess } = useFeedback();

  const [challenge, setChallenge] = useState<CommunityChallenge | null>(null);
  const [contributions, setContributions] = useState<ChallengeContribution[]>([]);
  const [loading, setLoading] = useState(true);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [c, contribs] = await Promise.all([
        repo.getChallengeById(challengeId),
        repo.getContributions(challengeId),
      ]);
      setChallenge(c);
      setContributions(contribs);
    } catch (err) {
      showError('Error al cargar reto', err);
    } finally {
      setLoading(false);
    }
  }, [challengeId, repo, showError]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleLike = async () => {
    if (!challenge) return;
    try {
      const updated = await repo.toggleLikeChallenge(challenge.id);
      setChallenge(updated);
    } catch {
      // ignore
    }
  };

  const handleSendContribution = async () => {
    if (!inputText.trim() || sending) return;
    setSending(true);
    try {
      const newContrib = await repo.addContribution(challengeId, inputText.trim());
      setContributions((curr) => [...curr, newContrib]);
      setInputText('');
      showSuccess('Aporte publicado', 'Gracias por compartir tu perspectiva con la comunidad.');
    } catch (err) {
      showError('No se pudo enviar el aporte', err);
    } finally {
      setSending(false);
    }
  };

  const handleShare = async () => {
    if (!challenge) return;
    try {
      await Share.share({
        message: `¡Mira este reto de la comunidad en Proyéctate!\n"${challenge.title}"\n${challenge.guidingQuestion}`,
      });
    } catch {
      // ignore
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.safe, styles.center]}>
        <ActivityIndicator color={colors.primary} />
      </SafeAreaView>
    );
  }

  if (!challenge) {
    return (
      <SafeAreaView style={[styles.safe, styles.center]}>
        <Text style={styles.notFoundText}>No se encontró el reto.</Text>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backBtnText}>Volver</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Top Header */}
        <View style={styles.topBar}>
          <CircleIconButton icon="arrow-left" onPress={() => navigation.goBack()} />
          <Text style={styles.headerTitle}>Reto de la comunidad</Text>
          <CircleIconButton icon="share-variant-outline" onPress={handleShare} />
        </View>

        <FlatList
          data={contributions}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.scrollContent}
          ListHeaderComponent={
            <View style={styles.challengeBox}>
              <Text style={styles.areaKicker}>{challenge.area.toUpperCase()}</Text>
              <Text style={styles.challengeTitle}>{challenge.title}</Text>

              {/* Author row */}
              <View style={styles.authorRow}>
                <Avatar url={challenge.authorAvatarUrl} name={challenge.authorName} size={38} />
                <View style={{ marginLeft: 10 }}>
                  <Text style={styles.authorName}>{challenge.authorName}</Text>
                  <Text style={styles.publishedAt}>
                    Publicado el {challenge.createdAt.toLocaleDateString()}
                  </Text>
                </View>
              </View>

              <View style={styles.divider} />

              <Text style={styles.sectionLabel}>LA INQUIETUD</Text>
              <Text style={styles.descriptionText}>{challenge.description}</Text>

              <View style={styles.guidingBox}>
                <Text style={styles.guidingLabel}>PREGUNTA ORIENTADORA</Text>
                <Text style={styles.guidingText}>{challenge.guidingQuestion}</Text>
              </View>

              <View style={styles.tagPill}>
                <Text style={styles.tagText}>{challenge.area}</Text>
              </View>

              {/* Expresar interés button */}
              <Pressable
                style={[
                  styles.interestBtn,
                  challenge.likedByMe && styles.interestBtnActive,
                ]}
                onPress={handleLike}
              >
                <MaterialCommunityIcons
                  name={challenge.likedByMe ? 'heart' : 'heart-outline'}
                  size={20}
                  color={challenge.likedByMe ? colors.error : colors.primary}
                />
                <Text
                  style={[
                    styles.interestBtnText,
                    challenge.likedByMe && { color: colors.error },
                  ]}
                >
                  Expresar interés · {challenge.likesCount}
                </Text>
              </Pressable>

              <View style={styles.divider} />

              <View style={styles.conversationHeader}>
                <Text style={styles.sectionLabel}>APORTES</Text>
                <Text style={styles.conversationTitle}>
                  Conversación ({contributions.length})
                </Text>
              </View>

              {contributions.length === 0 ? (
                <View style={styles.emptyContributions}>
                  <View style={styles.emptyIconCircle}>
                    <MaterialCommunityIcons
                      name="creation"
                      size={24}
                      color={colors.primary}
                    />
                  </View>
                  <Text style={styles.emptyTitle}>
                    Sé la primera persona en aportar
                  </Text>
                  <Text style={styles.emptyDesc}>
                    Comparte una reflexión, pregunta o experiencia relacionada.
                  </Text>
                </View>
              ) : null}
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.contributionCard}>
              <Avatar url={item.authorAvatarUrl} name={item.authorName} size={34} />
              <View style={styles.contributionBody}>
                <View style={styles.contribTop}>
                  <Text style={styles.contribAuthor}>{item.authorName}</Text>
                  <Text style={styles.contribTime}>
                    {item.createdAt.toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </Text>
                </View>
                <Text style={styles.contribText}>{item.text}</Text>
              </View>
            </View>
          )}
        />

        {/* Bottom Contribution Input */}
        <View style={styles.bottomBar}>
          <TextInput
            placeholder="Escribe un aporte..."
            placeholderTextColor={colors.subtle}
            value={inputText}
            onChangeText={setInputText}
            style={styles.textInput}
            multiline
          />
          <Pressable
            style={[
              styles.sendBtn,
              !inputText.trim() && { backgroundColor: colors.disabled },
            ]}
            onPress={handleSendContribution}
            disabled={!inputText.trim() || sending}
          >
            <MaterialCommunityIcons name="send" size={18} color={colors.white} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.cream,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.cream,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  challengeBox: {
    paddingTop: 18,
  },
  areaKicker: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.accentOrange,
    letterSpacing: 0.8,
  },
  challengeTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: colors.text,
    letterSpacing: -0.5,
    marginTop: 6,
    lineHeight: 30,
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
  },
  authorName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  publishedAt: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 18,
  },
  sectionLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1.1,
    color: colors.primary,
  },
  descriptionText: {
    fontSize: 14.5,
    color: colors.textSoft,
    lineHeight: 22,
    marginTop: 8,
  },
  guidingBox: {
    backgroundColor: '#F3E8FF',
    borderRadius: 16,
    padding: 16,
    marginTop: 16,
  },
  guidingLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    color: colors.primaryDark,
  },
  guidingText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.primaryDark,
    lineHeight: 22,
    marginTop: 6,
  },
  tagPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#EAE4F7',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    marginTop: 16,
  },
  tagText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  interestBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderColor: colors.primaryBorder,
    borderRadius: 16,
    paddingVertical: 14,
    marginTop: 18,
    backgroundColor: colors.white,
  },
  interestBtnActive: {
    borderColor: '#FFCDD2',
    backgroundColor: '#FFEBEE',
  },
  interestBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.primary,
  },
  conversationHeader: {
    marginBottom: 12,
  },
  conversationTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
    marginTop: 2,
  },
  emptyContributions: {
    alignItems: 'center',
    paddingVertical: 28,
  },
  emptyIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F3E8FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
  },
  emptyDesc: {
    fontSize: 12.5,
    color: colors.muted,
    textAlign: 'center',
    maxWidth: 240,
    marginTop: 4,
    lineHeight: 18,
  },
  contributionCard: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 10,
    gap: 12,
  },
  contributionBody: {
    flex: 1,
  },
  contribTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  contribAuthor: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  contribTime: {
    fontSize: 11,
    color: colors.muted,
  },
  contribText: {
    fontSize: 13,
    color: colors.textSoft,
    lineHeight: 18,
    marginTop: 4,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 10,
  },
  textInput: {
    flex: 1,
    backgroundColor: colors.chipBg,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 13.5,
    color: colors.text,
    maxHeight: 90,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notFoundText: {
    fontSize: 15,
    color: colors.muted,
  },
  backBtn: {
    marginTop: 12,
    paddingHorizontal: 18,
    paddingVertical: 8,
    backgroundColor: colors.primary,
    borderRadius: 10,
  },
  backBtnText: {
    color: colors.white,
    fontWeight: '700',
  },
});
