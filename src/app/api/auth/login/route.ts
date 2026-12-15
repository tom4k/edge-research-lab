import { NextResponse } from 'next/server';
import {
  AuthConfigError,
  SESSION_COOKIE,
  findAccounts,
  hashPassword,
  isBcryptHash,
  signToken,
  verifyPassword
} from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  try {
    const { username, password } = await request.json();

    if (typeof username !== 'string' || typeof password !== 'string' || !username || !password) {
      return NextResponse.json({ error: 'Username or email and password required' }, { status: 400 });
    }

    let account;
    for (const candidate of await findAccounts(username)) {
      if (await verifyPassword(password, candidate.passwordHash)) {
        account = candidate;
        break;
      }
    }

    if (!account) {
      return NextResponse.json({ error: 'Invalid username, email or password' }, { status: 401 });
    }

    const token = await signToken(account.id);

    if (!isBcryptHash(account.passwordHash)) {
      await prisma.adminUser.update({
        where: { id: account.id },
        data: { passwordHash: await hashPassword(password) }
      });
    }

    const response = NextResponse.json({
      success: true,
      user: {
        id: account.id,
        username: account.username,
        name: account.name,
        email: account.email,
        role: account.role
      }
    });

    response.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 // 24 hours
    });

    return response;
  } catch (error) {
    console.error('Login API error:', error);
    if (error instanceof AuthConfigError) {
      return NextResponse.json(
        { error: 'Sign-in is disabled until JWT_SECRET is configured on the server.' },
        { status: 503 }
      );
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
