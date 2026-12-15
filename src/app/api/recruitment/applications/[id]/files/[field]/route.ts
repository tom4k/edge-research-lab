import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/requireAdmin';
import { StoredFile } from '@/lib/recruitmentServer';
import { isStorageReady, privateFileResponse } from '@/lib/storage';

export const dynamic = 'force-dynamic';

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
    const response = file && (await privateFileResponse(file, `${id}-${field}`));
    return response || NextResponse.json({ error: 'Document not found' }, { status: 404 });
  } catch (error) {
    console.error('Document could not be read:', error);
    return NextResponse.json({ error: 'Document could not be read' }, { status: 500 });
  }
}
