import { NextResponse, after } from 'next/server';
import { Prisma } from '@prisma/client';
import { getApplicantEmail, getFiles, loadApplicantView, toSavedFiles } from '@/lib/applicant';
import { prisma } from '@/lib/prisma';
import { DOCUMENT_FIELDS, findTooLong, readDetails } from '@/lib/recruitment';
import { StoredFile, getIntake, verifyUpload } from '@/lib/recruitmentServer';
import { deletePrivateFile } from '@/lib/storage';

export const dynamic = 'force-dynamic';

const reject = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** The signed-in applicant's own application: what they saved, or the receipt once it is submitted. */
export async function GET(request: Request) {
  try {
    const email = await getApplicantEmail(request);
    if (!email) return reject('Please verify your email address.', 401);
    return NextResponse.json(await loadApplicantView(email), { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('Saved application could not be loaded:', error);
    return reject('Your application could not be loaded. Please try again.', 500);
  }
}

/** Saves an unfinished application. Nothing is mandatory yet, but documents are checked as they arrive. */
export async function PUT(request: Request) {
  try {
    const email = await getApplicantEmail(request);
    if (!email) return reject('Please verify your email address again.', 401);
    if ((await getIntake()).state !== 'open') return reject('Applications are not being accepted.', 403);

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') return reject('Invalid application.');
    const details = readDetails({ ...body.details, email });
    const problem = Object.values(findTooLong(details))[0];
    if (problem) return reject(problem);

    const draft = await prisma.applicationDraft.findUnique({ where: { email } });
    // Submitting removes the draft, so a submitted application can never be changed from here.
    if (!draft) return reject('This application has already been submitted and can no longer be changed.', 409);
    const changedElsewhere = () =>
      reject('This application was changed in another window. Reload the page to see the latest version.', 409);
    if (body.version !== draft.version) return changedElsewhere();

    const current = getFiles(draft);
    const wanted = (body.files && typeof body.files === 'object' ? body.files : {}) as Record<string, { pathname?: unknown; name?: unknown }>;
    const chosen = DOCUMENT_FIELDS.filter((field) => wanted[field.key]);
    const checked = await Promise.all(
      chosen.map(async ({ key }, i): Promise<StoredFile | null> => {
        const { pathname, name } = wanted[key];
        if (current[key] && current[key].pathname === pathname) return current[key];
        const file = await verifyUpload(draft.uploadId, chosen[i], pathname);
        return file && { ...file, name: typeof name === 'string' ? name.slice(0, 200) : '' };
      })
    );
    const files: Record<string, StoredFile> = {};
    for (const [i, field] of chosen.entries()) {
      const file = checked[i];
      if (!file) return reject(`This document could not be read. Please choose it again: ${field.label}.`);
      files[field.key] = file;
    }

    const { count } = await prisma.applicationDraft.updateMany({
      where: { email, uploadId: draft.uploadId, version: draft.version },
      data: {
        details: details as unknown as Prisma.InputJsonValue,
        files: files as unknown as Prisma.InputJsonValue,
        version: { increment: 1 }
      }
    });
    if (!count) return changedElsewhere();

    const kept = new Set(Object.values(files).map((file) => file.pathname));
    const replaced = Object.values(current).filter((file) => !kept.has(file.pathname));
    after(async () => {
      for (const { pathname } of replaced) {
        await deletePrivateFile(pathname).catch((error) => console.error('Replaced document was not deleted:', error));
      }
    });
    return NextResponse.json({ version: draft.version + 1, files: toSavedFiles(files) });
  } catch (error) {
    console.error('Application could not be saved:', error instanceof Error ? error.name : 'unknown error');
    return reject('Your application could not be saved. Please try again.', 500);
  }
}
