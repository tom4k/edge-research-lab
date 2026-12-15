import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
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
  const data = {
    acceptingApplications: body.acceptingApplications === true,
    closesOn,
    notice: String(body.notice ?? '').trim().slice(0, 1000)
  };
  try {
    await prisma.recruitmentSetting.upsert({ where: { id: 1 }, update: data, create: { id: 1, ...data } });
    return NextResponse.json({ success: true, settings: data });
  } catch (error) {
    console.error('Recruitment settings could not be saved:', error);
    return NextResponse.json({ error: 'Recruitment settings could not be saved' }, { status: 500 });
  }
}
