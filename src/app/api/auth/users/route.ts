import { randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { Prisma } from '@prisma/client';
import { MIN_PASSWORD_LENGTH, findAccounts, hashPassword } from '@/lib/auth';
import { NEW_PROFILE, toRole } from '@/lib/roles';
import { writeContent } from '@/lib/contentStore';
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

/** Shows a person again when a login is newly linked to them. */
async function showPerson(id: string) {
  const person = await prisma.person.findUnique({ where: { id }, select: { hidden: true } });
  if (!person?.hidden) return;
  await writeContent((tx) => tx.person.update({ where: { id }, data: { hidden: false } }));
  revalidatePath('/', 'layout');
}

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

/**
 * A Lab Member is added with a name and an email only. They choose their password through the welcome
 * email, so the one stored here is random and nobody knows it.
 */
async function createMember(name: string, email: string) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Enter a valid email address' }, { status: 400 });
  }
  if ((await findAccounts(email)).length > 0) {
    return NextResponse.json({ error: 'That email address already has a login' }, { status: 409 });
  }

  // Someone already on the People page gets their own entry. Anyone else creates one at first sign-in.
  const people = await prisma.person.findMany({ where: { account: null }, select: { id: true, email: true } });
  // This includes people who were hidden when an earlier login was removed. They are shown again.
  const matches = people.filter((p) => p.email.trim().toLowerCase() === email.toLowerCase());

  const base = email.split('@')[0].toLowerCase().replace(/[^a-z0-9._-]/g, '') || 'member';
  const similar = await prisma.adminUser.findMany({ where: { username: { startsWith: base } }, select: { username: true } });
  const taken = new Set(similar.map((u) => u.username));
  let username = base;
  for (let n = 2; taken.has(username); n++) username = `${base}${n}`;

  const { passwordHash, ...user } = await prisma.adminUser.create({
    data: {
      username,
      name,
      email,
      role: 'member',
      ...profileFields('member', matches.length === 1 ? matches[0].id : NEW_PROFILE),
      passwordHash: await hashPassword(randomBytes(32).toString('base64url'))
    },
    select: { ...publicFields, passwordHash: true }
  });
  if (user.personId) await showPerson(user.personId);
  const welcomeEmailSent = await sendWelcomeEmail({ ...user, passwordHash });
  return NextResponse.json({ success: true, user, welcomeEmailSent });
}

export async function POST(request: Request) {
  const { response } = await requireAdmin(request, 'superadmin');
  if (response) return response;

  try {
    const { username, name, email, role, password } = await request.json();

    if (role === 'member') {
      if (!name || !email) return NextResponse.json({ error: 'Name and email are required' }, { status: 400 });
      return await createMember(String(name).trim(), String(email).trim());
    }

    if (!username || !password || !name || !email) {
      return NextResponse.json(
        { error: 'Username, name, email and password are required' },
        { status: 400 }
      );
    }
    if (String(password).length < MIN_PASSWORD_LENGTH) return passwordTooShort();
    if (!isKnownRole(role)) return NextResponse.json({ error: 'Choose a role' }, { status: 400 });

    const user = await prisma.adminUser.create({
      data: {
        username: String(username).trim().toLowerCase(),
        name: String(name).trim(),
        email: String(email).trim(),
        role: toRole(role),
        passwordHash: await hashPassword(String(password))
      },
      select: publicFields
    });

    return NextResponse.json({ success: true, user });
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
    const linkedBefore = (await prisma.adminUser.findUnique({ where: { id }, select: { personId: true } }))?.personId;
    const keepsProfile = role === 'member' && personId === NEW_PROFILE && !!linkedBefore;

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

    // Only a new link shows the person. Other edits leave someone hidden by hand as they are.
    if (user.personId && user.personId !== linkedBefore) await showPerson(user.personId);
    return NextResponse.json({ success: true, user });
  } catch (error) {
    return failure(error, 'Failed to update user');
  }
}

/** Removes a login. A Lab Member's profile stays in the CMS, but is hidden from the website. */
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

    await writeContent(async (tx) => {
      const { personId } = await tx.adminUser.delete({ where: { id } });
      if (personId) await tx.person.update({ where: { id: personId }, data: { hidden: true } });
    });
    revalidatePath('/', 'layout');
    return NextResponse.json({ success: true });
  } catch (error) {
    return failure(error, 'Failed to remove user');
  }
}
