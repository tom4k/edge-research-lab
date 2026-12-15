import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { readCollection, writeCollection, writeContent } from '@/lib/contentStore';
import { InvalidInputError, parseGalleryItem, parsePatent, parseProject } from '@/lib/memberContent';
import { requireMember } from '@/lib/requireAdmin';
import { seedData } from '@/lib/seedData';

/** Adds a project, patent or gallery photo in the signed-in member's name. Members cannot change or remove items. */
export async function POST(request: Request) {
  const { personId, response } = await requireMember(request);
  if (response) return response;

  try {
    const body = (await request.json().catch(() => null)) ?? {};
    const input = body.item && typeof body.item === 'object' ? body.item : {};
    const owner = { id: `id-${randomUUID()}`, personId };

    if (body.collection === 'projects') {
      const project = { ...parseProject(input), ...owner };
      await writeContent((tx) => tx.project.create({ data: project }));
    } else if (body.collection === 'patents' || body.collection === 'gallery') {
      const name: 'patents' | 'gallery' = body.collection;
      const item =
        name === 'patents'
          ? { ...parsePatent(input), addedAt: new Date().toISOString().slice(0, 10), ...owner }
          : { ...parseGalleryItem(input), ...owner };
      await writeContent(async (tx) => {
        // Until the list is first saved, the site shows the built-in one.
        const items = (await readCollection<unknown[]>(tx, name)) ?? seedData[name] ?? [];
        await writeCollection(tx, name, [...items, item]);
      });
    } else {
      return NextResponse.json({ error: 'You can add projects, patents and gallery photos' }, { status: 400 });
    }

    revalidatePath('/', 'layout');
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof InvalidInputError) return NextResponse.json({ error: error.message }, { status: 400 });
    console.error('Could not add a member item:', error);
    return NextResponse.json({ error: 'Could not save. Please try again.' }, { status: 500 });
  }
}
