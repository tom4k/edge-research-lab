import React from 'react';

const ICONS = {
  email: 'M3.5 5.5h17v13h-17zM4 6.5l8 6.5 8-6.5',
  publications: 'M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h7',
  scholar: 'M12 4.5 1.5 9.5 12 14.5l10.5-5zM6 12v5c1.6 1.4 3.6 2 6 2s4.4-.6 6-2v-5M22.5 9.5V16',
  linkedin: 'M3.5 3.5h17v17h-17zM8 11v5.5M8 7.5v.01M12 16.5V11M12 13.5c0-1.6 1-2.5 2.2-2.5s2.1.9 2.1 2.5v3',
  orcid: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.5 11v5M8.5 8v.01M11.5 8.5V16h1.7a3.75 3.75 0 0 0 0-7.5z',
  doi: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
  copy: 'M9 9h11v11H9zM5.5 15H4V4h11v1.5'
};

/** Decorates an .icon-link, which carries its own name. */
export const LinkIcon = ({ name }: { name: keyof typeof ICONS }) => (
  <svg viewBox="0 0 24 24" width={18} height={18} aria-hidden="true"><path d={ICONS[name]} /></svg>
);
