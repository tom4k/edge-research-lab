import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { MAX_NOTIFY_EMAILS, normalizeEmail, splitEmails } from '@/lib/recruitment';
import { requireAdmin } from '@/lib/requireAdmin';

export const dynamic = 'force-dynamic';

export async function PUT(request: Request) {
  const { response: denied } = await requireAdmin(request);
  if (denied) return denied;

  const body = await request.json().catch(() => null);
  const closesOn = String(body?.closesOn ?? '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(closesOn) || Number.isNaN(Date.parse(closesOn))) {
    return NextResponse.json({ error: 'Enter a valid closing date' }, { status: 400 });
  }
  // Left out by a CMS page opened before this setting existed, and then kept as it is.
  let notifyEmails: string | undefined;
  if (typeof body.notifyEmails === 'string') {
    const addresses = splitEmails(body.notifyEmails);
    const invalid = addresses.find((address) => !normalizeEmail(address));
    if (invalid) return NextResponse.json({ error: `This is not a valid email address: ${invalid.slice(0, 100)}` }, { status: 400 });
    const unique = [...new Set(addresses.map((address) => normalizeEmail(address)))];
    if (unique.length > MAX_NOTIFY_EMAILS) {
      return NextResponse.json({ error: `Enter at most ${MAX_NOTIFY_EMAILS} notification addresses` }, { status: 400 });
    }
    notifyEmails = unique.join(', ');
  }
  const data = {
    acceptingApplications: body.acceptingApplications === true,
    closesOn,
    notice: String(body.notice ?? '').trim().slice(0, 1000),
    notifyEmails
  };
  try {
    await prisma.recruitmentSetting.upsert({ where: { id: 1 }, update: data, create: { id: 1, ...data } });
    return NextResponse.json({ success: true, settings: data });
  } catch (error) {
    console.error('Recruitment settings could not be saved:', error);
    return NextResponse.json({ error: 'Recruitment settings could not be saved' }, { status: 500 });
  }
}
