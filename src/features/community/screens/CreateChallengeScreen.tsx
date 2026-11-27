import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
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
import { RootStackParamList } from '@/src/navigation/types';
import { GradientButton } from '@/src/ui/components';
import { useFeedback } from '@/src/ui/feedback';

type Props = NativeStackScreenProps<RootStackParamList, 'CreateChallenge'>;

const AREAS = [
  'Educación',
  'Sostenibilidad',
  'Ambiente',
  'Tecnología',
  'Sociedad',
  'Salud',
];

export default function CreateChallengeScreen({ navigation }: Props) {
  const di = useDI();
  const repo = useMemo(
    () => di.resolve<CommunityRepository>(TOKENS.CommunityRepo),
    [di],
  );
  const { showError, showSuccess } = useFeedback();

  const [step, setStep] = useState<1 | 2>(1);
  const [title, setTitle] = useState('');
  const [area, setArea] = useState('Educación');
  const [description, setDescription] = useState('');
  const [guidingQuestion, setGuidingQuestion] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const canContinue =
    title.trim().length > 3 &&
    area &&
    description.trim().length > 5 &&
    guidingQuestion.trim().length > 5;

  const handlePublish = async () => {
    if (!canContinue || submitting) return;
    setSubmitting(true);
    try {
      const created = await repo.createChallenge({
        title,
        area,
        description,
        guidingQuestion,
      });
      showSuccess('Reto publicado', 'Tu reto ya está disponible para toda la comunidad.');
      navigation.replace('CommunityChallengeDetail', { challengeId: created.id });
    } catch (err) {
      showError('Error al publicar reto', err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Top Header */}
        <View style={styles.topBar}>
          <Pressable
            style={styles.backBtn}
            onPress={() => {
              if (step === 2) setStep(1);
              else navigation.goBack();
            }}
          >
            <MaterialCommunityIcons name="arrow-left" size={18} color={colors.text} />
            <Text style={styles.backBtnText}>Volver</Text>
          </Pressable>
        </View>

        {/* Step Progress Line */}
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressBar,
              { width: step === 1 ? '50%' : '100%' },
            ]}
          />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {step === 1 ? (
            <>
              <Text style={styles.stepKicker}>CLÚSTER 1 · PASO 1 DE 2</Text>
              <Text style={styles.mainTitle}>Comparte tu inquietud</Text>
              <Text style={styles.subtitle}>
                Invita a la comunidad a reflexionar. No necesitas tener una solución.
              </Text>

              {/* Form Fields */}
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>Título del reto *</Text>
                <TextInput
                  placeholder="Resume la inquietud en una pregunta o frase"
                  placeholderTextColor={colors.subtle}
                  value={title}
                  onChangeText={setTitle}
                  style={styles.input}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>Área relacionada *</Text>
                <View style={styles.areaChips}>
                  {AREAS.map((a) => {
                    const sel = a === area;
                    return (
                      <Pressable
                        key={a}
                        style={[styles.areaChip, sel && styles.areaChipSel]}
                        onPress={() => setArea(a)}
                      >
                        <Text
                          style={[styles.areaChipText, sel && styles.areaChipTextSel]}
                        >
                          {a}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>Descripción breve *</Text>
                <TextInput
                  placeholder="¿Qué situación observaste y por qué vale la pena explorarla?"
                  placeholderTextColor={colors.subtle}
                  value={description}
                  onChangeText={setDescription}
                  style={[styles.input, styles.textArea]}
                  multiline
                  numberOfLines={4}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>Pregunta orientadora *</Text>
                <TextInput
                  placeholder="¿Qué pregunta puede invitar a otras personas a aportar?"
                  placeholderTextColor={colors.subtle}
                  value={guidingQuestion}
                  onChangeText={setGuidingQuestion}
                  style={[styles.input, styles.textArea]}
                  multiline
                  numberOfLines={3}
                />
              </View>

              <View style={{ marginTop: 24 }}>
                <GradientButton
                  label="Revisar información"
                  icon="arrow-right"
                  onPress={() => setStep(2)}
                  disabled={!canContinue}
                />
              </View>
            </>
          ) : (
            <>
              <Text style={styles.stepKicker}>CLÚSTER 1 · PASO 2 DE 2</Text>
              <Text style={styles.mainTitle}>Revisa antes de publicar</Text>
              <Text style={styles.subtitle}>
                Tu reto será una publicación independiente, no abrirá un tablero de proyecto.
              </Text>

              {/* Preview Card */}
              <View style={styles.previewCard}>
                <Text style={styles.previewArea}>{area.toUpperCase()}</Text>
                <Text style={styles.previewTitle}>{title}</Text>

                <Text style={styles.previewLabel}>DESCRIPCIÓN</Text>
                <Text style={styles.previewText}>{description}</Text>

                <Text style={styles.previewLabel}>PREGUNTA ORIENTADORA</Text>
                <View style={styles.guidingBox}>
                  <Text style={styles.guidingText}>{guidingQuestion}</Text>
                </View>

                <View style={styles.infoBanner}>
                  <MaterialCommunityIcons
                    name="creation"
                    size={20}
                    color={colors.primary}
                  />
                  <Text style={styles.infoBannerText}>
                    Se publicará en Retos e iniciativas para que la comunidad exprese interés y comente.
                  </Text>
                </View>
              </View>

              {/* Action Buttons */}
              <View style={styles.previewActions}>
                <Pressable
                  style={styles.editBtn}
                  onPress={() => setStep(1)}
                >
                  <Text style={styles.editBtnText}>Editar</Text>
                </Pressable>

                <Pressable
                  style={[
                    styles.publishBtn,
                    submitting && { opacity: 0.7 },
                  ]}
                  onPress={handlePublish}
                  disabled={submitting}
                >
                  <Text style={styles.publishBtnText}>
                    {submitting ? 'Publicando...' : 'Publicar reto'}
                  </Text>
                  <MaterialCommunityIcons name="send" size={16} color={colors.white} />
                </Pressable>
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.cream,
  },
  topBar: {
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
  },
  backBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  progressTrack: {
    height: 4,
    backgroundColor: '#EBE5F7',
    width: '100%',
  },
  progressBar: {
    height: '100%',
    backgroundColor: colors.primary,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 40,
  },
  stepKicker: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
    color: colors.primary,
  },
  mainTitle: {
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.5,
    color: colors.text,
    marginTop: 6,
    lineHeight: 34,
  },
  subtitle: {
    fontSize: 13.5,
    color: colors.muted,
    marginTop: 8,
    lineHeight: 20,
    marginBottom: 20,
  },
  formGroup: {
    marginBottom: 18,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 8,
  },
  input: {
    backgroundColor: colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    color: colors.text,
  },
  textArea: {
    height: 90,
    textAlignVertical: 'top',
  },
  areaChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  areaChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  areaChipSel: {
    backgroundColor: '#F3E8FF',
    borderColor: colors.primary,
  },
  areaChipText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.textSoft,
  },
  areaChipTextSel: {
    color: colors.primary,
    fontWeight: '800',
  },
  previewCard: {
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 10,
  },
  previewArea: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.accentOrange,
    letterSpacing: 0.8,
  },
  previewTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
    marginTop: 6,
    lineHeight: 26,
  },
  previewLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    color: colors.muted,
    marginTop: 16,
    marginBottom: 4,
  },
  previewText: {
    fontSize: 13.5,
    color: colors.textSoft,
    lineHeight: 20,
  },
  guidingBox: {
    backgroundColor: '#F5EEFC',
    borderRadius: 14,
    padding: 14,
    marginTop: 4,
  },
  guidingText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.primaryDark,
    lineHeight: 20,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#E8F5E9',
    borderRadius: 14,
    padding: 12,
    marginTop: 18,
  },
  infoBannerText: {
    flex: 1,
    fontSize: 12,
    color: '#2E7D32',
    lineHeight: 16,
    fontWeight: '600',
  },
  previewActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
  },
  editBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: colors.chipBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.text,
  },
  publishBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: colors.primary,
  },
  publishBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.white,
  },
});
