import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/requireAdmin';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { user, response } = await requireUser(request);
  if (response) return response;
  return NextResponse.json({ authenticated: true, user });
}
