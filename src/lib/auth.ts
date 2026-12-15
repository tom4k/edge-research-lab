import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import { prisma } from './prisma';
import { UserRole } from './types';

// Server-only: never import this file from a client component.

export const SESSION_COOKIE = 'edgesys_token';

// This value was published in the repository, so it must never sign production sessions.
const PUBLISHED_DEFAULT_SECRET = 'edgesys-lab-super-secret-jwt-key-2026-vercel-ready';

export class AuthConfigError extends Error {}

function getJwtSecret(): Uint8Array {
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

export async function signToken(userId: string): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime('24h')
    .sign(getJwtSecret());
}

/**
 * Resolves the signed-in admin from the session cookie. The account is read from the
 * database every time, so removing or demoting an admin takes effect immediately.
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
  if (!account) return null;

  return {
    id: account.id,
    username: account.username,
    name: account.name,
    email: account.email,
    role: account.role === 'superadmin' ? 'superadmin' : 'admin'
  };
}
