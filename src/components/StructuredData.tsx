import { SITE_DESCRIPTION } from '@/lib/pageMetadata';
import { SITE_URL } from '@/lib/siteUrl';

const LAB_ID = `${SITE_URL}/#organization`;

const graph = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'ResearchOrganization',
      '@id': LAB_ID,
      name: 'PULSE Lab',
      alternateName: 'Pervasive Ubiquitous Learning Systems for Everyone',
      description: SITE_DESCRIPTION,
      url: `${SITE_URL}/`,
      logo: `${SITE_URL}/brand/logo-512.png`,
      parentOrganization: {
        '@type': 'CollegeOrUniversity',
        name: 'Indian Institute of Information Technology Kottayam',
        alternateName: 'IIIT Kottayam',
        url: 'https://www.iiitkottayam.ac.in'
      },
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Valavoor, Pala',
        addressLocality: 'Kottayam',
        addressRegion: 'Kerala',
        addressCountry: 'IN'
      }
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      name: 'PULSE Lab',
      alternateName: 'PULSE Lab, IIIT Kottayam',
      url: `${SITE_URL}/`,
      inLanguage: 'en-IN',
      publisher: { '@id': LAB_ID }
    }
  ]
};

/** Tells search engines who runs the site. */
export const StructuredData = () => (
  <script
    type="application/ld+json"
    dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, '\\u003c') }}
  />
);
