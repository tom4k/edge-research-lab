import { NextResponse, after } from 'next/server';
import { randomInt } from 'crypto';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/requireAdmin';
import { DOCUMENT_FIELDS, readDetails, validateDetails } from '@/lib/recruitment';
import {
  StoredFile,
  getIntake,
  getPrivateBlobToken,
  getRecruitmentSettings,
  isUploadId,
  notifyLab,
  verifyUpload
} from '@/lib/recruitmentServer';

export const dynamic = 'force-dynamic';

// Leaves out letters and digits that are easily confused when read aloud or copied by hand.
const ID_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const createReference = (post: string) =>
  `PULSE-${post}-${Array.from({ length: 8 }, () => ID_ALPHABET[randomInt(ID_ALPHABET.length)]).join('')}`;

const reject = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Public: submits an application whose documents are already in the private store. */
export async function POST(request: Request) {
  const token = getPrivateBlobToken();
  const { state } = await getIntake();
  if (state === 'closed') return reject('Applications are closed.', 403);
  if (state !== 'open' || !token) return reject('Online applications are not available right now.', 503);

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object' || !isUploadId(body.uploadId)) return reject('Invalid application.');
  if (body.declaration !== true) return reject('Please accept the declaration.');

  const details = readDetails(body);
  const problem = Object.values(validateDetails(details))[0];
  if (problem) return reject(problem);

  try {
    // A retry after a lost response returns the first reference instead of a second application.
    const previous = await prisma.jobApplication.findUnique({ where: { uploadId: body.uploadId }, select: { id: true } });
    if (previous) return NextResponse.json({ success: true, id: previous.id });

    const uploads = (body.files && typeof body.files === 'object' ? body.files : {}) as Record<string, unknown>;
    const submitted = DOCUMENT_FIELDS.filter((field) => field.required || uploads[field.key]);
    const verified = await Promise.all(
      submitted.map((field) => verifyUpload(body.uploadId, field, uploads[field.key], token))
    );
    const files: Record<string, StoredFile> = {};
    for (const [i, field] of submitted.entries()) {
      const file = verified[i];
      if (!file) return reject(`Please upload this document again: ${field.label}.`);
      files[field.key] = file;
    }

    const { examOther, exam, ...rest } = details;
    const { id } = await prisma.jobApplication.create({
      data: {
        ...rest,
        id: createReference(details.post),
        uploadId: body.uploadId,
        exam: exam === 'Other' ? `Other: ${examOther}` : exam,
        files: files as unknown as Prisma.InputJsonValue
      },
      select: { id: true }
    });

    after(() => notifyLab(id, details.post, new URL('/admin', request.url).toString()));
    return NextResponse.json({ success: true, id });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return reject('This application is already being submitted. Please try again.', 409);
    }
    console.error('Application could not be saved:', error instanceof Error ? error.name : 'unknown error');
    return reject('Your application could not be saved. Please try again.', 500);
  }
}

/** Admins only: every application plus the recruitment settings. */
export async function GET(request: Request) {
  const { response: denied } = await requireAdmin(request);
  if (denied) return denied;

  try {
    const [applications, settings] = await Promise.all([
      prisma.jobApplication.findMany({ orderBy: { createdAt: 'desc' } }),
      getRecruitmentSettings()
    ]);
    return NextResponse.json(
      {
        settings,
        storageReady: !!getPrivateBlobToken(),
        applications: applications.map(({ files, uploadId, ...application }) => ({
          ...application,
          documents: Object.keys((files ?? {}) as object)
        }))
      },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch (error) {
    console.error('Applications could not be loaded:', error);
    return reject('Applications could not be loaded. Has the database update been applied?', 500);
  }
}
