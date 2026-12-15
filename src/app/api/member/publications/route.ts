import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { writeContent } from '@/lib/contentStore';
import { requireMember } from '@/lib/requireAdmin';

/** Marks one of the signed-in member's own papers as lab relevant or not. Nothing else about a paper can change. */
export async function PUT(request: Request) {
  const { personId, response } = await requireMember(request);
  if (response) return response;

  const { id, isLabRelevant } = (await request.json().catch(() => null)) ?? {};
  if (typeof id !== 'string' || typeof isLabRelevant !== 'boolean') {
    return NextResponse.json({ error: 'Choose a paper' }, { status: 400 });
  }

  try {
    const { result } = await writeContent((tx) =>
      tx.publication.updateMany({ where: { id, personId }, data: { isLabRelevant } })
    );
    if (result.count === 0) return NextResponse.json({ error: 'That is not one of your papers' }, { status: 404 });
    revalidatePath('/', 'layout');
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Could not update a member paper:', error);
    return NextResponse.json({ error: 'Could not save. Please try again.' }, { status: 500 });
  }
}
