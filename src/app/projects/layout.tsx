import { pageMetadata } from '@/lib/pageMetadata';

export const metadata = pageMetadata(
  '/projects',
  'Research Projects',
  'Current and completed research projects at PULSE Lab, IIIT Kottayam, with their funding, timelines and project leads.'
);

export default function ProjectsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
