import type { Metadata } from 'next';
import Link from 'next/link';
import { ApplicationFlow } from '@/components/ApplicationFlow';
import { PageGuard } from '@/components/PageGuard';
import { PageHeading } from '@/components/PageHeading';
import { formatClosingDate } from '@/lib/recruitment';
import { getIntake } from '@/lib/recruitmentServer';
import { usesLocalFiles } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Apply online – JRF / SRF Recruitment | PULSE Lab, IIIT Kottayam',
  robots: { index: false }
};

export default async function ApplyPage() {
  const { state, settings } = await getIntake();

  return (
    <PageGuard pageKey="recruitment" title="Recruitment">
      <div className="recruitment">
        <PageHeading title="Online application">
          <p>
            {state === 'open' && `You can save your application and come back to it until ${formatClosingDate(settings.closesOn)}. `}
            <Link className="link" href="/recruitment">Read the advertisement</Link>
          </p>
        </PageHeading>
        {settings.notice && <div className="recruitment-notice" role="note">{settings.notice}</div>}
        <section className="section">
          {state === 'open' && <ApplicationFlow directUpload={usesLocalFiles()} />}
          {state === 'closed' && <div className="empty-state">Applications for these positions are closed.</div>}
          {state === 'unavailable' && (
            <div className="empty-state">Online applications are not available right now. Please check back soon.</div>
          )}
        </section>
      </div>
    </PageGuard>
  );
}
