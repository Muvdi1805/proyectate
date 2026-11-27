export type AccountType = 'student' | 'teacher';

export const ACCOUNT_TYPE_LABEL: Record<AccountType, string> = {
  student: 'Estudiante',
  teacher: 'Profesor',
};

export function accountTypeFrom(value: unknown): AccountType | null {
  return value === 'student' || value === 'teacher' ? value : null;
}

export interface UserSession {
  userId: string;
  id?: string;
  email: string;
  name: string;
  role?: string | null;
  career?: string | null;
  avatarUrl?: string | null;
  accountType: AccountType | null;
}

export function userSessionFrom(map: Record<string, unknown>): UserSession {
  const extra = (map.extra ?? null) as Record<string, unknown> | null;
  const uid = String(map.userId ?? map.user_id ?? map._id ?? map.id ?? '');
  return {
    userId: uid,
    id: uid,
    email: String(map.email ?? ''),
    name: String(map.name ?? ''),
    role: map.role == null ? null : String(map.role),
    career: (map.career ?? extra?.career) != null ? String(map.career ?? extra?.career) : null,
    avatarUrl: (map.avatarUrl ?? map.avatar_url ?? extra?.avatar_url) != null ? String(map.avatarUrl ?? map.avatar_url ?? extra?.avatar_url) : null,
    accountType: accountTypeFrom(map.account_type ?? extra?.account_type),
  };
}
