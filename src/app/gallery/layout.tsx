import { pageMetadata } from '@/lib/pageMetadata';

export const metadata = pageMetadata(
  '/gallery',
  'Gallery',
  'Photographs of PULSE Lab at IIIT Kottayam: the lab, testbeds, field trials and events.'
);

export default function GalleryLayout({ children }: { children: React.ReactNode }) {
  return children;
}
