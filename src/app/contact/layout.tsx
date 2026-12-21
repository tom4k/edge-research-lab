import { pageMetadata } from '@/lib/pageMetadata';

export const metadata = pageMetadata(
  '/contact',
  'Contact',
  'Contact PULSE Lab at IIIT Kottayam, Valavoor, Pala, Kottayam, Kerala, about research, collaboration, student projects and visits.'
);

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
