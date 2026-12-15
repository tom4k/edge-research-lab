import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { writeContent } from '@/lib/contentStore';
import { InvalidInputError, parseProfile } from '@/lib/memberContent';
import { requireMember } from '@/lib/requireAdmin';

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
    if (error instanceof InvalidInputError) return NextResponse.json({ error: error.message }, { status: 400 });
    console.error('Could not save a member profile:', error);
    return NextResponse.json({ error: 'Could not save your profile. Please try again.' }, { status: 500 });
  }
}
