import { NextResponse } from 'next/server';
import { MIN_PASSWORD_LENGTH, resetPassword } from '@/lib/auth';

export async function POST(request: Request) {
  const { token, password } = await request.json().catch(() => ({}));
  if (typeof token !== 'string' || typeof password !== 'string') {
    return NextResponse.json({ error: 'Reset link and new password are required' }, { status: 400 });
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return NextResponse.json(
      { error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters` },
      { status: 400 }
    );
  }

  try {
    if (!(await resetPassword(token, password))) {
      return NextResponse.json(
        { error: 'This link has expired or was already used. Please ask for a new one.' },
        { status: 400 }
      );
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Password reset failed:', error);
    return NextResponse.json({ error: 'Could not reset the password. Please try again.' }, { status: 500 });
  }
}
