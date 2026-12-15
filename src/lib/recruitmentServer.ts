import { prisma } from './prisma';
import { isMailConfigured } from './mailer';
import { inspectPrivateFile, isStorageReady } from './storage';
import {
  DEFAULT_CLOSES_ON,
  DocumentField,
  RecruitmentSettings,
  contentTypesFor,
  isPastClosingDate
} from './recruitment';

// Server-only: never import this file from a client component.

export interface StoredFile {
  pathname: string;
  contentType: string;
  size: number;
  name?: string; // the applicant's own file name
}

export async function getRecruitmentSettings(): Promise<RecruitmentSettings> {
  const row = await prisma.recruitmentSetting.findUnique({ where: { id: 1 } });
  return {
    acceptingApplications: row?.acceptingApplications ?? true,
    closesOn: row?.closesOn ?? DEFAULT_CLOSES_ON,
    notice: row?.notice ?? ''
  };
}

export type IntakeState = 'open' | 'closed' | 'unavailable';

/** Whether an application can be submitted now. Any doubt counts as unavailable. */
export async function getIntake(): Promise<{ state: IntakeState; settings: RecruitmentSettings }> {
  try {
    const [settings, site] = await Promise.all([
      getRecruitmentSettings(),
      prisma.labSetting.findUnique({ where: { id: 1 }, select: { activePages: true } })
    ]);
    const pages = (site?.activePages ?? {}) as Record<string, boolean>;
    if (!settings.acceptingApplications || isPastClosingDate(settings.closesOn)) {
      return { state: 'closed', settings };
    }
    return { state: pages.recruitment && isStorageReady() && isMailConfigured() ? 'open' : 'unavailable', settings };
  } catch (error) {
    console.error('Recruitment settings could not be read:', error);
    return {
      state: 'unavailable',
      settings: { acceptingApplications: false, closesOn: DEFAULT_CLOSES_ON, notice: '' }
    };
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const isUploadId = (value: unknown): value is string => typeof value === 'string' && UUID.test(value);

export const uploadPathFor = (uploadId: string, field: DocumentField) => `recruitment/${uploadId}/${field.key}`;

/** The file type, judged by the first bytes and not by what the browser claimed. */
function detectContentType(bytes: Uint8Array): string | null {
  const startsWith = (...signature: number[]) => signature.every((byte, i) => bytes[i] === byte);
  if (startsWith(0x25, 0x50, 0x44, 0x46)) return 'application/pdf'; // %PDF
  if (startsWith(0x89, 0x50, 0x4e, 0x47)) return 'image/png';
  if (startsWith(0xff, 0xd8, 0xff)) return 'image/jpeg';
  return null;
}

/** Confirms that an uploaded document belongs to this submission and is what the form asked for. */
export async function verifyUpload(
  uploadId: string,
  field: DocumentField,
  pathname: unknown
): Promise<StoredFile | null> {
  const prefix = `${uploadPathFor(uploadId, field)}-`;
  if (typeof pathname !== 'string' || !pathname.startsWith(prefix)) return null;
  if (!/^[A-Za-z0-9]+$/.test(pathname.slice(prefix.length))) return null;

  const file = await inspectPrivateFile(pathname);
  if (!file || file.size === 0 || file.size > field.maxMb * 1024 * 1024) return null;
  const contentType = detectContentType(file.start);
  if (!contentType || !contentTypesFor(field).includes(contentType)) return null;

  return { pathname, contentType, size: file.size };
}

/** Emails the lab that an application arrived. Carries no applicant details. Off until configured. */
export async function notifyLab(id: string, post: string, adminUrl: string) {
  const { RESEND_API_KEY, RECRUITMENT_NOTIFY_FROM, RECRUITMENT_NOTIFY_TO } = process.env;
  if (!RESEND_API_KEY || !RECRUITMENT_NOTIFY_FROM || !RECRUITMENT_NOTIFY_TO) return;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: RECRUITMENT_NOTIFY_FROM,
        to: RECRUITMENT_NOTIFY_TO,
        subject: `New ${post} application: ${id}`,
        text: `A new ${post} application (${id}) has been submitted.\n\nSign in to review it: ${adminUrl}`
      })
    });
    if (!res.ok) console.error('Application notification was not sent:', res.status);
  } catch (error) {
    console.error('Application notification was not sent:', error);
  }
}
