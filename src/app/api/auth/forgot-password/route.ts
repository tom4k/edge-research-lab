import { NextResponse, after } from 'next/server';
import { RESET_LINK_MINUTES, signResetToken } from '@/lib/auth';
import { getSiteUrl, isMailConfigured, sendMail } from '@/lib/mailer';
import { prisma } from '@/lib/prisma';

// At most one email per account per minute, so nobody can flood an admin's inbox.
const COOLDOWN_MS = 60_000;
const lastSent = new Map<string, number>();

async function sendResetLinks(identifier: string, siteUrl: string) {
  const accounts = await prisma.adminUser.findMany({
    where: {
      OR: [
        { username: identifier.toLowerCase() },
        { email: { equals: identifier, mode: 'insensitive' } }
      ]
    }
  });

  for (const account of accounts) {
    const now = Date.now();
    if (now - (lastSent.get(account.id) ?? 0) < COOLDOWN_MS) continue;
    lastSent.set(account.id, now);

    try {
      // The token follows "#", so it stays out of server logs and Referer headers.
      const link = new URL('/admin/reset-password', siteUrl);
      link.hash = `token=${await signResetToken(account)}`;
      await sendMail(
        account.email,
        'Reset your PULSE Lab password',
        `Hello ${account.name},\n\n` +
          `Someone asked to reset the password of the PULSE Lab admin account "${account.username}". ` +
          `To choose a new password, open this link within ${RESET_LINK_MINUTES} minutes:\n\n${link}\n\n` +
          `The link works once. If you did not ask for this, ignore this email and your password stays the same.\n`
      );
    } catch (error) {
      lastSent.delete(account.id);
      console.error('Password reset email was not sent:', error);
    }
  }
}

export async function POST(request: Request) {
  const { identifier } = await request.json().catch(() => ({}));
  if (typeof identifier !== 'string' || !identifier.trim() || identifier.length > 254) {
    return NextResponse.json({ error: 'Enter your username or email' }, { status: 400 });
  }

  const siteUrl = getSiteUrl();
  if (!isMailConfigured() || !siteUrl) {
    console.error('Password reset needs SMTP_USER, SMTP_PASSWORD and SITE_URL.');
    return NextResponse.json(
      { error: 'Password reset by email is not set up. Ask a Super Admin to set a new password for you.' },
      { status: 503 }
    );
  }

  // The lookup runs after the reply, so neither its content nor its timing shows whether an account exists.
  after(() =>
    sendResetLinks(identifier.trim(), siteUrl).catch((error) => console.error('Password reset failed:', error))
  );
  return NextResponse.json({ success: true });
}
