import { NextResponse, after } from 'next/server';
import { randomInt } from 'crypto';
import { Prisma } from '@prisma/client';
import { findSubmitted, getApplicantEmail, getFiles, loadApplicantView, sendReceipt } from '@/lib/applicant';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/requireAdmin';
import { documentsFor, readDetails, validateDetails } from '@/lib/recruitment';
import { getIntake, getRecruitmentSettings, notifyLab } from '@/lib/recruitmentServer';
import { deletePrivateFile, isStorageReady } from '@/lib/storage';

export const dynamic = 'force-dynamic';

// Leaves out letters and digits that are easily confused when read aloud or copied by hand.
const ID_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const createReference = (post: string) =>
  `PULSE-${post}-${Array.from({ length: 8 }, () => ID_ALPHABET[randomInt(ID_ALPHABET.length)]).join('')}`;

const reject = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Submits the signed-in applicant's saved application. From then on it cannot be changed. */
export async function POST(request: Request) {
  try {
    const email = await getApplicantEmail(request);
    if (!email) return reject('Please verify your email address again.', 401);

    // A retry after a lost response returns the first receipt instead of a second application.
    if (await findSubmitted(email)) return NextResponse.json(await loadApplicantView(email));

    const { state } = await getIntake();
    if (state === 'closed') return reject('Applications are closed.', 403);
    if (state !== 'open') return reject('Online applications are not available right now.', 503);

    const body = await request.json().catch(() => null);
    if (body?.declaration !== true) return reject('Please accept the declaration.');

    const draft = await prisma.applicationDraft.findUnique({ where: { email } });
    if (!draft || draft.version !== body.version) {
      return reject('This application was changed in another window. Reload the page to see the latest version.', 409);
    }
    const details = readDetails({ ...(draft.details as Record<string, unknown>), email });
    const problem = Object.values(validateDetails(details))[0];
    if (problem) return reject(problem);
    const saved = getFiles(draft);
    const fields = documentsFor(details.post);
    const missing = fields.find((field) => field.required && !saved[field.key]);
    if (missing) return reject(`Please upload this document: ${missing.label}.`);

    // A document saved before the applicant changed the post is no longer shown to them, so it is not submitted.
    const asked = new Set(fields.map((field) => field.key));
    const files = Object.fromEntries(Object.entries(saved).filter(([key]) => asked.has(key)));
    const unused = Object.entries(saved).filter(([key]) => !asked.has(key)).map(([, file]) => file.pathname);

    const { examOther, exam, ...rest } = details;
    const id = createReference(details.post);
    const submitted = await prisma.$transaction(async (tx) => {
      // Removing this exact version first means a save or second submit at the same moment cannot also succeed.
      const { count } = await tx.applicationDraft.deleteMany({
        where: { email, uploadId: draft.uploadId, version: draft.version }
      });
      if (!count) return null;
      return tx.jobApplication.create({
        data: {
          ...rest,
          id,
          uploadId: draft.uploadId,
          exam: exam === 'Other' ? `Other: ${examOther}` : exam,
          files: files as unknown as Prisma.InputJsonValue
        }
      });
    });
    if (!submitted) return reject('This application is already being submitted. Please reload the page.', 409);

    after(() => sendReceipt(submitted));
    after(() => notifyLab(id, details.post));
    after(async () => {
      for (const pathname of unused) {
        await deletePrivateFile(pathname).catch((error) => console.error('Unused document was not deleted:', error));
      }
    });
    return NextResponse.json(await loadApplicantView(email));
  } catch (error) {
    console.error('Application could not be submitted:', error instanceof Error ? error.name : 'unknown error');
    return reject('Your application could not be submitted. Please try again.', 500);
  }
}

/** Admins only: every submitted application plus the recruitment settings. */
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
        storageReady: isStorageReady(),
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
