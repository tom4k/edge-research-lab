import { Prisma } from '@prisma/client';
import { prisma } from './prisma';

// Server-only. The CMS saves the whole site content at once, so a page that was opened before someone
// else's change would undo that change. Every write therefore raises a version number, and a save of the
// whole content is refused unless it started from the newest version.

type Tx = Prisma.TransactionClient;

export class ContentConflictError extends Error {}

export async function readCollection<T>(tx: Tx, name: string): Promise<T | null> {
  const rows = await tx.$queryRaw<{ items: T }[]>`SELECT items FROM lab_collections WHERE collection_name = ${name}`;
  return rows[0]?.items ?? null;
}

export async function writeCollection(tx: Tx, name: string, items: unknown) {
  const json = JSON.stringify(items);
  await tx.$executeRaw`
    INSERT INTO lab_collections (collection_name, items, updated_at)
    VALUES (${name}, CAST(${json}::text AS jsonb), NOW())
    ON CONFLICT (collection_name)
    DO UPDATE SET items = EXCLUDED.items, updated_at = NOW()
  `;
}

/**
 * Runs `write` in one transaction, one writer at a time. Pass `basedOn` when the write replaces content
 * that was read earlier: it throws ContentConflictError if the content has changed since that version.
 */
export async function writeContent<T>(
  write: (tx: Tx) => Promise<T>,
  basedOn?: { version: unknown }
): Promise<{ result: T; previousVersion: number; version: number }> {
  return prisma.$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(20261215)`;
      const previousVersion = Number((await readCollection<number>(tx, 'content_version')) ?? 0);
      if (basedOn && basedOn.version !== previousVersion) throw new ContentConflictError();
      const result = await write(tx);
      const version = previousVersion + 1;
      await writeCollection(tx, 'content_version', version);
      return { result, previousVersion, version };
    },
    { maxWait: 20_000, timeout: 60_000 }
  );
}
