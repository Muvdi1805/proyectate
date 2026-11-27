import { NavigatorScreenParams } from '@react-navigation/native';

import { AppliedProject } from '@/src/features/project/domain/models';

export type TabParamList = {
  Explore: undefined;
  Connect: undefined;
  Create: undefined;
  Validate: undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  Welcome: undefined;
  RoleSelection: undefined;
  Login: undefined;
  Register: { email?: string; accountType?: 'student' | 'teacher' } | undefined;
  InterestsOnboarding: undefined;
  Notifications: undefined;
  Messages: undefined;
  DirectChat: {
    recipientId: string;
    recipientName: string;
    fallbackAvatar?: string;
  };
  Connections: undefined;
  Tabs: NavigatorScreenParams<TabParamList> | undefined;
  ProjectDetail: { projectId: string };
  RequestSent: { projectId: string };
  PublicProfile: {
    userId: string;
    fallbackName?: string;
    fallbackCareer?: string;
    fallbackAvatarUrl?: string;
  };
  TeamManagement: { projectId: string };
  EditProject: { projectId: string };
  AppliedProjectDetail: { project: AppliedProject };
  EditProfile: undefined;
  Workspace: { projectId: string; projectTitle: string; isOwner: boolean };
  ProjectChat: { projectId: string; projectTitle: string };
  CarnetDigital: { userId?: string } | undefined;
  TotemCampus: undefined;
  CreateChallenge: undefined;
  CommunityChallengeDetail: { challengeId: string };
  MyProjects: undefined;
};

declare global {
  namespace ReactNavigation {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface RootParamList extends RootStackParamList {}
  }
}
