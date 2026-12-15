import { NextResponse } from 'next/server';
import { getSessionUser, SessionUser } from './auth';
import { UserRole } from './types';

type AdminCheck =
  | { user: SessionUser; response?: undefined }
  | { user?: undefined; response: NextResponse };

/** Guards an API route. When `response` is set, return it without doing any work. */
export async function requireAdmin(request: Request, role?: UserRole): Promise<AdminCheck> {
  try {
    const user = await getSessionUser(request);
    if (!user) {
      return { response: NextResponse.json({ error: 'Please sign in again.' }, { status: 401 }) };
    }
    if (role === 'superadmin' && user.role !== 'superadmin') {
      return { response: NextResponse.json({ error: 'Super Admin role required.' }, { status: 403 }) };
    }
    return { user };
  } catch (error) {
    console.error('Admin check failed:', error);
    return { response: NextResponse.json({ error: 'Sign-in is unavailable.' }, { status: 503 }) };
  }
}
