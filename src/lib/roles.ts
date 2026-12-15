import { UserRole } from './types';

export const ROLE_LABELS: Record<UserRole, string> = {
  superadmin: 'Super Admin',
  admin: 'Admin',
  member: 'Lab Member'
};

/** Anything unknown becomes the role that can do the least. */
export const toRole = (value: unknown): UserRole =>
  value === 'superadmin' || value === 'admin' ? value : 'member';
