import { NextResponse } from 'next/server';
import { APPLICANT_COOKIE, checkCode, signApplicantToken } from '@/lib/applicant';
import { normalizeEmail } from '@/lib/recruitment';

/** Public: exchanges an emailed code for an applicant session. */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const email = normalizeEmail(body?.email);
  const code = typeof body?.code === 'string' ? body.code.replace(/\s/g, '') : '';
  if (!email || !/^\d{6}$/.test(code)) {
    return NextResponse.json({ error: 'Please enter the 6-digit code from the email.' }, { status: 400 });
  }

  try {
    if (!(await checkCode(email, code))) {
      return NextResponse.json({ error: 'This code is wrong or has expired. Please check it or ask for a new one.' }, { status: 400 });
    }
    const response = NextResponse.json({ success: true });
    // No maxAge: closing the browser signs the applicant out, which matters on shared computers.
    response.cookies.set(APPLICANT_COOKIE, await signApplicantToken(email), {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/'
    });
    return response;
  } catch (error) {
    console.error('Applicant sign-in failed:', error);
    return NextResponse.json({ error: 'The code could not be checked. Please try again.' }, { status: 500 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.delete(APPLICANT_COOKIE);
  return response;
}
