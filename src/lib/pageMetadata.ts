import type { Metadata } from 'next';

export const SITE_NAME = 'PULSE Lab, IIIT Kottayam';

export const SITE_DESCRIPTION =
  'PULSE (Pervasive Ubiquitous Learning Systems for Everyone) is a research lab at the Indian Institute of Information Technology Kottayam, Kerala, India. We work on edge computing, distributed and edge AI, cloud and IoT systems that serve the community.';

/** Share preview settings. A page's own openGraph replaces the layout's, so every page needs all of them. */
export const openGraph = {
  type: 'website',
  siteName: SITE_NAME,
  locale: 'en_IN',
  images: [{ url: '/brand/og-image.png', width: 1200, height: 630, alt: 'PULSE Lab, IIIT Kottayam' }]
} satisfies Metadata['openGraph'];

/** Search and share details of one public page. The root layout adds the lab's name to the title. */
export const pageMetadata = (path: string, title: string, description: string): Metadata => ({
  title,
  description,
  alternates: { canonical: path },
  openGraph: { ...openGraph, url: path }
});
