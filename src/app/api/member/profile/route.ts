import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { writeContent } from '@/lib/contentStore';
import { InvalidInputError, parseNewProfile, parseProfile } from '@/lib/memberContent';
import { requireMember, requireUser } from '@/lib/requireAdmin';

class NotAllowedError extends Error {}

function failure(error: unknown) {
  if (error instanceof InvalidInputError) return NextResponse.json({ error: error.message }, { status: 400 });
  if (error instanceof NotAllowedError) {
    return NextResponse.json({ error: 'You cannot create a profile. Please contact the Lab Admin.' }, { status: 403 });
  }
  console.error('Could not save a member profile:', error);
  return NextResponse.json({ error: 'Could not save your profile. Please try again.' }, { status: 500 });
}

/** Adds the signed-in member to People, once, when everything required is filled in. */
export async function POST(request: Request) {
  const { user, response } = await requireUser(request);
  if (response) return response;
  if (user.role !== 'member') return NextResponse.json({ error: 'This is for Lab Members.' }, { status: 403 });

  try {
    const data = parseNewProfile((await request.json().catch(() => null)) ?? {});
    const id = `id-${randomUUID()}`;
    await writeContent(async (tx) => {
      await tx.person.create({ data: { id, bio: '', ...data } });
      // Checked here, inside the transaction, so a second request cannot create a second profile.
      const { count } = await tx.adminUser.updateMany({
        where: { id: user.id, role: 'member', personId: null, canCreateProfile: true },
        data: { personId: id, canCreateProfile: false }
      });
      if (count !== 1) throw new NotAllowedError();
    });
    revalidatePath('/', 'layout');
    return NextResponse.json({ success: true });
  } catch (error) {
    return failure(error);
  }
}

/** Saves the signed-in member's own profile. Whose profile it is comes from the login, never from the request. */
export async function PUT(request: Request) {
  const { personId, response } = await requireMember(request);
  if (response) return response;

  try {
    const data = parseProfile((await request.json().catch(() => null)) ?? {});
    await writeContent((tx) => tx.person.update({ where: { id: personId }, data }));
    revalidatePath('/', 'layout');
    return NextResponse.json({ success: true });
  } catch (error) {
    return failure(error);
  }
}
