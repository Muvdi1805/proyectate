export const ROBLE_BASE_URL = 'https://roble-api.openlab.uninorte.edu.co';
export const ROBLE_CONTRACT_ID = 'movildev_bf7ee89e6e';

/**
 * No avatar: an empty string makes `<Avatar>` show the neutral person icon
 * instead of a stock photo of a real person.
 */
export const DEFAULT_AVATAR = '';

/**
 * Stock photo that registration used to save as every user's `avatar_url`.
 * Many `collaborator` rows still hold it, so it is treated as "no photo".
 */
const LEGACY_DEFAULT_AVATAR_ID = 'photo-1534528741775-53994a69daeb';

/** Returns a usable avatar URL, or '' when there is no real photo. */
export function resolveAvatarUrl(value: unknown): string {
  if (typeof value !== 'string') return '';
  const url = value.trim();
  if (!url || url === 'null' || url === 'undefined') return '';
  if (url.includes(LEGACY_DEFAULT_AVATAR_ID)) return '';
  return url;
}
export const DEFAULT_PROJECT_IMAGE =
  'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=600';
