import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useMemo, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useDI } from '@/src/core/di/DIProvider';
import { TOKENS } from '@/src/core/di/tokens';
import { colors } from '@/src/core/theme/colors';
import { ProfileRepository } from '@/src/features/profile/data/ProfileRepository';
import { RootStackParamList } from '@/src/navigation/types';
import { GradientButton } from '@/src/ui/components';
import { useFeedback } from '@/src/ui/feedback';

type Props = NativeStackScreenProps<RootStackParamList, 'InterestsOnboarding'>;

const ALL_INTERESTS = [
  'Diseño',
  'Tecnología',
  'Sostenibilidad',
  'Educación',
  'Salud',
  'Cultura',
  'Emprendimiento',
  'Ciencias',
  'Impacto social',
];

export default function InterestsOnboardingScreen({ navigation }: Props) {
  const di = useDI();
  const profileRepo = useMemo(
    () => di.resolve<ProfileRepository>(TOKENS.ProfileRepo),
    [di],
  );
  const { showSuccess } = useFeedback();

  const [selected, setSelected] = useState<string[]>(['Diseño', 'Tecnología']);
  const [submitting, setSubmitting] = useState(false);

  const toggleInterest = (name: string) => {
    setSelected((curr) =>
      curr.includes(name) ? curr.filter((i) => i !== name) : [...curr, name],
    );
  };

  const handleFinish = async () => {
    if (selected.length < 2 || submitting) return;
    setSubmitting(true);
    try {
      // Save interests to profile repository
      for (const interest of selected) {
        await profileRepo.addInterest(interest).catch(() => {});
      }
      showSuccess('¡Bienvenido!', 'Tus intereses fueron guardados.');
      navigation.replace('Tabs', { screen: 'Explore' });
    } catch {
      navigation.replace('Tabs', { screen: 'Explore' });
    } finally {
      setSubmitting(false);
    }
  };

  const canContinue = selected.length >= 2;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.content}>
        {/* Top brand & step */}
        <View style={styles.topRow}>
          <Text style={styles.brandText}>
            proyéctate<Text style={{ color: colors.accentOrange }}>.</Text>
          </Text>
          <Text style={styles.stepText}>2/2</Text>
        </View>

        <Text style={styles.kicker}>PERSONALIZA TU EXPERIENCIA</Text>
        <Text style={styles.title}>¿Qué temas te inspiran?</Text>
        <Text style={styles.subtitle}>
          Elige al menos dos. Usaremos esto para recomendarte proyectos y personas.
        </Text>

        {/* Chips list */}
        <View style={styles.chipsContainer}>
          {ALL_INTERESTS.map((item) => {
            const isSelected = selected.includes(item);
            return (
              <Pressable
                key={item}
                style={[styles.chip, isSelected && styles.chipSelected]}
                onPress={() => toggleInterest(item)}
              >
                <Text
                  style={[
                    styles.chipText,
                    isSelected && styles.chipTextSelected,
                  ]}
                >
                  {item}
                </Text>
                {isSelected ? (
                  <MaterialCommunityIcons
                    name="check"
                    size={16}
                    color={colors.primary}
                    style={{ marginLeft: 6 }}
                  />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <GradientButton
          label="Entrar a Proyéctate"
          onPress={handleFinish}
          disabled={!canContinue || submitting}
        />
        <Text style={styles.selectedCountText}>
          {selected.length} {selected.length === 1 ? 'interés seleccionado' : 'intereses seleccionados'}
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.cream,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 36,
  },
  brandText: {
    fontSize: 22,
    fontWeight: '900',
    color: colors.text,
  },
  stepText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.muted,
  },
  kicker: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
    color: colors.primary,
  },
  title: {
    fontSize: 30,
    fontWeight: '900',
    color: colors.text,
    letterSpacing: -0.5,
    marginTop: 8,
    lineHeight: 36,
  },
  subtitle: {
    fontSize: 14,
    color: colors.muted,
    marginTop: 10,
    lineHeight: 20,
    maxWidth: 320,
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 32,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 24,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipSelected: {
    backgroundColor: '#F3E8FF',
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: colors.textSoft,
  },
  chipTextSelected: {
    color: colors.primary,
    fontWeight: '800',
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 28,
    alignItems: 'center',
  },
  selectedCountText: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 12,
    fontWeight: '600',
  },
});
