import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';

import { useAuth } from '@/src/features/auth/AuthContext';
import LoginScreen from '@/src/features/auth/screens/LoginScreen';
import RegisterScreen from '@/src/features/auth/screens/RegisterScreen';
import WelcomeScreen from '@/src/features/auth/screens/WelcomeScreen';
import RoleSelectionScreen from '@/src/features/auth/screens/RoleSelectionScreen';
import InterestsOnboardingScreen from '@/src/features/auth/screens/InterestsOnboardingScreen';
import ProjectDetailScreen from '@/src/features/explore/screens/ProjectDetailScreen';
import RequestSentScreen from '@/src/features/explore/screens/RequestSentScreen';
import AppliedProjectDetailScreen from '@/src/features/project/screens/AppliedProjectDetailScreen';
import EditProjectScreen from '@/src/features/project/screens/EditProjectScreen';
import TeamManagementScreen from '@/src/features/project/screens/TeamManagementScreen';
import MyProjectsScreen from '@/src/features/project/screens/MyProjectsScreen';
import EditProfileScreen from '@/src/features/profile/screens/EditProfileScreen';
import PublicProfileScreen from '@/src/features/profile/screens/PublicProfileScreen';
import CarnetDigitalScreen from '@/src/features/profile/screens/CarnetDigitalScreen';
import TotemCampusScreen from '@/src/features/campus/screens/TotemCampusScreen';
import CreateChallengeScreen from '@/src/features/community/screens/CreateChallengeScreen';
import CommunityChallengeDetailScreen from '@/src/features/community/screens/CommunityChallengeDetailScreen';
import ProjectChatScreen from '@/src/features/workspace/screens/ProjectChatScreen';
import WorkspaceScreen from '@/src/features/workspace/screens/WorkspaceScreen';
import NotificationsScreen from '@/src/features/social/screens/NotificationsScreen';
import ConnectionsScreen from '@/src/features/social/screens/ConnectionsScreen';
import MessagesScreen from '@/src/features/social/screens/MessagesScreen';
import DirectChatScreen from '@/src/features/social/screens/DirectChatScreen';
import MainTabs from './MainTabs';
import { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootNavigator() {
  const { status } = useAuth();
  const signedIn = status === 'signedIn';

  return (
    <Stack.Navigator
      key={signedIn ? 'app' : 'auth'}
      screenOptions={{ headerShown: false, animation: 'slide_from_right' }}
    >
      {signedIn ? (
        <>
          <Stack.Screen name="Tabs" component={MainTabs} />
          <Stack.Screen name="ProjectDetail" component={ProjectDetailScreen} />
          <Stack.Screen name="RequestSent" component={RequestSentScreen} />
          <Stack.Screen name="PublicProfile" component={PublicProfileScreen} />
          <Stack.Screen name="TeamManagement" component={TeamManagementScreen} />
          <Stack.Screen name="EditProject" component={EditProjectScreen} />
          <Stack.Screen
            name="AppliedProjectDetail"
            component={AppliedProjectDetailScreen}
          />
          <Stack.Screen name="EditProfile" component={EditProfileScreen} />
          <Stack.Screen name="CarnetDigital" component={CarnetDigitalScreen} />
          <Stack.Screen name="TotemCampus" component={TotemCampusScreen} />
          <Stack.Screen name="CreateChallenge" component={CreateChallengeScreen} />
          <Stack.Screen
            name="CommunityChallengeDetail"
            component={CommunityChallengeDetailScreen}
          />
          <Stack.Screen name="MyProjects" component={MyProjectsScreen} />
          <Stack.Screen name="Workspace" component={WorkspaceScreen} />
          <Stack.Screen name="ProjectChat" component={ProjectChatScreen} />
          <Stack.Screen name="Notifications" component={NotificationsScreen} />
          <Stack.Screen name="Connections" component={ConnectionsScreen} />
          <Stack.Screen name="Messages" component={MessagesScreen} />
          <Stack.Screen name="DirectChat" component={DirectChatScreen} />
        </>
      ) : (
        <>
          <Stack.Screen name="Welcome" component={WelcomeScreen} />
          <Stack.Screen name="RoleSelection" component={RoleSelectionScreen} />
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
          <Stack.Screen
            name="InterestsOnboarding"
            component={InterestsOnboardingScreen}
          />
        </>
      )}
    </Stack.Navigator>
  );
}
