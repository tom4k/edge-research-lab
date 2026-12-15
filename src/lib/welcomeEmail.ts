import { WELCOME_LINK_DAYS, signResetToken } from './auth';
import { getSiteUrl, isMailConfigured, sendMail } from './mailer';

// Server-only.

interface NewMember {
  id: string;
  username: string;
  name: string;
  email: string;
  passwordHash: string;
  personId: string | null;
}

/** Welcomes a new Lab Member. Returns false if it could not be sent, which must not undo the new login. */
export async function sendWelcomeEmail(account: NewMember): Promise<boolean> {
  const siteUrl = getSiteUrl();
  if (!isMailConfigured() || !siteUrl) {
    console.error('The welcome email needs SMTP_USER, SMTP_PASSWORD and SITE_URL.');
    return false;
  }

  try {
    const signInLink = new URL('/admin', siteUrl);
    // The password itself is never emailed. The token follows "#", so it stays out of server logs.
    const passwordLink = new URL('/admin/reset-password', siteUrl);
    passwordLink.hash = `token=${await signResetToken(account, `${WELCOME_LINK_DAYS}d`)}`;

    await sendMail(
      account.email,
      'Welcome to PULSE Lab',
      `Hello ${account.name},\n\n` +
        `Welcome to PULSE Lab at IIIT Kottayam. We are glad to have you with us.\n\n` +
        `You now have a login for the lab website. Your username is "${account.username}".\n\n` +
        `1. Choose your password. This link works once, within ${WELCOME_LINK_DAYS} days:\n${passwordLink}\n\n` +
        `2. Sign in and ${account.personId ? 'update' : 'complete'} your profile:\n${signInLink}\n\n` +
        `Please have these ready: your photo, your Google Scholar link, your LinkedIn link and your research interests. ` +
        (account.personId
          ? `Your profile is already on the People page, so please check that it is up to date.\n\n`
          : `You appear on the People page once your profile is complete.\n\n`) +
        `You can then sync your publications and add your projects, patents and photos.\n\n` +
        `If the password link has expired, choose "Forgot password?" on the sign-in page.\n\n` +
        `PULSE Lab\n`
    );
    return true;
  } catch (error) {
    console.error('The welcome email was not sent:', error);
    return false;
  }
}
