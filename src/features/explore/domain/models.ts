export interface ProjectMember {
  name: string;
  avatarUrl: string;
  discipline: string;
}

export interface ProjectRole {
  name: string;
  hasSkill: boolean;
}

export interface Project {
  id: string;
  authorId: string;
  title: string;
  description: string;
  vision: string;
  authorName: string;
  authorCareer: string;
  authorAvatarUrl: string;
  categories: string[];
  matchPercentage: number;
  imageUrl?: string | null;
  vacancies: number;
  roles: ProjectRole[];
  members: ProjectMember[];
  requestedToJoin: boolean;
}

/**
 * A post on a project's page, stored in the `project_post` table:
 * - update:  progress the team publishes in "Avances" (members only)
 * - comment: an opinion or idea anyone leaves in "Comunidad"
 * - reply:   a team answer to a comment (members only), `parentId` = comment
 */
export type ProjectPostKind = 'update' | 'comment' | 'reply';

export interface ProjectPost {
  id: string;
  projectId: string;
  kind: ProjectPostKind;
  parentId: string | null;
  authorId: string;
  authorName: string;
  content: string;
  createdAt: Date;
}

export const FOR_YOU_CATEGORY = 'Para Ti';

export const DEFAULT_CATEGORIES = [
  FOR_YOU_CATEGORY,
  'Medio Ambiente',
  'Tech',
  'Arte y Diseño',
  'Salud',
  'Investigación Académica',
];
