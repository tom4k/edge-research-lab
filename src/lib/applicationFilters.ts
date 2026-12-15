import { EXAMS, POSTS, APPLICATION_STATUSES, QUALIFICATIONS } from './recruitment';

export interface Application {
  id: string;
  post: string;
  name: string;
  email: string;
  phone: string;
  qualification: string;
  branch: string;
  marks: string;
  exam: string;
  examDetails: string;
  status: string;
  createdAt: string;
  verifiedAt: string | null;
  verifiedBy: string | null;
  documents: string[];
}

export const NO_FILTERS = { search: '', post: '', status: '', verified: '', exam: '', qualification: '', from: '', to: '' };
export type ApplicationFilters = typeof NO_FILTERS;

export const FILTER_CHOICES: { key: 'status' | 'verified' | 'exam' | 'qualification'; label: string; options: readonly string[] }[] = [
  { key: 'status', label: 'Status', options: APPLICATION_STATUSES },
  { key: 'verified', label: 'Documents', options: ['Verified', 'Not verified'] },
  { key: 'exam', label: 'Qualifying exam', options: EXAMS },
  { key: 'qualification', label: 'Qualification', options: QUALIFICATIONS }
];

const indianTime = (value: string) => new Date(value).toLocaleString('sv-SE', { timeZone: 'Asia/Kolkata' });

/** Dates are whole days in Indian time, and both ends are included. */
export function filterApplications(applications: Application[], f: ApplicationFilters): Application[] {
  const query = f.search.toLowerCase().trim();
  return applications.filter((a) => {
    const day = indianTime(a.createdAt).slice(0, 10);
    return (
      (!f.post || a.post === f.post) &&
      (!f.status || a.status === f.status) &&
      (!f.verified || (f.verified === 'Verified') === !!a.verifiedAt) &&
      // Other exams are stored with their name, as "Other: <name>".
      (!f.exam || a.exam.split(':')[0] === f.exam) &&
      (!f.qualification || a.qualification === f.qualification) &&
      (!f.from || day >= f.from) &&
      (!f.to || day <= f.to) &&
      (!query || `${a.id} ${a.name} ${a.email} ${a.phone} ${a.branch} ${a.exam}`.toLowerCase().includes(query))
    );
  });
}

export const countByPost = (applications: Application[]) =>
  POSTS.map((post) => ({ post, count: applications.filter((a) => a.post === post).length }));

// A leading quote stops spreadsheets from running applicant text as a formula.
const cell = (value: string) => `"${(/^[=+\-@\t\r]/.test(value) ? `'${value}` : value).replace(/"/g, '""')}"`;

export function applicationsToCsv(applications: Application[]): Blob {
  const rows = [
    ['Application ID', 'Submitted (IST)', 'Status', 'Post', 'Name', 'Email', 'Phone', 'Qualification', 'Branch', 'Marks/CGPA', 'Exam', 'Exam details', 'Documents verified by', 'Verified (IST)'],
    ...applications.map((a) => [
      a.id, indianTime(a.createdAt), a.status, a.post, a.name, a.email, a.phone, a.qualification, a.branch, a.marks,
      a.exam, a.examDetails, a.verifiedBy ?? '', a.verifiedAt ? indianTime(a.verifiedAt) : ''
    ])
  ];
  // The byte order mark makes Excel read the file as UTF-8.
  return new Blob([`﻿${rows.map((row) => row.map(cell).join(',')).join('\r\n')}`], { type: 'text/csv;charset=utf-8' });
}
