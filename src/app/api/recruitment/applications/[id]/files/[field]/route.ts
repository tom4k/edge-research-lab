import { NextResponse } from 'next/server';
import { get } from '@vercel/blob';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/requireAdmin';
import { StoredFile, getPrivateStoreId } from '@/lib/recruitmentServer';

export const dynamic = 'force-dynamic';

const EXTENSIONS: Record<string, string> = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png' };

/** Admins only: streams one document from the private store. Its storage address is never exposed. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string; field: string }> }) {
  const { response: denied } = await requireAdmin(request);
  if (denied) return denied;

  const { id, field } = await params;
  const storeId = getPrivateStoreId();
  if (!storeId) return NextResponse.json({ error: 'Document storage is not configured' }, { status: 503 });

  try {
    const application = await prisma.jobApplication.findUnique({ where: { id }, select: { files: true } });
    const files = (application?.files ?? {}) as unknown as Record<string, StoredFile>;
    const file = Object.hasOwn(files, field) ? files[field] : null;
    const blob = file && (await get(file.pathname, { access: 'private', storeId }));
    if (!file || !blob?.stream) return NextResponse.json({ error: 'Document not found' }, { status: 404 });

    return new Response(blob.stream, {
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
