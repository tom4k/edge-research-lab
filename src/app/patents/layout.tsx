import { pageMetadata } from '@/lib/pageMetadata';

export const metadata = pageMetadata(
  '/patents',
  'Patents',
  'Patents filed, published and granted to researchers of PULSE Lab, IIIT Kottayam.'
);

export default function PatentsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
