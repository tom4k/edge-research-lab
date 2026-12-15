import { createHmac } from 'node:crypto';
import { SignJWT, decodeJwt, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import { prisma } from './prisma';
import { toRole } from './roles';
import { UserRole } from './types';

// Server-only: never import this file from a client component.

export const SESSION_COOKIE = 'edgesys_token';
export const MIN_PASSWORD_LENGTH = 10;
export const RESET_LINK_MINUTES = 30;
export const WELCOME_LINK_DAYS = 7;

// This value was published in the repository, so it must never sign production sessions.
const PUBLISHED_DEFAULT_SECRET = 'edgesys-lab-super-secret-jwt-key-2026-vercel-ready';

export class AuthConfigError extends Error {}

export function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new AuthConfigError('JWT_SECRET is missing or shorter than 32 characters.');
  }
  if (secret === PUBLISHED_DEFAULT_SECRET && process.env.NODE_ENV === 'production') {
    throw new AuthConfigError('JWT_SECRET is still the published default. Set a private value.');
  }
  return new TextEncoder().encode(secret);
}

export interface SessionUser {
  id: string;
  username: string;
  name: string;
  email: string;
  role: UserRole;
  /** The People entry a Lab Member may edit. Always empty for admins. */
  personId: string | null;
  /** A Lab Member who still has to create their People entry. */
  canCreateProfile: boolean;
}

type Account = Omit<SessionUser, 'role'> & { role: string };

/** What the browser may know about an account. */
export function toSessionUser(account: Account): SessionUser {
  const role = toRole(account.role);
  return {
    id: account.id,
    username: account.username,
    name: account.name,
    email: account.email,
    role,
    personId: role === 'member' ? account.personId : null,
    canCreateProfile: role === 'member' && !account.personId && account.canCreateProfile
  };
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export function isBcryptHash(hash: string): boolean {
  return /^\$2[aby]\$/.test(hash);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  if (typeof password !== 'string' || typeof hash !== 'string' || !password || !hash) {
    return false;
  }
  // Rows created before the bcrypt migration may hold plain text; login re-hashes them.
  if (!isBcryptHash(hash)) {
    return password === hash;
  }
  return bcrypt.compare(password, hash);
}

/** Finds accounts by username or email, ignoring case. Several accounts may share an email. */
export async function findAccounts(identifier: string) {
  const wanted = identifier.trim().toLowerCase();
  const accounts = await prisma.adminUser.findMany({
    where: { OR: [{ username: wanted }, { email: { equals: wanted, mode: 'insensitive' } }] }
  });
  // The database treats % and _ as wildcards in a case-insensitive match, so compare again here.
  return accounts
    .filter((a) => a.username === wanted || a.email.toLowerCase() === wanted)
    .sort((a, b) => Number(b.username === wanted) - Number(a.username === wanted));
}

export async function signToken(userId: string): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime('24h')
    .sign(getJwtSecret());
}

/**
 * Resolves the signed-in user from the session cookie. The account is read from the
 * database every time, so removing or demoting someone takes effect immediately.
 */
export async function getSessionUser(request: Request): Promise<SessionUser | null> {
  const cookieHeader = request.headers.get('cookie') || '';
  const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([^;]+)`));
  if (!match) return null;

  const secret = getJwtSecret();
  let userId: string | undefined;
  try {
    const { payload } = await jwtVerify(match[1], secret, { algorithms: ['HS256'] });
    userId = payload.sub;
  } catch {
    return null;
  }
  if (!userId) return null;

  const account = await prisma.adminUser.findUnique({ where: { id: userId } });
  return account ? toSessionUser(account) : null;
}

interface ResetAccount {
  id: string;
  email: string;
  passwordHash: string;
}

// The key depends on the current password, so a reset link stops working once the password
// changes. That makes it single-use without storing tokens. It is also never a valid session.
function getResetKey(account: ResetAccount): Uint8Array {
  return createHmac('sha256', getJwtSecret())
    .update(JSON.stringify(['password-reset', account.id, account.email, account.passwordHash]))
    .digest();
}

export async function signResetToken(account: ResetAccount, lifetime = `${RESET_LINK_MINUTES}m`): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(account.id)
    .setIssuedAt()
    .setExpirationTime(lifetime)
    .sign(getResetKey(account));
}

/** Sets the new password if the link is still valid. Returns false if it is expired, used or forged. */
export async function resetPassword(token: string, password: string): Promise<boolean> {
  let userId: string | undefined;
  try {
    userId = decodeJwt(token).sub;
  } catch {
    return false;
  }
  if (typeof userId !== 'string' || !userId) return false;

  const account = await prisma.adminUser.findUnique({ where: { id: userId } });
  if (!account) return false;

  const key = getResetKey(account);
  try {
    await jwtVerify(token, key, { algorithms: ['HS256'] });
  } catch {
    return false;
  }

  // Matching the old hash lets only one of two simultaneous requests succeed.
  const { count } = await prisma.adminUser.updateMany({
    where: { id: account.id, passwordHash: account.passwordHash },
    data: { passwordHash: await hashPassword(password) }
  });
  return count === 1;
}
