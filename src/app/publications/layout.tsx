import { pageMetadata } from '@/lib/pageMetadata';

export const metadata = pageMetadata(
  '/publications',
  'Publications',
  'Journal articles and conference papers from PULSE Lab, IIIT Kottayam, on edge computing, distributed systems, AI and IoT.'
);

export default function PublicationsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
