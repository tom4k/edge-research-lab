import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/requireAdmin';

export const dynamic = 'force-dynamic';

// A leading quote stops spreadsheets from running applicant text as a formula.
const cell = (value: string) => `"${(/^[=+\-@\t\r]/.test(value) ? `'${value}` : value).replace(/"/g, '""')}"`;

export async function GET(request: Request) {
  const { response: denied } = await requireAdmin(request);
  if (denied) return denied;

  try {
    const rows = await prisma.jobApplication.findMany({ orderBy: { createdAt: 'asc' } });
    const lines = [
      ['Application ID', 'Submitted (IST)', 'Status', 'Post', 'Name', 'Email', 'Phone', 'Qualification', 'Branch', 'Marks/CGPA', 'Exam', 'Exam details', 'Documents verified by', 'Verified (IST)'],
      ...rows.map((r) => [
        r.id,
        r.createdAt.toLocaleString('sv-SE', { timeZone: 'Asia/Kolkata' }),
        r.status, r.post, r.name, r.email, r.phone, r.qualification, r.branch, r.marks, r.exam, r.examDetails,
        r.verifiedBy ?? '',
        r.verifiedAt?.toLocaleString('sv-SE', { timeZone: 'Asia/Kolkata' }) ?? ''
      ])
    ];
    // The byte order mark makes Excel read the file as UTF-8.
    return new Response(`﻿${lines.map((line) => line.map(cell).join(',')).join('\r\n')}`, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="recruitment-applications.csv"',
        'Cache-Control': 'private, no-store'
      }
    });
  } catch (error) {
    console.error('Applications could not be exported:', error);
    return NextResponse.json({ error: 'Applications could not be exported' }, { status: 500 });
  }
}
