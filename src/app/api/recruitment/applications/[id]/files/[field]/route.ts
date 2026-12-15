import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/requireAdmin';
import { StoredFile } from '@/lib/recruitmentServer';
import { isStorageReady, readPrivateFile } from '@/lib/storage';

export const dynamic = 'force-dynamic';

const EXTENSIONS: Record<string, string> = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png' };

/** Admins only: streams one document from private storage. Its storage address is never exposed. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string; field: string }> }) {
  const { response: denied } = await requireAdmin(request);
  if (denied) return denied;

  const { id, field } = await params;
  if (!isStorageReady()) return NextResponse.json({ error: 'Document storage is not configured' }, { status: 503 });

  try {
    const application = await prisma.jobApplication.findUnique({ where: { id }, select: { files: true } });
    const files = (application?.files ?? {}) as unknown as Record<string, StoredFile>;
    const file = Object.hasOwn(files, field) ? files[field] : null;
    const stored = file && (await readPrivateFile(file.pathname));
    if (!file || !stored) return NextResponse.json({ error: 'Document not found' }, { status: 404 });

    return new Response(stored.stream, {
      headers: {
        'Content-Type': file.contentType,
        'Content-Disposition': `inline; filename="${id}-${field}.${EXTENSIONS[file.contentType] ?? 'bin'}"`,
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff'
      }
    });
  } catch (error) {
    console.error('Document could not be read:', error);
    return NextResponse.json({ error: 'Document could not be read' }, { status: 500 });
  }
}
