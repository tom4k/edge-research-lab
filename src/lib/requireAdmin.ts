import { NextResponse } from 'next/server';
import { getSessionUser, SessionUser } from './auth';

type UserCheck =
  | { user: SessionUser; response?: undefined }
  | { user?: undefined; response: NextResponse };

const deny = (error: string, status: number) => ({ response: NextResponse.json({ error }, { status }) });

/** Guards an API route for anyone who is signed in, Lab Members included. */
export async function requireUser(request: Request): Promise<UserCheck> {
  try {
    const user = await getSessionUser(request);
    return user ? { user } : deny('Please sign in again.', 401);
  } catch (error) {
    console.error('Sign-in check failed:', error);
    return deny('Sign-in is unavailable.', 503);
  }
}

/** Guards an API route for admins. Lab Members are refused. When `response` is set, return it without doing any work. */
export async function requireAdmin(request: Request, role?: 'superadmin'): Promise<UserCheck> {
  const check = await requireUser(request);
  if (check.response) return check;
  if (role === 'superadmin' && check.user.role !== 'superadmin') return deny('Super Admin role required.', 403);
  if (check.user.role !== 'superadmin' && check.user.role !== 'admin') return deny('Admin role required.', 403);
  return check;
}

/** Guards an API route for a Lab Member and says which People entry is theirs. */
export async function requireMember(
  request: Request
): Promise<{ personId: string; response?: undefined } | { personId?: undefined; response: NextResponse }> {
  const { user, response } = await requireUser(request);
  if (response) return { response };
  if (user.role !== 'member') return deny('This is for Lab Members.', 403);
  if (user.canCreateProfile) return deny('Create your profile first.', 403);
  if (!user.personId) return deny('Your login is not linked to a profile yet. Please contact the Lab Admin.', 403);
  return { personId: user.personId };
}
