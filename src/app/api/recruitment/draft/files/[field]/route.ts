import { NextResponse } from 'next/server';
import { getApplicantEmail, getFiles } from '@/lib/applicant';
import { prisma } from '@/lib/prisma';
import { privateFileResponse } from '@/lib/storage';

export const dynamic = 'force-dynamic';

/** Lets an applicant open a document from their own unfinished application. */
export async function GET(request: Request, { params }: { params: Promise<{ field: string }> }) {
  const { field } = await params;
  try {
    const email = await getApplicantEmail(request);
    if (!email) return NextResponse.json({ error: 'Please verify your email address.' }, { status: 401 });

    const draft = await prisma.applicationDraft.findUnique({ where: { email } });
    const files = draft ? getFiles(draft) : {};
    const response = Object.hasOwn(files, field) && (await privateFileResponse(files[field], field));
    return response || NextResponse.json({ error: 'Document not found' }, { status: 404 });
  } catch (error) {
    console.error('Document could not be read:', error);
    return NextResponse.json({ error: 'Document could not be read' }, { status: 500 });
  }
}
