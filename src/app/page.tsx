import { HomePage } from '@/components/HomePage';
import { RecruitmentBar } from '@/components/RecruitmentBar';
import { formatClosingDate } from '@/lib/recruitment';
import { getIntake } from '@/lib/recruitmentServer';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const { state, settings } = await getIntake();
  return (
    <>
      {state === 'open' && <RecruitmentBar closingDate={formatClosingDate(settings.closesOn)} />}
      <HomePage />
    </>
  );
}
