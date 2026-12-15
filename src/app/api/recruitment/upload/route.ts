import { NextResponse } from 'next/server';
import { DOCUMENT_FIELDS, contentTypesFor } from '@/lib/recruitment';
import { getIntake, isUploadId, uploadPathFor } from '@/lib/recruitmentServer';
import { FileTooLargeError, savePrivateFile } from '@/lib/storage';

export const dynamic = 'force-dynamic';

const reject = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Public: stores one document, sent as the request body, in the private folder. */
export async function PUT(request: Request) {
  if ((await getIntake()).state !== 'open') return reject('Applications are not being accepted.', 403);

  const query = new URL(request.url).searchParams;
  const uploadId = query.get('uploadId');
  const field = DOCUMENT_FIELDS.find((f) => f.key === query.get('field'));
  if (!field || !isUploadId(uploadId) || !request.body) return reject('This document cannot be uploaded.');
  if (!contentTypesFor(field).includes(request.headers.get('content-type') ?? '')) {
    return reject('This document has the wrong file type.');
  }

  try {
    const pathname = await savePrivateFile(uploadPathFor(uploadId, field), request.body, field.maxMb * 1024 * 1024);
    return NextResponse.json({ pathname });
  } catch (error) {
    if (error instanceof FileTooLargeError) return reject(`This file is larger than ${field.maxMb} MB.`, 413);
    console.error('Upload failed:', error instanceof Error ? error.message : 'unknown error');
    return reject('This document could not be stored.', 500);
  }
}
