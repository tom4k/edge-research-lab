import { UserRole } from './types';

export const ROLE_LABELS: Record<UserRole, string> = {
  superadmin: 'Super Admin',
  admin: 'Admin',
  member: 'Lab Member'
};

/** Sent instead of a People ID when a Lab Member is to create their own entry. */
export const NEW_PROFILE = 'new';

/** Anything unknown becomes the role that can do the least. */
export const toRole = (value: unknown): UserRole =>
  value === 'superadmin' || value === 'admin' ? value : 'member';
