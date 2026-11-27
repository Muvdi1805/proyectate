import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '@/src/core/theme/colors';
import { RootStackParamList } from '@/src/navigation/types';
import { CircleIconButton, GradientButton } from '@/src/ui/components';
import { useFeedback } from '@/src/ui/feedback';

type Props = NativeStackScreenProps<RootStackParamList, 'TotemCampus'>;

export default function TotemCampusScreen({ navigation }: Props) {
  const [step, setStep] = useState<1 | 2>(1);
  const { showSuccess } = useFeedback();

  const handleScanCard = () => {
    showSuccess('Carnet escaneado', 'Sesión cargada en el tótem del campus.');
    setStep(2);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      {/* Top Header */}
      <View style={styles.topBar}>
        <CircleIconButton icon="close" onPress={() => navigation.goBack()} />
        <Text style={styles.topLogo}>
          proyéctate<Text style={{ color: colors.accentOrange }}>.</Text>
        </Text>
        <Text style={styles.topLabel}>TÓTEM CAMPUS</Text>
      </View>

      {step === 1 ? (
        <View style={styles.stepContent}>
          {/* Circular Graphic */}
          <View style={styles.circleGraphic}>
            <View style={styles.circleOuter}>
              <View style={styles.circleInner}>
                <MaterialCommunityIcons name="creation" size={38} color={colors.primary} />
              </View>
            </View>
          </View>

          <Text style={styles.kicker}>CONECTA EN EL CAMPUS</Text>
          <Text style={styles.title}>Tu próxima idea puede empezar aquí.</Text>
          <Text style={styles.subtitle}>
            Descubre proyectos, personas y oportunidades de la comunidad Uninorte.
          </Text>

          <View style={styles.buttonGroup}>
            <GradientButton
              label="Comenzar"
              icon="arrow-right"
              onPress={() => setStep(2)}
            />
            <Pressable style={styles.secondaryBtn} onPress={handleScanCard}>
              <Text style={styles.secondaryBtnText}>Escanear QR o carnet</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <View style={styles.stepContent}>
          <Text style={styles.kicker}>ELIGE UNA EXPERIENCIA</Text>
          <Text style={styles.title}>¿Qué quieres hacer?</Text>

          <View style={styles.grid}>
            {/* Card 1 */}
            <Pressable
              style={styles.gridCard}
              onPress={() => {
                navigation.navigate('Tabs', { screen: 'Explore' });
              }}
            >
              <View style={styles.cardIcon}>
                <MaterialCommunityIcons name="magnify" size={26} color={colors.primary} />
              </View>
              <Text style={styles.cardTitle}>Explorar proyectos</Text>
              <Text style={styles.cardDesc}>Conoce iniciativas abiertas</Text>
            </Pressable>

            {/* Card 2 */}
            <Pressable
              style={styles.gridCard}
              onPress={() => {
                navigation.navigate('Tabs', { screen: 'Connect' });
              }}
            >
              <View style={styles.cardIcon}>
                <MaterialCommunityIcons
                  name="account-group-outline"
                  size={26}
                  color={colors.primary}
                />
              </View>
              <Text style={styles.cardTitle}>Descubrir personas</Text>
              <Text style={styles.cardDesc}>Conecta por intereses</Text>
            </Pressable>

            {/* Card 3 */}
            <Pressable
              style={styles.gridCard}
              onPress={() => {
                navigation.navigate('Tabs', { screen: 'Explore' });
              }}
            >
              <View style={styles.cardIcon}>
                <MaterialCommunityIcons name="creation" size={26} color={colors.primary} />
              </View>
              <Text style={styles.cardTitle}>Ver convocatorias</Text>
              <Text style={styles.cardDesc}>Retos y oportunidades</Text>
            </Pressable>

            {/* Card 4 */}
            <Pressable
              style={styles.gridCard}
              onPress={() => {
                navigation.navigate('CarnetDigital');
              }}
            >
              <View style={styles.cardIcon}>
                <MaterialCommunityIcons
                  name="qrcode-scan"
                  size={26}
                  color={colors.primary}
                />
              </View>
              <Text style={styles.cardTitle}>Solicitar mi carnet</Text>
              <Text style={styles.cardDesc}>Identidad Proyéctate</Text>
            </Pressable>
          </View>

          <Pressable style={styles.backBtn} onPress={() => setStep(1)}>
            <Text style={styles.backBtnText}>Volver al inicio</Text>
          </Pressable>
        </View>
      )}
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
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  topLogo: {
    fontSize: 18,
    fontWeight: '900',
    color: colors.text,
  },
  topLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: colors.muted,
  },
  stepContent: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 32,
    alignItems: 'center',
  },
  circleGraphic: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: '#EDE7F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 20,
  },
  circleOuter: {
    width: 110,
    height: 110,
    borderRadius: 55,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleInner: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kicker: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
    color: colors.primary,
    marginTop: 10,
  },
  title: {
    fontSize: 26,
    fontWeight: '900',
    color: colors.text,
    textAlign: 'center',
    marginTop: 8,
    letterSpacing: -0.5,
    lineHeight: 32,
  },
  subtitle: {
    fontSize: 14,
    color: colors.muted,
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 20,
    maxWidth: 300,
  },
  buttonGroup: {
    width: '100%',
    marginTop: 40,
    gap: 12,
  },
  secondaryBtn: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: colors.chipBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  grid: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    marginTop: 26,
    justifyContent: 'space-between',
  },
  gridCard: {
    width: '47.5%',
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.text,
  },
  cardDesc: {
    fontSize: 11.5,
    color: colors.muted,
    marginTop: 4,
  },
  backBtn: {
    marginTop: 36,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 14,
    backgroundColor: colors.chipBg,
  },
  backBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.muted,
  },
});
