import { getSiteUrl, isMailConfigured, sendMail } from './mailer';
import { prisma } from './prisma';

// Server-only.

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Emails every Lab Member whose login has no People profile. Someone added within the last day is
 * skipped, because they have just had the welcome email. Once a profile is linked the emails stop.
 */
export async function sendProfileReminders(): Promise<{ sent: number; failed: number }> {
  const siteUrl = getSiteUrl();
  if (!isMailConfigured() || !siteUrl) {
    throw new Error('Profile reminders need SMTP_USER, SMTP_PASSWORD and SITE_URL.');
  }

  const members = await prisma.adminUser.findMany({
    where: { role: 'member', personId: null, createdAt: { lt: new Date(Date.now() - DAY_MS) } },
    select: { id: true, name: true, email: true, canCreateProfile: true }
  });

  const signInLink = new URL('/admin', siteUrl);
  let sent = 0;
  let failed = 0;
  // One at a time, so the mail provider does not see a burst. One bad address must not stop the rest.
  for (const member of members) {
    try {
      await sendMail(
        member.email,
        'Reminder: your PULSE Lab profile is not set up',
        `Hello ${member.name},\n\n` +
          `Your login for the PULSE Lab website does not have a profile yet, so you do not appear on the People page.\n\n` +
          (member.canCreateProfile
            ? `Please sign in with this email address, ${member.email}, and complete your profile:\n${signInLink}\n\n` +
              `Have these ready: your photo, your Google Scholar link, your LinkedIn link and your research interests.\n\n` +
              `If you have not chosen a password yet, or have forgotten it, choose "Forgot password?" on the sign-in page.\n\n`
            : // Their earlier profile was deleted, and only a Super Admin can link another one.
              `You cannot create it yourself. Please ask a Super Admin of the lab website to link a profile to your login.\n\n`) +
          `You will get this reminder once a day until your profile is set up.\n\n` +
          `PULSE Lab\n`
      );
      sent++;
    } catch (error) {
      failed++;
      console.error(`The profile reminder for account ${member.id} was not sent:`, error);
    }
  }
  return { sent, failed };
}
