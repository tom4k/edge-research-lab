import { PageVisibilityMap } from './types';

const PAGES: { key: keyof PageVisibilityMap; label: string }[] = [
  { key: 'research', label: 'Research' },
  { key: 'publications', label: 'Publications' },
  { key: 'patents', label: 'Patents' },
  { key: 'projects', label: 'Projects' },
  { key: 'people', label: 'People' },
  { key: 'gallery', label: 'Gallery' },
  { key: 'recruitment', label: 'Openings' },
  { key: 'contact', label: 'Contact' }
];

/** The pages switched on in the admin area, in menu order. News is a home page section, so it is not here. */
export const getNavItems = (active?: PageVisibilityMap) =>
  PAGES.filter(({ key }) => active?.[key]).map(({ key, label }) => ({ href: `/${key}`, label }));
