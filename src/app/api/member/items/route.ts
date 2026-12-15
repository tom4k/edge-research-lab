import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { readCollection, writeCollection, writeContent } from '@/lib/contentStore';
import { InvalidInputError, parseGalleryItem, parsePatent, parseProject } from '@/lib/memberContent';
import { requireMember } from '@/lib/requireAdmin';
import { seedData } from '@/lib/seedData';

class NotOwnItemError extends Error {}

type Action = 'add' | 'edit' | 'delete';
interface StoredItem {
  id: string;
  personId?: string;
}

/**
 * Adds, edits or deletes a project, patent or gallery photo. Editing and deleting only reach items that
 * the signed-in member added: the owner comes from the login and is compared with the stored item.
 */
async function change(request: Request, action: Action) {
  const { personId, response } = await requireMember(request);
  if (response) return response;

  try {
    const body = (await request.json().catch(() => null)) ?? {};
    const input = body.item && typeof body.item === 'object' ? body.item : {};
    const id = action === 'add' ? `id-${randomUUID()}` : body.id;
    if (typeof id !== 'string' || !id) throw new InvalidInputError('Choose an item');

    if (body.collection === 'projects') {
      const project = action === 'delete' ? null : parseProject(input);
      await writeContent(async (tx) => {
        if (action === 'add') return tx.project.create({ data: { ...project!, id, personId } });
        const where = { id, personId };
        const { count } = project
          ? await tx.project.updateMany({ where, data: project })
          : await tx.project.deleteMany({ where });
        if (count === 0) throw new NotOwnItemError();
      });
    } else if (body.collection === 'patents' || body.collection === 'gallery') {
      const name: 'patents' | 'gallery' = body.collection;
      const fields = action === 'delete' ? null : name === 'patents' ? parsePatent(input) : parseGalleryItem(input);
      await writeContent(async (tx) => {
        // Until the list is first saved, the site shows the built-in one.
        const items = (await readCollection<StoredItem[]>(tx, name)) ?? seedData[name] ?? [];
        if (action === 'add') {
          const added = name === 'patents' ? { addedAt: new Date().toISOString().slice(0, 10) } : {};
          return writeCollection(tx, name, [...items, { ...fields, ...added, id, personId }]);
        }
        const isTarget = (item: StoredItem) => item.id === id && item.personId === personId;
        if (!items.some(isTarget)) throw new NotOwnItemError();
        await writeCollection(
          tx,
          name,
          fields ? items.map((item) => (isTarget(item) ? { ...item, ...fields } : item)) : items.filter((item) => !isTarget(item))
        );
      });
    } else {
      throw new InvalidInputError('You can change projects, patents and gallery photos');
    }

    revalidatePath('/', 'layout');
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof InvalidInputError) return NextResponse.json({ error: error.message }, { status: 400 });
    if (error instanceof NotOwnItemError) {
      return NextResponse.json({ error: 'You can only change what you added yourself' }, { status: 404 });
    }
    console.error('Could not change a member item:', error);
    return NextResponse.json({ error: 'Could not save. Please try again.' }, { status: 500 });
  }
}

export const POST = (request: Request) => change(request, 'add');
export const PUT = (request: Request) => change(request, 'edit');
export const DELETE = (request: Request) => change(request, 'delete');
