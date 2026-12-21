import { pageMetadata } from '@/lib/pageMetadata';

export const metadata = pageMetadata(
  '/people',
  'People',
  'Meet the faculty, research scholars, project staff and students of PULSE Lab at IIIT Kottayam, Kerala, and see their research interests and publications.'
);

export default function PeopleLayout({ children }: { children: React.ReactNode }) {
  return children;
}
