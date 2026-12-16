import { createHash, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { sendProfileReminders } from '@/lib/profileReminder';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const digest = (value: string) => createHash('sha256').update(value).digest();

/** Called once a day by deploy/reminder-loop.sh on the institute server. Nothing calls it on Vercel. */
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 32) {
    return NextResponse.json({ error: 'CRON_SECRET is missing or shorter than 32 characters' }, { status: 503 });
  }
  const given = request.headers.get('authorization') ?? '';
  if (!timingSafeEqual(digest(given), digest(`Bearer ${secret}`))) {
    return NextResponse.json({ error: 'Not allowed' }, { status: 401 });
  }

  try {
    const result = await sendProfileReminders();
    return NextResponse.json(result, { status: result.failed ? 502 : 200 });
  } catch (error) {
    console.error('Profile reminders failed:', error);
    return NextResponse.json({ error: 'Profile reminders failed' }, { status: 500 });
  }
}
