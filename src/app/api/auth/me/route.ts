import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/requireAdmin';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { user, response } = await requireAdmin(request);
  if (response) return response;
  return NextResponse.json({ authenticated: true, user });
}
