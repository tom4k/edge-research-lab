import { NextResponse } from 'next/server';
import { issueSignedToken } from '@vercel/blob';
import { handleUploadPresigned, HandleUploadPresignedBody } from '@vercel/blob/client';
import { DOCUMENT_FIELDS, contentTypesFor } from '@/lib/recruitment';
import { getApplicantEmail } from '@/lib/applicant';
import { prisma } from '@/lib/prisma';
import { getIntake, isUploadId, uploadPathFor } from '@/lib/recruitmentServer';
import { FileTooLargeError, getPrivateStoreId, savePrivateFile, usesLocalFiles } from '@/lib/storage';

export const dynamic = 'force-dynamic';

const reject = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Documents can only be added to the signed-in applicant's own unfinished application. */
async function ownsUpload(request: Request, uploadId: string) {
  const email = await getApplicantEmail(request);
  return !!email && !!(await prisma.applicationDraft.findFirst({ where: { email, uploadId }, select: { email: true } }));
}

/** Institute server: stores one document, sent as the request body, in the private folder. */
export async function PUT(request: Request) {
  if (!usesLocalFiles()) return reject('This document cannot be uploaded.', 404);
  if ((await getIntake()).state !== 'open') return reject('Applications are not being accepted.', 403);

  const query = new URL(request.url).searchParams;
  const uploadId = query.get('uploadId');
  const field = DOCUMENT_FIELDS.find((f) => f.key === query.get('field'));
  if (!field || !isUploadId(uploadId) || !request.body) return reject('This document cannot be uploaded.');
  if (!contentTypesFor(field).includes(request.headers.get('content-type') ?? '')) {
    return reject('This document has the wrong file type.');
  }
  if (!(await ownsUpload(request, uploadId))) return reject('Please verify your email address again.', 401);

  try {
    const pathname = await savePrivateFile(uploadPathFor(uploadId, field), request.body, field.maxMb * 1024 * 1024);
    return NextResponse.json({ pathname });
  } catch (error) {
    if (error instanceof FileTooLargeError) return reject(`This file is larger than ${field.maxMb} MB.`, 413);
    console.error('Upload failed:', error instanceof Error ? error.message : 'unknown error');
    return reject('This document could not be stored.', 500);
  }
}

/** Vercel: issues a short-lived URL that lets the browser upload one document to the private store. */
export async function POST(request: Request) {
  const storeId = getPrivateStoreId();
  if (usesLocalFiles() || !storeId) return reject('This document cannot be uploaded.', 404);
  if ((await getIntake()).state !== 'open') return reject('Applications are not being accepted.', 403);

  try {
    const body = (await request.json()) as HandleUploadPresignedBody;
    const result = await handleUploadPresigned({
      body,
      request,
      webhookPublicKey: process.env.RECRUITMENT_BLOB_WEBHOOK_PUBLIC_KEY,
      getSignedToken: async (pathname) => {
        const [, uploadId, key] = pathname.split('/');
        const field = DOCUMENT_FIELDS.find((f) => f.key === key);
        if (!field || !isUploadId(uploadId) || pathname !== uploadPathFor(uploadId, field)) {
          throw new Error('Unexpected upload path');
        }
        if (!(await ownsUpload(request, uploadId))) throw new Error('Not the applicant’s own application');
        const limits = {
          allowedContentTypes: contentTypesFor(field),
          maximumSizeInBytes: field.maxMb * 1024 * 1024,
          validUntil: Date.now() + 10 * 60 * 1000
        };
        const token = await issueSignedToken({ storeId, pathname, operations: ['put'], ...limits });
        return { token, urlOptions: { ...limits, addRandomSuffix: true } };
      }
    });
    return NextResponse.json(result);
  } catch (error) {
    console.error('Upload was refused:', error instanceof Error ? error.message : 'unknown error');
    return reject('This document cannot be uploaded.');
  }
}
