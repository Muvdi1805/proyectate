import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { CompositeScreenProps } from '@react-navigation/native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useMemo, useState } from 'react';
import {
  ActionSheetIOS,
  Alert,
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { pickAndUploadImage, takeAndUploadPhoto } from '@/src/core/cloudinary/upload';
import { useDI } from '@/src/core/di/DIProvider';
import { TOKENS } from '@/src/core/di/tokens';
import { colors } from '@/src/core/theme/colors';
import { CreateRepository } from '@/src/features/create/data/CreateRepository';
import { RootStackParamList, TabParamList } from '@/src/navigation/types';
import { AppTextInput, GradientButton } from '@/src/ui/components';
import { useFeedback } from '@/src/ui/feedback';

type Props = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, 'Create'>,
  NativeStackScreenProps<RootStackParamList>
>;

const AVAILABLE_CATEGORIES = [
  'Tech',
  'Innovación social',
  'Medio Ambiente',
  'Arte y Diseño',
  'Salud',
  'Educación',
  'Impacto Social',
];

const DEFAULT_ROLES = ['Desarrollo Frontend', 'Diseño UI/UX'];

export default function CreateProjectScreen({ navigation }: Props) {
  const di = useDI();
  const repository = useMemo(
    () => di.resolve<CreateRepository>(TOKENS.CreateRepo),
    [di],
  );
  const { showSuccess, showError } = useFeedback();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [vision, setVision] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [uploadingCover, setUploadingCover] = useState(false);
  const [categories, setCategories] = useState<string[]>(['Tech']);
  const [roles, setRoles] = useState<string[]>(DEFAULT_ROLES);
  const [roleInput, setRoleInput] = useState('');
  const [vacancies, setVacancies] = useState(2);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<0 | 1 | 2>(0);

  const toggleCategory = (category: string) => {
    setCategories((current) => {
      if (!current.includes(category)) return [...current, category];
      if (current.length === 1) return current;
      return current.filter((value) => value !== category);
    });
  };

  const addRole = () => {
    const trimmed = roleInput.trim();
    if (!trimmed || roles.includes(trimmed)) return;
    setRoles((current) => [...current, trimmed]);
    setRoleInput('');
  };

  const reset = () => {
    setTitle('');
    setDescription('');
    setVision('');
    setImageUrl('');
    setCategories(['Tech']);
    setRoles(DEFAULT_ROLES);
    setRoleInput('');
    setVacancies(2);
  };

  const handlePickCover = () => {
    const doUpload = async (source: 'gallery' | 'camera') => {
      setUploadingCover(true);
      try {
        const result =
          source === 'camera'
            ? await takeAndUploadPhoto({ aspect: [16, 9], quality: 0.85 })
            : await pickAndUploadImage({ aspect: [16, 9], quality: 0.85 });
        if (result.success) {
          setImageUrl(result.url);
        } else if (
          result.error !== 'Selección cancelada.' &&
          result.error !== 'Captura cancelada.'
        ) {
          Alert.alert('Error al subir imagen', result.error);
        }
      } finally {
        setUploadingCover(false);
      }
    };

    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: ['Cancelar', 'Elegir de la galería', 'Tomar foto'], cancelButtonIndex: 0 },
        (idx) => {
          if (idx === 1) doUpload('gallery');
          if (idx === 2) doUpload('camera');
        },
      );
    } else {
      Alert.alert('Imagen de portada', 'Elige cómo cargar la imagen:', [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Galería', onPress: () => doUpload('gallery') },
        { text: 'Cámara', onPress: () => doUpload('camera') },
      ]);
    }
  };

  const submit = async () => {
    const cleanTitle = title.trim();
    const cleanDescription = description.trim();
    if (!cleanTitle) {
      showError('Campo obligatorio', 'Por favor ingresa el título del proyecto');
      return;
    }
    if (!cleanDescription) {
      showError('Campo obligatorio', 'Por favor ingresa una breve descripción');
      return;
    }
    if (!categories.length) {
      showError('Categoría requerida', 'Selecciona al menos una categoría');
      return;
    }
    if (!roles.length) {
      showError('Roles requeridos', 'Agrega al menos un rol que busques en tu equipo');
      return;
    }

    setLoading(true);
    try {
      const projectId = await repository.createProject({
        title: cleanTitle,
        description: cleanDescription,
        vision: vision.trim(),
        categories,
        roles,
        vacancies,
        imageUrl: imageUrl.trim() || null,
      });

      showSuccess('¡Proyecto publicado!', 'Tu proyecto ahora está visible para toda la comunidad');
      reset();
      setStep(0);
      navigation.navigate('ProjectDetail', { projectId });
    } catch (error) {
      showError('Error al crear proyecto', error);
    } finally {
      setLoading(false);
    }
  };

  const validateStep1 = () => {
    if (!title.trim()) {
      showError('Campo obligatorio', 'Ingresa el nombre de la propuesta');
      return;
    }
    if (!description.trim()) {
      showError('Campo obligatorio', 'Cuéntanos qué quieres lograr');
      return;
    }
    setStep(2);
  };

  if (step === 0) {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <ScrollView contentContainerStyle={styles.choicePage}>
          <View style={styles.choiceIcon}>
            <MaterialCommunityIcons name="creation" size={32} color={colors.primary} />
          </View>
          <Text style={styles.choiceKicker}>HAZ QUE SUCEDA</Text>
          <Text style={styles.choiceTitle}>¿Qué quieres crear?</Text>
          <Text style={styles.choiceCopy}>
            Todo gran proyecto comienza con una pregunta, una idea o un equipo con ganas.
          </Text>

          {/* Option 1: Compartir un reto (Figma Page 27) */}
          <Pressable
            style={styles.choiceCard}
            onPress={() => navigation.navigate('CreateChallenge')}
          >
            <View style={[styles.choiceCardIcon, { backgroundColor: '#E0F2F1' }]}>
              <MaterialCommunityIcons name="chat-question-outline" size={24} color="#00897B" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.choiceCardKicker}>CLÚSTER 1 · EXPLORAR JUNTOS</Text>
              <Text style={styles.choiceCardTitle}>Compartir un reto</Text>
              <Text style={styles.choiceCardCopy}>
                Publica una inquietud y abre la conversación con la comunidad.
              </Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={22} color={colors.muted} />
          </Pressable>

          {/* Option 2: Crear una propuesta (Figma Page 27) */}
          <Pressable style={styles.choiceCard} onPress={() => setStep(1)}>
            <View style={[styles.choiceCardIcon, { backgroundColor: '#FFEBEE' }]}>
              <MaterialCommunityIcons name="creation" size={24} color="#E53935" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.choiceCardKicker}>TENGO UNA IDEA</Text>
              <Text style={styles.choiceCardTitle}>Crear una propuesta</Text>
              <Text style={styles.choiceCardCopy}>
                Compártela, recibe comentarios y encuentra aliados.
              </Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={22} color={colors.muted} />
          </Pressable>

          {/* Option 3: Proyecto colaborativo (Figma Page 27) */}
          <Pressable style={styles.choiceCard} onPress={() => setStep(1)}>
            <View style={[styles.choiceCardIcon, { backgroundColor: '#EDE7F6' }]}>
              <MaterialCommunityIcons name="account-group-outline" size={24} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.choiceCardKicker}>CLÚSTER 2 · LISTOS PARA AVANZAR</Text>
              <Text style={styles.choiceCardTitle}>Proyecto colaborativo</Text>
              <Text style={styles.choiceCardCopy}>
                Organiza un equipo, objetivos y herramientas de trabajo.
              </Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={22} color={colors.muted} />
          </Pressable>

          {/* Draft banner */}
          <View style={styles.draftBox}>
            <MaterialCommunityIcons name="pencil-outline" size={20} color={colors.muted} />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={styles.draftTitle}>Tienes 1 borrador</Text>
              <Text style={styles.draftSubtitle} numberOfLines={1}>
                {'“Sistema de rutas seguras...”'}
              </Text>
            </View>
            <Pressable
              onPress={() => {
                setTitle('Sistema de rutas seguras');
                setDescription('Iniciativa para mapear trayectos iluminados y seguros hacia el campus.');
                setStep(1);
              }}
            >
              <Text style={styles.draftAction}>Continuar</Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <Pressable onPress={() => setStep(step === 2 ? 1 : 0)} style={styles.back}>
            <MaterialCommunityIcons name="arrow-left" size={18} color={colors.primary} />
            <Text style={styles.backText}>Volver</Text>
          </Pressable>
          <Text style={styles.kicker}>PASO {step} DE 2 · PROPUESTA</Text>
          <View style={styles.progressTrack}>
            <View style={[styles.progressValue, { width: step === 1 ? '50%' : '100%' }]} />
          </View>
          <Text style={styles.title}>{step === 1 ? 'Cuéntanos la idea' : 'Dale contexto'}</Text>
          <Text style={styles.subtitle}>
            {step === 1
              ? 'No tiene que estar perfecta. Empieza por lo esencial.'
              : 'Esto ayudará a que las personas correctas te encuentren.'}
          </Text>

          {step === 1 ? (
            <View style={{ gap: 16 }}>
              <AppTextInput
                label="Nombre de la propuesta *"
                placeholder="Un nombre breve y memorable"
                icon="lightbulb-outline"
                value={title}
                onChangeText={setTitle}
                style={styles.input}
              />
              <AppTextInput
                label="Descripción *"
                placeholder="¿Qué quieres lograr y por qué importa?"
                icon="note-outline"
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={3}
                style={styles.input}
              />
              <AppTextInput
                label="Problemática"
                placeholder="¿Qué situación quieres transformar?"
                icon="alert-circle-outline"
                value={vision}
                onChangeText={setVision}
                multiline
                numberOfLines={3}
                style={styles.input}
              />

              <View style={styles.formFooterRow}>
                <Pressable style={styles.draftBtn} onPress={() => setStep(0)}>
                  <Text style={styles.draftBtnText}>Guardar borrador</Text>
                </Pressable>
                <View style={{ flex: 1 }}>
                  <GradientButton
                    label="Continuar"
                    icon="arrow-right"
                    onPress={validateStep1}
                  />
                </View>
              </View>
            </View>
          ) : (
            <View style={{ gap: 16 }}>
              <Text style={styles.fieldLabel}>Categoría</Text>
              <View style={styles.wrap}>
                {AVAILABLE_CATEGORIES.map((category) => {
                  const selected = categories.includes(category);
                  return (
                    <Pressable
                      key={category}
                      onPress={() => toggleCategory(category)}
                      style={[
                        styles.chip,
                        selected && styles.chipSelected,
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          selected && styles.chipTextSelected,
                        ]}
                      >
                        {category}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>¿Qué necesitas? (Roles en el equipo)</Text>
              <View style={styles.row}>
                <AppTextInput
                  label="Nuevo rol"
                  placeholder="Ej. Desarrollador Flutter o Diseñador"
                  value={roleInput}
                  onChangeText={setRoleInput}
                  style={[styles.input, { flex: 1 }]}
                />
                <Pressable onPress={addRole} style={styles.addButton}>
                  <MaterialCommunityIcons name="plus" size={24} color={colors.white} />
                </Pressable>
              </View>

              <View style={styles.wrap}>
                {roles.map((role) => (
                  <View key={role} style={styles.tag}>
                    <Text style={styles.tagText}>{role}</Text>
                    <Pressable
                      onPress={() =>
                        setRoles((current) => current.filter((r) => r !== role))
                      }
                    >
                      <MaterialCommunityIcons
                        name="close"
                        size={16}
                        color={colors.primary}
                      />
                    </Pressable>
                  </View>
                ))}
              </View>

              {/* Cover image picker */}
              <Pressable style={styles.coverPicker} onPress={handlePickCover} disabled={uploadingCover}>
                {imageUrl ? (
                  <>
                    <Image source={{ uri: imageUrl }} style={styles.coverPreview} resizeMode="cover" />
                    <View style={styles.coverEditBadge}>
                      <MaterialCommunityIcons name="pencil" size={14} color={colors.white} />
                    </View>
                  </>
                ) : (
                  <View style={styles.coverPlaceholder}>
                    {uploadingCover ? (
                      <ActivityIndicator color={colors.primary} />
                    ) : (
                      <>
                        <MaterialCommunityIcons name="image-plus" size={28} color={colors.primary} />
                        <Text style={styles.coverPlaceholderText}>Agregar imagen de portada</Text>
                        <Text style={styles.coverPlaceholderHint}>16:9 · Se sube a Cloudinary</Text>
                      </>
                    )}
                  </View>
                )}
              </Pressable>

              <View style={styles.formFooterRow}>
                <Pressable style={styles.draftBtn} onPress={() => setStep(0)}>
                  <Text style={styles.draftBtnText}>Guardar borrador</Text>
                </Pressable>
                <View style={{ flex: 1 }}>
                  <GradientButton
                    label="Publicar"
                    icon="check"
                    loading={loading}
                    onPress={submit}
                  />
                </View>
              </View>
            </View>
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
  choicePage: {
    paddingHorizontal: 24,
    paddingTop: 36,
    paddingBottom: 36,
  },
  choiceIcon: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: '#F3E8FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  choiceKicker: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
    color: colors.primary,
  },
  choiceTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: colors.text,
    letterSpacing: -0.5,
    marginTop: 6,
  },
  choiceCopy: {
    fontSize: 14,
    color: colors.muted,
    lineHeight: 20,
    marginTop: 8,
    marginBottom: 24,
  },
  choiceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
    gap: 14,
  },
  choiceCardIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  choiceCardKicker: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: colors.primary,
  },
  choiceCardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
    marginTop: 2,
  },
  choiceCardCopy: {
    fontSize: 12.5,
    color: colors.muted,
    lineHeight: 17,
    marginTop: 4,
  },
  draftBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F7F4FA',
    borderRadius: 16,
    padding: 16,
    marginTop: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  draftTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.text,
  },
  draftSubtitle: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
  draftAction: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.primary,
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 40,
  },
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    marginBottom: 16,
  },
  backText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  kicker: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
    color: colors.primary,
  },
  progressTrack: {
    height: 4,
    backgroundColor: '#EBE5F7',
    borderRadius: 2,
    marginVertical: 10,
  },
  progressValue: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 2,
  },
  title: {
    fontSize: 26,
    fontWeight: '900',
    color: colors.text,
    letterSpacing: -0.5,
    marginTop: 6,
  },
  subtitle: {
    fontSize: 13.5,
    color: colors.muted,
    lineHeight: 19,
    marginTop: 6,
    marginBottom: 20,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 8,
  },
  input: {
    backgroundColor: colors.white,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipSelected: {
    backgroundColor: '#F3E8FF',
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 12.5,
    color: colors.textSoft,
    fontWeight: '600',
  },
  chipTextSelected: {
    color: colors.primary,
    fontWeight: '800',
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#EDE7F6',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  tagText: {
    fontSize: 12.5,
    color: colors.primary,
    fontWeight: '700',
  },
  formFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 20,
  },
  draftBtn: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: colors.chipBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  draftBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.muted,
  },
  coverPicker: {
    marginTop: 8,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: colors.primaryBorder,
    borderStyle: 'dashed',
  },
  coverPreview: {
    width: '100%',
    height: 160,
    borderRadius: 14,
  },
  coverEditBadge: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: 20,
    padding: 8,
  },
  coverPlaceholder: {
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.primarySoft,
  },
  coverPlaceholderText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
  },
  coverPlaceholderHint: {
    fontSize: 11.5,
    color: colors.muted,
  },
});
