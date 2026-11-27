import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import React, { useMemo, useState } from 'react';
import {
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '@/src/core/theme/colors';
import { useAuth } from '@/src/features/auth/AuthContext';
import { RootStackParamList } from '@/src/navigation/types';
import { CircleIconButton } from '@/src/ui/components';
import { useFeedback } from '@/src/ui/feedback';

type Props = NativeStackScreenProps<RootStackParamList, 'CarnetDigital'>;

export default function CarnetDigitalScreen({ navigation, route }: Props) {
  const { user } = useAuth();
  const { showSuccess } = useFeedback();

  const [nfcActive, setNfcActive] = useState(false);

  const fullName = user?.name || 'Usuario';
  const career = user?.career || 'Estudiante';
  const initials = fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('') || 'US';

  // Generate deterministic ID like PRY-2025-1842
  const studentCode = useMemo(() => {
    const rawId = user?.id || user?.userId || '0001';
    const digits = rawId.replace(/\D/g, '').slice(-4) || '0001';
    return `PRY-2025-${digits.padStart(4, '0')}`;
  }, [user?.id, user?.userId]);

  const handleShare = async () => {
    try {
      await Share.share({
        message: `¡Hola! Este es mi perfil en Proyéctate: ${fullName} (${career}) · ID: ${studentCode} 🚀`,
      });
    } catch {
      // ignore
    }
  };

  const handleSimulateNfc = async () => {
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      // ignore on platforms without haptics
    }
    setNfcActive(true);
    showSuccess('¡NFC transmitido!', 'Tu carnet fue leído por el punto de contacto en el campus.');
    setTimeout(() => setNfcActive(false), 2500);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <CircleIconButton icon="arrow-left" onPress={() => navigation.goBack()} />
        <Text style={styles.headerTitle}>Carnet Proyéctate</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.container}>
        {/* CARNET CARD */}
        <LinearGradient
          colors={['#5E35B1', '#4527A0', '#311B92']}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.9, y: 1 }}
          style={styles.card}
        >
          {/* Top card brand */}
          <View style={styles.cardHeader}>
            <Text style={styles.brandText}>
              proyéctate<Text style={{ color: '#FF7043' }}>.</Text>
            </Text>
            <MaterialCommunityIcons name="creation" size={24} color="#EDE7F6" />
          </View>

          {/* User Initials Box */}
          <View style={styles.initialsBox}>
            <Text style={styles.initialsText}>{initials}</Text>
          </View>

          {/* User Info */}
          <View style={styles.userInfo}>
            <Text style={styles.nameText}>{fullName}</Text>
            <Text style={styles.careerText}>{career}</Text>
            <View style={styles.barContainer}>
              <View style={[styles.badgeBar, { backgroundColor: '#FFA726' }]} />
              <View style={[styles.badgeBar, { backgroundColor: '#66BB6A' }]} />
              <View style={[styles.badgeBar, { backgroundColor: '#42A5F5' }]} />
            </View>
          </View>

          {/* Bottom Card: ID and QR */}
          <View style={styles.cardFooter}>
            <View>
              <Text style={styles.idLabel}>ID PROYÉCTATE</Text>
              <Text style={styles.idValue}>{studentCode}</Text>
            </View>

            {/* QR Mockup */}
            <View style={styles.qrContainer}>
              <MaterialCommunityIcons name="qrcode" size={48} color={colors.white} />
            </View>
          </View>
        </LinearGradient>

        <Text style={styles.cardCaption}>
          Este carnet reúne tus intereses y te conecta con la comunidad.
        </Text>

        {/* Action Buttons */}
        <View style={styles.actionRow}>
          <Pressable style={styles.actionBtn} onPress={handleShare}>
            <MaterialCommunityIcons name="send-outline" size={18} color="#EDE7F6" />
            <Text style={styles.actionBtnText}>Compartir perfil</Text>
          </Pressable>

          <Pressable
            style={[styles.actionBtn, nfcActive && styles.actionBtnActive]}
            onPress={handleSimulateNfc}
          >
            <MaterialCommunityIcons
              name="creation"
              size={18}
              color={nfcActive ? '#69F0AE' : '#EDE7F6'}
            />
            <Text style={styles.actionBtnText}>
              {nfcActive ? 'Transmitiendo...' : 'Simular NFC'}
            </Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#1E172A',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.white,
  },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  card: {
    width: '100%',
    aspectRatio: 0.65,
    borderRadius: 28,
    padding: 24,
    justifyContent: 'space-between',
    shadowColor: '#5E35B1',
    shadowOpacity: 0.5,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandText: {
    fontSize: 20,
    fontWeight: '900',
    color: colors.white,
    letterSpacing: -0.5,
  },
  initialsBox: {
    width: 72,
    height: 72,
    borderRadius: 22,
    backgroundColor: '#FFCC80',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  initialsText: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.white,
  },
  userInfo: {
    marginTop: 20,
  },
  nameText: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.white,
    letterSpacing: -0.5,
    lineHeight: 32,
  },
  careerText: {
    fontSize: 14,
    color: '#D1C4E9',
    marginTop: 4,
    fontWeight: '500',
  },
  barContainer: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 10,
  },
  badgeBar: {
    width: 26,
    height: 5,
    borderRadius: 4,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 28,
  },
  idLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: '#B39DDB',
  },
  idValue: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.white,
    marginTop: 2,
    letterSpacing: 0.5,
  },
  qrContainer: {
    padding: 4,
  },
  cardCaption: {
    marginTop: 20,
    fontSize: 12.5,
    color: '#9E9E9E',
    textAlign: 'center',
    maxWidth: 280,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 22,
    width: '100%',
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  actionBtnActive: {
    borderColor: '#69F0AE',
    backgroundColor: 'rgba(105, 240, 174, 0.15)',
  },
  actionBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#EDE7F6',
  },
});
