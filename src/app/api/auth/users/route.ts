import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { MIN_PASSWORD_LENGTH, hashPassword } from '@/lib/auth';
import { NEW_PROFILE, toRole } from '@/lib/roles';
import { prisma } from '@/lib/prisma';
import { sendWelcomeEmail } from '@/lib/welcomeEmail';
import { requireAdmin } from '@/lib/requireAdmin';

export const dynamic = 'force-dynamic';

// Password hashes are never selected, so they cannot reach the browser.
const publicFields = {
  id: true,
  username: true,
  name: true,
  email: true,
  role: true,
  personId: true,
  canCreateProfile: true,
  createdAt: true
} as const;

const passwordTooShort = () =>
  NextResponse.json(
    { error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters` },
    { status: 400 }
  );

function failure(error: unknown, message: string) {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      if (String(error.meta?.target).includes('person_id')) {
        return NextResponse.json({ error: 'That People profile already has a login' }, { status: 409 });
      }
      return NextResponse.json({ error: 'That username is already taken' }, { status: 409 });
    }
    if (error.code === 'P2003') {
      return NextResponse.json({ error: 'That People profile no longer exists' }, { status: 400 });
    }
    if (error.code === 'P2025') {
      return NextResponse.json({ error: 'Account not found' }, { status: 404 });
    }
  }
  console.error(message, error);
  return NextResponse.json({ error: message }, { status: 500 });
}

const isKnownRole = (role: unknown) => role === 'superadmin' || role === 'admin' || role === 'member';

const profileRequired = () =>
  NextResponse.json({ error: 'Choose the People profile this Lab Member may edit' }, { status: 400 });

const profileFields = (role: unknown, personId: string) =>
  role === 'member' && personId !== NEW_PROFILE
    ? { personId, canCreateProfile: false }
    : { personId: null, canCreateProfile: role === 'member' };

async function isLastSuperAdmin(id: string): Promise<boolean> {
  const others = await prisma.adminUser.count({ where: { role: 'superadmin', id: { not: id } } });
  return others === 0;
}

export async function GET(request: Request) {
  const { response } = await requireAdmin(request, 'superadmin');
  if (response) return response;

  try {
    const users = await prisma.adminUser.findMany({
      select: publicFields,
      orderBy: { createdAt: 'asc' }
    });
    return NextResponse.json({ success: true, users });
  } catch (error) {
    return failure(error, 'Failed to load users');
  }
}

export async function POST(request: Request) {
  const { response } = await requireAdmin(request, 'superadmin');
  if (response) return response;

  try {
    const { username, name, email, role, password, personId } = await request.json();

    if (!username || !password || !name || !email) {
      return NextResponse.json(
        { error: 'Username, name, email and password are required' },
        { status: 400 }
      );
    }
    if (String(password).length < MIN_PASSWORD_LENGTH) return passwordTooShort();
    if (!isKnownRole(role)) return NextResponse.json({ error: 'Choose a role' }, { status: 400 });
    if (role === 'member' && (!personId || typeof personId !== 'string')) return profileRequired();

    const { passwordHash, ...user } = await prisma.adminUser.create({
      data: {
        username: String(username).trim().toLowerCase(),
        name: String(name).trim(),
        email: String(email).trim(),
        role: toRole(role),
        ...profileFields(role, personId),
        passwordHash: await hashPassword(String(password))
      },
      select: { ...publicFields, passwordHash: true }
    });

    const welcomeEmailSent = user.role === 'member' ? await sendWelcomeEmail({ ...user, passwordHash }) : undefined;
    return NextResponse.json({ success: true, user, welcomeEmailSent });
  } catch (error) {
    return failure(error, 'Failed to create user');
  }
}

export async function PUT(request: Request) {
  const { response } = await requireAdmin(request, 'superadmin');
  if (response) return response;

  try {
    const { id, name, email, role, password, personId } = await request.json();

    if (!id || typeof id !== 'string') {
      return NextResponse.json({ error: 'User ID required' }, { status: 400 });
    }
    if (password && String(password).length < MIN_PASSWORD_LENGTH) return passwordTooShort();
    if (role && !isKnownRole(role)) return NextResponse.json({ error: 'Choose a role' }, { status: 400 });
    if (role === 'member' && (!personId || typeof personId !== 'string')) return profileRequired();
    if (role && role !== 'superadmin' && (await isLastSuperAdmin(id))) {
      return NextResponse.json({ error: 'Cannot demote the only Super Admin account' }, { status: 400 });
    }

    // The member may have created their profile while this form was open. Then the link stays.
    const keepsProfile =
      role === 'member' &&
      personId === NEW_PROFILE &&
      !!(await prisma.adminUser.findUnique({ where: { id } }))?.personId;

    const user = await prisma.adminUser.update({
      where: { id },
      data: {
        ...(name ? { name: String(name).trim() } : {}),
        ...(email ? { email: String(email).trim() } : {}),
        ...(role ? { role: toRole(role), ...(keepsProfile ? {} : profileFields(role, personId)) } : {}),
        ...(password ? { passwordHash: await hashPassword(String(password)) } : {})
      },
      select: publicFields
    });

    return NextResponse.json({ success: true, user });
  } catch (error) {
    return failure(error, 'Failed to update user');
  }
}

export async function DELETE(request: Request) {
  const { user: currentUser, response } = await requireAdmin(request, 'superadmin');
  if (response) return response;

  try {
    const { id } = await request.json();

    if (!id || typeof id !== 'string') {
      return NextResponse.json({ error: 'User ID required' }, { status: 400 });
    }
    // Super admins can never remove themselves, so one always remains.
    if (id === currentUser.id) {
      return NextResponse.json({ error: 'Cannot remove your own account' }, { status: 400 });
    }

    await prisma.adminUser.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return failure(error, 'Failed to remove user');
  }
}
