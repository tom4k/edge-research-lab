import nodemailer from 'nodemailer';

// Server-only: never import this file from a client component.

export function isMailConfigured(): boolean {
  return !!(process.env.SMTP_USER && process.env.SMTP_PASSWORD);
}

export async function sendMail(to: string, subject: string, text: string): Promise<void> {
  const port = Number(process.env.SMTP_PORT) || 587;
  const user = process.env.SMTP_USER!;
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port,
    secure: port === 465,
    // Never send the mailbox password over an unencrypted connection.
    requireTLS: port !== 465,
    auth: { user, pass: process.env.SMTP_PASSWORD! },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000
  });
  await transport.sendMail({ from: { name: 'PULSE Lab', address: user }, to, subject, text });
}

/**
 * Address for links in emails. It never comes from the request, because a forged Host header
 * could then send an admin's reset link to another site.
 */
export function getSiteUrl(): string | null {
  const { SITE_URL, VERCEL_ENV, VERCEL_PROJECT_PRODUCTION_URL, VERCEL_BRANCH_URL, VERCEL_URL } = process.env;
  if (SITE_URL) return SITE_URL;
  const host = (VERCEL_ENV === 'production' && VERCEL_PROJECT_PRODUCTION_URL) || VERCEL_BRANCH_URL || VERCEL_URL;
  if (host) return `https://${host}`;
  return process.env.NODE_ENV === 'production' ? null : 'http://localhost:3000';
}
