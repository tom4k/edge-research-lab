import { NextResponse } from 'next/server';
import { issueSignedToken } from '@vercel/blob';
import { handleUploadPresigned, HandleUploadPresignedBody } from '@vercel/blob/client';
import { DOCUMENT_FIELDS, contentTypesFor } from '@/lib/recruitment';
import { getIntake, getPrivateStoreId, isUploadId, uploadPathFor } from '@/lib/recruitmentServer';

export const dynamic = 'force-dynamic';

/** Issues a short-lived URL that lets the browser upload one document to the private store. */
export async function POST(request: Request) {
  const storeId = getPrivateStoreId();
  if (!storeId || (await getIntake()).state !== 'open') {
    return NextResponse.json({ error: 'Applications are not being accepted.' }, { status: 403 });
  }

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
    return NextResponse.json({ error: 'This document cannot be uploaded.' }, { status: 400 });
  }
}
