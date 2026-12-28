import type { Metadata } from 'next';
import { HomePage } from '@/components/HomePage';
import { RecruitmentBar } from '@/components/RecruitmentBar';
import { openGraph } from '@/lib/pageMetadata';
import { formatClosingDate, isExtended } from '@/lib/recruitment';
import { getIntake } from '@/lib/recruitmentServer';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
  openGraph: { ...openGraph, url: '/' }
};

export default async function Page() {
  const { state, settings } = await getIntake();
  return (
    <>
      {state === 'open' && <RecruitmentBar closingDate={formatClosingDate(settings.closesOn)} extended={isExtended(settings.closesOn)} />}
      <HomePage />
    </>
  );
}
