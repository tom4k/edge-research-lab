import { NextResponse } from 'next/server';
import { del, list } from '@vercel/blob';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/requireAdmin';
import { APPLICATION_STATUSES } from '@/lib/recruitment';
import { getPrivateStoreId } from '@/lib/recruitmentServer';

export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ id: string }> };

/** Sets the status, or marks the documents as verified by the signed-in admin. */
export async function PATCH(request: Request, { params }: Context) {
  const { user, response: denied } = await requireAdmin(request);
  if (denied) return denied;

  const { id } = await params;
  const body = await request.json().catch(() => null);
  const data: Prisma.JobApplicationUpdateManyMutationInput = {};
  if (typeof body?.verified === 'boolean') {
    data.verifiedAt = body.verified ? new Date() : null;
    data.verifiedBy = body.verified ? user.name : null;
  } else if (APPLICATION_STATUSES.includes(body?.status)) {
    data.status = body.status;
  } else {
    return NextResponse.json({ error: 'Unknown change' }, { status: 400 });
  }
  try {
    const { count } = await prisma.jobApplication.updateMany({ where: { id }, data });
    if (!count) return NextResponse.json({ error: 'Application not found' }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Application could not be updated:', error);
    return NextResponse.json({ error: 'Application could not be updated' }, { status: 500 });
  }
}

/** Permanently removes the application and its documents. */
export async function DELETE(request: Request, { params }: Context) {
  const { response: denied } = await requireAdmin(request);
  if (denied) return denied;

  const { id } = await params;
  const storeId = getPrivateStoreId();
  if (!storeId) return NextResponse.json({ error: 'Document storage is not configured' }, { status: 503 });

  try {
    const application = await prisma.jobApplication.findUnique({ where: { id } });
    if (!application) return NextResponse.json({ error: 'Application not found' }, { status: 404 });

    // Documents go first: if this fails, the row still points at what is left to delete.
    // The whole folder goes, including copies the applicant replaced before submitting.
    const { blobs } = await list({ prefix: `recruitment/${application.uploadId}/`, storeId });
    if (blobs.length) await del(blobs.map((blob) => blob.pathname), { storeId });
    await prisma.jobApplication.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Application could not be deleted:', error);
    return NextResponse.json({ error: 'Application could not be deleted' }, { status: 500 });
  }
}
