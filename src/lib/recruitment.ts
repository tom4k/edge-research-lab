// Shared by the public form and the server, so both apply the same rules.

export const ADVERTISEMENT_PDF = '/recruitment/advertisement-srf-jrf-isro-respond.pdf';
export const APPLICATION_FORM_PDF = '/recruitment/application-form-srf-jrf-isro-respond.pdf';
export const EXTENSION_NOTICE_PDF = '/recruitment/notice-last-date-extended.pdf';

// The last date in the advertisement. A later date in the CMS is an extension.
export const DEFAULT_CLOSES_ON = '2026-12-25';

export const POSTS = ['JRF', 'SRF'] as const;
export const QUALIFICATIONS = ['B.E. / B.Tech', 'M.E. / M.Tech', 'MCA', 'M.Sc', 'Other'] as const;
export const EXAMS = ['GATE', 'CSIR-UGC NET', 'Other'] as const;
export const APPLICATION_STATUSES = ['New', 'Under review', 'Shortlisted', 'Not selected'] as const;

export interface RecruitmentSettings {
  acceptingApplications: boolean;
  closesOn: string; // YYYY-MM-DD, inclusive, Indian time
  notice: string;
  notifyEmails: string; // addresses told about each new application, separated by commas
}

export interface DocumentField {
  key: string;
  label: string;
  hint?: string;
  required: boolean;
  maxMb: number;
  kind: 'pdf' | 'photo';
  post?: (typeof POSTS)[number]; // asked only from applicants for this post
}

export const DOCUMENT_FIELDS: DocumentField[] = [
  { key: 'application_form', label: 'Application form (filled and signed)', hint: 'Use the prescribed form', required: true, maxMb: 2, kind: 'pdf' },
  { key: 'scorecard', label: 'GATE / NET certificate', required: true, maxMb: 2, kind: 'pdf', post: 'JRF' },
  { key: 'jrf_experience', label: 'JRF experience certificate', hint: 'Two years as JRF, in one PDF', required: true, maxMb: 2, kind: 'pdf', post: 'SRF' },
  { key: 'photo', label: 'Passport-size photo', hint: 'Recent photo', required: true, maxMb: 1, kind: 'photo' },
  { key: 'cv', label: 'CV', required: true, maxMb: 2, kind: 'pdf' },
  { key: 'dob_proof', label: 'Date of birth proof', required: true, maxMb: 2, kind: 'pdf' },
  { key: 'cert_10', label: 'Class X certificate and marksheet', hint: 'Both in one PDF', required: true, maxMb: 3, kind: 'pdf' },
  { key: 'cert_12', label: 'Class XII certificate and marksheet', hint: 'Both in one PDF', required: true, maxMb: 3, kind: 'pdf' },
  { key: 'cert_ug', label: 'UG certificate and consolidated marksheet', hint: 'Both in one PDF', required: true, maxMb: 3, kind: 'pdf' },
  { key: 'cert_pg', label: 'PG certificate and consolidated marksheet', hint: 'If applicable', required: false, maxMb: 3, kind: 'pdf' },
  { key: 'caste_cert', label: 'Caste certificate', hint: 'If applicable', required: false, maxMb: 2, kind: 'pdf' },
  { key: 'other_docs', label: 'Any other documents', hint: 'Other experience, awards, publications etc. in one PDF', required: false, maxMb: 5, kind: 'pdf' }
];

/** The documents asked for a post. Until SRF is chosen, the JRF documents are shown. */
export const documentsFor = (post: string) =>
  DOCUMENT_FIELDS.filter((field) => !field.post || field.post === (post === 'SRF' ? 'SRF' : 'JRF'));

/** SRF applicants qualify by their JRF experience, so they may leave the exam and score empty. */
export const isExamRequired = (post: string) => post !== 'SRF';

export const contentTypesFor = (field: DocumentField) =>
  field.kind === 'photo' ? ['image/jpeg', 'image/png'] : ['application/pdf'];

export const formatHint = (field: DocumentField) =>
  `${field.hint ? `${field.hint} · ` : ''}${field.kind === 'photo' ? 'JPG or PNG' : 'PDF'}, max ${field.maxMb} MB`;

/** Returns a message when the file cannot be accepted for this field. */
export function checkFile(field: DocumentField, file: { size: number; type: string } | null): string | null {
  if (!file || file.size === 0) return field.required ? 'Please upload this document.' : null;
  if (!contentTypesFor(field).includes(file.type)) {
    return `This file must be a ${field.kind === 'photo' ? 'JPG or PNG image' : 'PDF'}.`;
  }
  if (file.size > field.maxMb * 1024 * 1024) return `This file is larger than ${field.maxMb} MB.`;
  return null;
}

export interface ApplicantDetails {
  post: string;
  name: string;
  email: string;
  phone: string;
  qualification: string;
  branch: string;
  marks: string;
  exam: string;
  examOther: string;
  examDetails: string;
}

export function readDetails(source: Record<string, unknown>): ApplicantDetails {
  const text = (key: string) => (typeof source[key] === 'string' ? (source[key] as string).trim() : '');
  return {
    post: text('post'),
    name: text('name'),
    email: text('email'),
    phone: text('phone'),
    qualification: text('qualification'),
    branch: text('branch'),
    marks: text('marks'),
    exam: text('exam'),
    examOther: text('examOther'),
    examDetails: text('examDetails')
  };
}

const MAX_LENGTH = 200;

/** Fields too long to be stored, even in an unfinished application. */
export function findTooLong(d: ApplicantDetails): Partial<Record<keyof ApplicantDetails, string>> {
  const keys = (Object.keys(d) as (keyof ApplicantDetails)[]).filter((key) => d[key].length > MAX_LENGTH);
  return Object.fromEntries(keys.map((key) => [key, `Please use ${MAX_LENGTH} characters or fewer.`]));
}

/** Returns one message per invalid field, keyed by field name. */
export function validateDetails(d: ApplicantDetails): Partial<Record<keyof ApplicantDetails, string>> {
  const errors: Partial<Record<keyof ApplicantDetails, string>> = {};
  const oneOf = (list: readonly string[], value: string) => list.includes(value);

  if (!oneOf(POSTS, d.post)) errors.post = 'Please select the post.';
  if (!d.name) errors.name = 'Please enter your full name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) errors.email = 'Please enter a valid email address.';
  if (!/^[0-9+\-\s]{10,15}$/.test(d.phone)) errors.phone = 'Please enter a valid phone number.';
  if (!oneOf(QUALIFICATIONS, d.qualification)) errors.qualification = 'Please select your qualification.';
  if (!d.branch) errors.branch = 'Please enter your branch.';
  if (!d.marks) errors.marks = 'Please enter your marks or CGPA.';
  const examRequired = isExamRequired(d.post);
  if (!oneOf(EXAMS, d.exam) && (examRequired || d.exam)) errors.exam = 'Please select the qualifying exam.';
  if (d.exam === 'Other' && !d.examOther) errors.examOther = 'Please enter the name of the exam.';
  if (!d.examDetails && examRequired) errors.examDetails = 'Please enter the exam details.';

  return { ...errors, ...findTooLong(d) };
}

/** One plain address in lower case, or null. The same address always gives the same result. */
export function normalizeEmail(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const email = value.trim().toLowerCase();
  return email.length <= 200 && /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(email) ? email : null;
}

export const MAX_NOTIFY_EMAILS = 10;
export const splitEmails = (value: string) => value.split(/[\s,;]+/).filter(Boolean);

export interface SavedFile {
  pathname: string;
  name: string;
  size: number;
}

/** What an applicant sees after verifying their email address. */
export type ApplicantView =
  | { state: 'draft'; email: string; uploadId: string; version: number; saved: boolean; details: ApplicantDetails; files: Record<string, SavedFile> }
  | { state: 'submitted'; email: string; id: string; name: string; post: string; submittedAt: string };

export function isPastClosingDate(closesOn: string, now = Date.now()): boolean {
  return now > Date.parse(`${closesOn}T23:59:59.999+05:30`);
}

export const isExtended = (closesOn: string) => closesOn > DEFAULT_CLOSES_ON;

export const formatClosingDate = (closesOn: string) => closesOn.split('-').reverse().join('.');
