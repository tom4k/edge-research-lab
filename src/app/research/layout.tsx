import { pageMetadata } from '@/lib/pageMetadata';

export const metadata = pageMetadata(
  '/research',
  'Research in Edge Computing, Cloud and AI',
  'Research areas of PULSE Lab at IIIT Kottayam: edge computing, cloud, distributed and edge AI, and IoT systems that work close to the people who use them.'
);

export default function ResearchLayout({ children }: { children: React.ReactNode }) {
  return children;
}
