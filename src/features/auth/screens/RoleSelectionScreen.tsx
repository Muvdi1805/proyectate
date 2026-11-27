import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '@/src/core/theme/colors';
import { AccountType } from '@/src/features/auth/domain/models';
import { useAuth } from '@/src/features/auth/AuthContext';
import { RootStackParamList } from '@/src/navigation/types';
import { GradientButton } from '@/src/ui/components';

type Props = NativeStackScreenProps<RootStackParamList, 'RoleSelection'>;
type Participant = AccountType | 'guest';

const participants: {
  id: Participant;
  title: string;
  description: string;
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
}[] = [
  {
    id: 'student',
    title: 'Estudiante',
    description: 'Quiero explorar, crear y colaborar',
    icon: 'school-outline',
  },
  {
    id: 'teacher',
    title: 'Tutor',
    description: 'Quiero orientar equipos e iniciativas',
    icon: 'account-heart-outline',
  },
  {
    id: 'guest',
    title: 'Invitado',
    description: 'Quiero descubrir sin registrarme',
    icon: 'compass-outline',
  },
];

export default function RoleSelectionScreen({ navigation }: Props) {
  const { continueAsGuest } = useAuth();
  const [participant, setParticipant] = useState<Participant>('student');

  const handleContinue = () => {
    if (participant === 'guest') {
      continueAsGuest();
      return;
    }
    navigation.navigate('Register', { accountType: participant as AccountType });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={10} style={styles.backBtn}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textSoft} />
        </Pressable>
      </View>

      <View style={styles.content}>
        <Image
          source={require('../../../../assets/images/proyectate-logo.png')}
          style={styles.brandImage}
          resizeMode="contain"
        />

        <Text style={styles.kicker}>BIENVENIDA A LA COMUNIDAD</Text>
        <Text style={styles.title}>¿Cómo quieres participar?</Text>
        <Text style={styles.subtitle}>
          Podrás cambiar esta opción cuando quieras.
        </Text>

        <View style={styles.options}>
          {participants.map((item) => {
            const selected = item.id === participant;
            return (
              <Pressable
                key={item.id}
                onPress={() => setParticipant(item.id)}
                style={[styles.option, selected && styles.selected]}
              >
                <View style={[styles.optionIcon, selected && styles.selectedIcon]}>
                  <MaterialCommunityIcons
                    name={item.icon}
                    size={22}
                    color={selected ? colors.primary : colors.muted}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.optionTitle}>{item.title}</Text>
                  <Text style={styles.optionText}>{item.description}</Text>
                </View>
                {selected ? (
                  <MaterialCommunityIcons
                    name="check"
                    size={20}
                    color={colors.primary}
                  />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.footer}>
        <GradientButton
          label={participant === 'guest' ? 'Entrar como invitado' : 'Continuar'}
          icon="arrow-right"
          onPress={handleContinue}
        />

        <Pressable onPress={() => navigation.navigate('Login')} style={styles.login}>
          <Text style={styles.loginText}>Ya tengo una cuenta · </Text>
          <Text style={styles.loginAction}>Iniciar sesión</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.cream },
  topBar: { paddingHorizontal: 20, paddingTop: 10 },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  content: { flex: 1, paddingHorizontal: 24, paddingTop: 10 },
  brandImage: { width: 142, height: 42, marginBottom: 20 },
  kicker: {
    fontSize: 11,
    letterSpacing: 1.1,
    fontWeight: '800',
    color: colors.primary,
  },
  title: {
    marginTop: 8,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.8,
    fontWeight: '900',
    color: colors.text,
  },
  subtitle: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
  options: { marginTop: 28, gap: 12 },
  option: {
    minHeight: 80,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  selected: {
    borderColor: colors.primary,
    backgroundColor: '#F7F3FF',
  },
  optionIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.chipBg,
  },
  selectedIcon: {
    backgroundColor: colors.primarySoft,
  },
  optionTitle: { fontSize: 15, fontWeight: '800', color: colors.textSoft },
  optionText: { marginTop: 2, fontSize: 12, color: colors.muted },
  footer: { paddingHorizontal: 24, paddingBottom: 24 },
  login: {
    marginTop: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loginText: { fontSize: 13, color: colors.muted },
  loginAction: { fontSize: 13, fontWeight: '800', color: colors.primary },
});
