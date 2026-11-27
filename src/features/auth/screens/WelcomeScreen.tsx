import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import {
  Image,
  ImageBackground,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '@/src/core/theme/colors';
import { RootStackParamList } from '@/src/navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Welcome'>;

export default function WelcomeScreen({ navigation }: Props) {
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* Hero Background Image */}
      <ImageBackground
        source={require('../../../../assets/images/proyectate-hero.jpg')}
        style={styles.heroBackground}
        resizeMode="cover"
      >
        {/* Top Logo */}
        <SafeAreaView style={styles.safeHeader} edges={['top']}>
          <Image
            source={require('../../../../assets/images/proyectate-logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </SafeAreaView>

        {/* Gradient Overlay for bottom content readability */}
        <LinearGradient
          colors={['transparent', 'rgba(26, 19, 44, 0.75)', '#1A132C', '#1A132C']}
          locations={[0, 0.35, 0.65, 1]}
          style={styles.bottomGradient}
        >
          <View style={styles.bottomContent}>
            <Text style={styles.kicker}>CONEXIONES QUE TRANSFORMAN</Text>
            <Text style={styles.title}>
              Tu idea puede{'\n'}llegar más lejos.
            </Text>
            <Text style={styles.subtitle}>
              Descubre proyectos, encuentra tu equipo y crea algo que importe.
            </Text>

            {/* Main CTA: Comenzar / Continuar -> leads to Role Selection */}
            <Pressable
              style={styles.ctaButton}
              onPress={() => navigation.navigate('RoleSelection')}
            >
              <Text style={styles.ctaButtonText}>Comenzar</Text>
              <MaterialCommunityIcons
                name="chevron-right"
                size={22}
                color={colors.primary}
              />
            </Pressable>

            {/* Login Link -> leads to normal login */}
            <Pressable
              style={styles.loginRow}
              onPress={() => navigation.navigate('Login')}
            >
              <Text style={styles.loginPrompt}>Ya tengo una cuenta · </Text>
              <Text style={styles.loginHighlight}>Iniciar sesión</Text>
            </Pressable>
          </View>
        </LinearGradient>
      </ImageBackground>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1A132C',
  },
  heroBackground: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  safeHeader: {
    paddingHorizontal: 24,
    paddingTop: 16,
  },
  logo: {
    width: 140,
    height: 42,
  },
  bottomGradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 100,
  },
  bottomContent: {
    paddingHorizontal: 26,
    paddingBottom: 38,
  },
  kicker: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.3,
    color: 'rgba(255, 255, 255, 0.75)',
    marginBottom: 10,
  },
  title: {
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '900',
    letterSpacing: -1,
    color: colors.white,
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 14.5,
    lineHeight: 21,
    color: 'rgba(255, 255, 255, 0.85)',
    marginBottom: 28,
    maxWidth: 320,
  },
  ctaButton: {
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  ctaButtonText: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.primary,
  },
  loginRow: {
    marginTop: 20,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loginPrompt: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  loginHighlight: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.white,
    textDecorationLine: 'underline',
  },
});
