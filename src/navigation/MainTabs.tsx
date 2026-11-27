import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { colors } from '@/src/core/theme/colors';
import CreateProjectScreen from '@/src/features/create/screens/CreateProjectScreen';
import ExploreScreen from '@/src/features/explore/screens/ExploreScreen';
import ConnectionsScreen from '@/src/features/social/screens/ConnectionsScreen';
import ValidationScreen from '@/src/features/community/screens/ValidationScreen';
import ProfileScreen from '@/src/features/profile/screens/ProfileScreen';
import { TabParamList } from './types';

const Tab = createBottomTabNavigator<TabParamList>();

const ICONS: Record<
  keyof TabParamList,
  React.ComponentProps<typeof MaterialCommunityIcons>['name']
> = {
  Explore: 'home-variant-outline',
  Connect: 'account-group-outline',
  Create: 'plus',
  Validate: 'creation-outline',
  Profile: 'account-outline',
};

const LABELS: Record<keyof TabParamList, string> = {
  Explore: 'Explorar',
  Connect: 'Conectar',
  Create: 'Crear',
  Validate: 'Validar',
  Profile: 'Perfil',
};

export default function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primaryDark,
        tabBarInactiveTintColor: colors.subtle,
        tabBarLabel: LABELS[route.name],
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: -2,
        },
        tabBarStyle: {
          height: Platform.OS === 'ios' ? 82 : 68,
          paddingTop: 6,
          backgroundColor: colors.white,
          borderTopWidth: 0,
          elevation: 8,
          shadowColor: colors.primaryDark,
          shadowOpacity: 0.1,
          shadowRadius: 18,
          shadowOffset: { width: 0, height: -4 },
        },
        tabBarIcon: ({ color, size }) =>
          route.name === 'Create' ? (
            <View style={styles.createButton}>
              <MaterialCommunityIcons name="plus" size={26} color={colors.white} />
            </View>
          ) : (
            <MaterialCommunityIcons name={ICONS[route.name]} size={size + 2} color={color} />
          ),
      })}
    >
      <Tab.Screen name="Explore" component={ExploreScreen} />
      <Tab.Screen name="Connect" component={ConnectionsScreen} />
      <Tab.Screen name="Create" component={CreateProjectScreen} />
      <Tab.Screen name="Validate" component={ValidationScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  createButton: {
    width: 48,
    height: 48,
    borderRadius: 16,
    marginTop: -18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderWidth: 4,
    borderColor: colors.cream,
    shadowColor: colors.primaryDark,
    shadowOpacity: 0.28,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
});
