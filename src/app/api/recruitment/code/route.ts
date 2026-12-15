import { NextResponse } from 'next/server';
import { sendCode } from '@/lib/applicant';
import { normalizeEmail } from '@/lib/recruitment';
import { getIntake } from '@/lib/recruitmentServer';

/** Public: emails a code to an applicant. The reply never shows whether an application exists. */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const email = normalizeEmail(body?.email);
  if (!email) return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  if ((await getIntake()).state !== 'open') {
    return NextResponse.json({ error: 'Applications are not being accepted.' }, { status: 403 });
  }

  try {
    const problem = await sendCode(email, request);
    return problem ? NextResponse.json({ error: problem }, { status: 429 }) : NextResponse.json({ success: true });
  } catch (error) {
    console.error('Application code failed:', error);
    return NextResponse.json({ error: 'The code could not be sent. Please try again.' }, { status: 500 });
  }
}
