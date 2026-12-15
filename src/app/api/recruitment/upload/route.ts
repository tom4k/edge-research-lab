import { NextResponse } from 'next/server';
import { handleUpload, HandleUploadBody } from '@vercel/blob/client';
import { DOCUMENT_FIELDS, contentTypesFor } from '@/lib/recruitment';
import { getIntake, getPrivateBlobToken, isUploadId, uploadPathFor } from '@/lib/recruitmentServer';

export const dynamic = 'force-dynamic';

/** Issues a short-lived token that lets the browser upload one document to the private store. */
export async function POST(request: Request) {
  const token = getPrivateBlobToken();
  if (!token || (await getIntake()).state !== 'open') {
    return NextResponse.json({ error: 'Applications are not being accepted.' }, { status: 403 });
  }

  try {
    const body = (await request.json()) as HandleUploadBody;
    const result = await handleUpload({
      body,
      request,
      token,
      onBeforeGenerateToken: async (pathname) => {
        const [, uploadId, key] = pathname.split('/');
        const field = DOCUMENT_FIELDS.find((f) => f.key === key);
        if (!field || !isUploadId(uploadId) || pathname !== uploadPathFor(uploadId, field)) {
          throw new Error('Unexpected upload path');
        }
        return {
          allowedContentTypes: contentTypesFor(field),
          maximumSizeInBytes: field.maxMb * 1024 * 1024,
          validUntil: Date.now() + 10 * 60 * 1000,
          addRandomSuffix: true
        };
      }
    });
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: 'This document cannot be uploaded.' }, { status: 400 });
  }
}
