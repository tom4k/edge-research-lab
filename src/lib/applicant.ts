import { createHmac, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import { isIPv4 } from 'node:net';
import { SignJWT, jwtVerify } from 'jose';
import { ApplicationDraft, JobApplication } from '@prisma/client';
import { getJwtSecret } from './auth';
import { sendMail } from './mailer';
import { prisma } from './prisma';
import { ApplicantView, SavedFile, readDetails } from './recruitment';
import { StoredFile } from './recruitmentServer';

// Server-only: never import this file from a client component.
// Applicants prove that they own an email address with a code, and have no account or password.

export const APPLICANT_COOKIE = 'pulse_applicant';
const SESSION_HOURS = 12;

const CODE_MINUTES = 10;
const MAX_ATTEMPTS = 5;
const COOLDOWN_MS = 60_000;
const WINDOW_MS = 60 * 60_000;
const MAX_PER_WINDOW = 6;
// Generous, because a whole campus or hostel can share one address.
const MAX_ADDRESSES_PER_IP = 40;

// Separate keys, so an applicant's session can never pass as an admin's.
const deriveKey = (purpose: string) => createHmac('sha256', getJwtSecret()).update(purpose).digest();
const hash = (...parts: string[]) => createHmac('sha256', deriveKey('applicant-code')).update(JSON.stringify(parts)).digest('hex');

/** The caller's public address as seen by the nearest proxy, or '' when it is unknown or internal. */
function getClientIp(request: Request): string {
  const ip = request.headers.get('x-forwarded-for')?.split(',').pop()?.trim().replace(/^::ffff:/, '') ?? '';
  const isInternal = isIPv4(ip) ? /^(10\.|127\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip) : /^(::1$|f[cd])/i.test(ip);
  return isInternal ? '' : ip;
}

/** Emails a new code. Returns a message for the applicant when it was not sent. */
export async function sendCode(email: string, request: Request): Promise<string | null> {
  const now = Date.now();
  const previous = await prisma.applicantCode.findUnique({ where: { email } });
  const wait = previous ? previous.sentAt.getTime() + COOLDOWN_MS - now : 0;
  if (wait > 0) return `Please wait ${Math.ceil(wait / 1000)} seconds before asking for another code.`;

  const inWindow = !!previous && previous.windowStart.getTime() > now - WINDOW_MS;
  if (inWindow && previous.sentInWindow >= MAX_PER_WINDOW) {
    return 'Too many codes were sent to this address. Please try again in an hour.';
  }
  const ip = getClientIp(request);
  const ipHash = ip && hash('ip', ip);
  if (ipHash) {
    const count = await prisma.applicantCode.count({
      where: { ipHash, sentAt: { gt: new Date(now - WINDOW_MS) }, email: { not: email } }
    });
    if (count >= MAX_ADDRESSES_PER_IP) return 'Too many codes were requested. Please try again in an hour.';
  }

  const code = String(randomInt(1_000_000)).padStart(6, '0');
  const data = {
    codeHash: hash('code', email, code),
    expiresAt: new Date(now + CODE_MINUTES * 60_000),
    attempts: 0,
    sentAt: new Date(now),
    windowStart: inWindow ? previous.windowStart : new Date(now),
    sentInWindow: inWindow ? previous.sentInWindow + 1 : 1,
    ipHash
  };
  if (previous) {
    // Matching the old time lets only one of two simultaneous requests send a code.
    const { count } = await prisma.applicantCode.updateMany({ where: { email, sentAt: previous.sentAt }, data });
    if (!count) return 'A code was just sent. Please check your email.';
  } else {
    const { count } = await prisma.applicantCode.createMany({ data: { email, ...data }, skipDuplicates: true });
    if (!count) return 'A code was just sent. Please check your email.';
  }

  try {
    await sendMail(
      email,
      `${code} is your PULSE Lab application code`,
      `Your code for the JRF / SRF application at PULSE Lab, IIIT Kottayam is:\n\n${code}\n\n` +
        `Enter it on the application page within ${CODE_MINUTES} minutes. Never share it with anyone.\n\n` +
        `If you did not ask for this code, you can ignore this email.\n`
    );
    return null;
  } catch (error) {
    console.error('Application code was not sent:', error instanceof Error ? error.message : 'unknown error');
    // The applicant can try again at once, but the attempt still counts towards the hourly limit.
    await prisma.applicantCode.updateMany({ where: { email, codeHash: data.codeHash }, data: { sentAt: new Date(0) } });
    return 'The code could not be sent. Please check the address and try again.';
  }
}

/** Checks a code. Each one works once, and stops working after a few wrong guesses. */
export async function checkCode(email: string, code: string): Promise<boolean> {
  // The attempt is counted before the comparison, so parallel guesses cannot exceed the limit.
  const { count } = await prisma.applicantCode.updateMany({
    where: { email, expiresAt: { gt: new Date() }, attempts: { lt: MAX_ATTEMPTS } },
    data: { attempts: { increment: 1 } }
  });
  if (!count) return false;

  const codeHash = hash('code', email, code);
  const row = await prisma.applicantCode.findUnique({ where: { email } });
  if (!row || row.codeHash.length !== codeHash.length) return false;
  if (!timingSafeEqual(Buffer.from(row.codeHash), Buffer.from(codeHash))) return false;
  const used = await prisma.applicantCode.updateMany({ where: { email, codeHash }, data: { codeHash: '' } });
  return used.count === 1;
}

export async function signApplicantToken(email: string): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(email)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_HOURS}h`)
    .sign(deriveKey('applicant-session'));
}

/** The verified email address of the applicant making this request. */
export async function getApplicantEmail(request: Request): Promise<string | null> {
  const token = (request.headers.get('cookie') ?? '').match(new RegExp(`(?:^|;\\s*)${APPLICANT_COOKIE}=([^;]+)`))?.[1];
  if (!token) return null;
  const key = deriveKey('applicant-session');
  try {
    return (await jwtVerify(token, key, { algorithms: ['HS256'] })).payload.sub ?? null;
  } catch {
    return null;
  }
}

/** The application already submitted from this address, if any. Older rows may hold capital letters. */
export async function findSubmitted(email: string): Promise<JobApplication | null> {
  const rows = await prisma.jobApplication.findMany({
    where: { email: { equals: email, mode: 'insensitive' } },
    orderBy: { createdAt: 'desc' }
  });
  // The database treats "_" as a wildcard in this search, so the address is compared again here.
  return rows.find((row) => row.email.toLowerCase() === email) ?? null;
}

/** Confirms a submission by email. The application is already stored, so a failure here is only logged. */
export async function sendReceipt(application: { id: string; email: string; name: string; post: string; createdAt: Date }) {
  const { id, email, name, post, createdAt } = application;
  const submittedAt = createdAt.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'long', timeStyle: 'short' });
  try {
    await sendMail(
      email,
      `Application received: ${id}`,
      `Dear ${name},\n\n` +
        `We have received your application for the post of ${post} in the ISRO RESPOND funded project at PULSE Lab, IIIT Kottayam.\n\n` +
        `Application ID: ${id}\nSubmitted: ${submittedAt} (Indian time)\n\n` +
        `Please keep this ID for future reference. The application can no longer be changed. ` +
        `Shortlisted candidates will be contacted by email.\n\n` +
        `PULSE Lab, IIIT Kottayam\n`
    );
  } catch (error) {
    console.error(`Receipt for ${id} was not sent:`, error instanceof Error ? error.message : 'unknown error');
  }
}

export const getFiles = (draft: ApplicationDraft) => (draft.files ?? {}) as unknown as Record<string, StoredFile>;

/** Loads what this applicant has saved or submitted, and starts an empty application when there is nothing. */
export async function loadApplicantView(email: string): Promise<ApplicantView> {
  const submitted = await findSubmitted(email);
  if (submitted) {
    const { id, name, post, createdAt } = submitted;
    return { state: 'submitted', email, id, name, post, submittedAt: createdAt.toISOString() };
  }

  await prisma.applicationDraft.createMany({ data: { email, uploadId: randomUUID() }, skipDuplicates: true });
  const draft = await prisma.applicationDraft.findUniqueOrThrow({ where: { email } });
  return {
    state: 'draft',
    email,
    uploadId: draft.uploadId,
    version: draft.version,
    saved: draft.version > 0,
    details: readDetails({ ...(draft.details as Record<string, unknown>), email }),
    files: toSavedFiles(getFiles(draft))
  };
}

export const toSavedFiles = (files: Record<string, StoredFile>): Record<string, SavedFile> =>
  Object.fromEntries(
    Object.entries(files).map(([key, { pathname, name, size }]) => [key, { pathname, name: name || 'Document', size }])
  );
