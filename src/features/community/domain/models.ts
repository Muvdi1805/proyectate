export interface CommunityChallenge {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatarUrl: string;
  title: string;
  area: string; // e.g., 'Sostenibilidad' | 'Educación' | 'Ambiente' | 'Tecnología' | 'Sociedad'
  description: string; // "La inquietud"
  guidingQuestion: string; // "Pregunta orientadora"
  likesCount: number;
  likedByMe: boolean;
  contributionsCount: number;
  createdAt: Date;
}

export interface ChallengeContribution {
  id: string;
  challengeId: string;
  authorId: string;
  authorName: string;
  authorAvatarUrl: string;
  text: string;
  createdAt: Date;
}

export interface PollOption {
  text: string;
  votes: number;
}

export interface ValidationPost {
  id: string;
  authorId: string;
  authorName: string;
  teamName: string;
  title: string;
  content: string;
  imageUrl?: string;
  kind: 'update' | 'question' | 'poll';
  likesCount: number;
  likedByMe: boolean;
  commentsCount: number;
  pollOptions?: PollOption[];
  userVotedIndex?: number;
  createdAt: Date;
}
