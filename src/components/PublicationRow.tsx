'use client';

import React from 'react';
import { Publication } from '@/lib/types';
import { LinkIcon } from '@/components/LinkIcon';
import { useToast } from '@/context/ToastContext';

export function PublicationRow({ pub, showYear = false }: { pub: Publication; showYear?: boolean }) {
  const { toast } = useToast();
  // Imported papers with no venue carry this stand-in text.
  const venue = pub.venue === 'Scholarly Publication' ? '' : pub.venue || '';
  const doiUrl = pub.doi ? `https://doi.org/${pub.doi.replace(/^https?:\/\/(dx\.)?doi\.org\//i, '')}` : '';
  const href = pub.url || doiUrl;

  const copyCitation = () => {
    const citation = `${pub.authors}${pub.year ? ` (${pub.year})` : ''}. ${pub.title}.${venue ? ` ${venue}.` : ''}${doiUrl ? ` ${doiUrl}` : ''}`;
    navigator.clipboard.writeText(citation).then(
      () => toast('Citation copied'),
      () => toast('The citation could not be copied')
    );
  };

  return (
    <li>
      <h3>
        {href ? <a href={href} target="_blank" rel="noopener noreferrer">{pub.title}</a> : pub.title}
      </h3>
      <p>{[pub.authors, venue, pub.type, showYear && !venue.includes(pub.year) && pub.year].filter(Boolean).join('. ')}</p>
      <div className="row-actions-inline">
        {doiUrl && <a className="icon-link" href={doiUrl} target="_blank" rel="noopener noreferrer" aria-label={`DOI for ${pub.title}`}><LinkIcon name="doi" />DOI</a>}
        <button type="button" className="icon-link" onClick={copyCitation} aria-label={`Copy citation for ${pub.title}`}><LinkIcon name="copy" />Copy citation</button>
      </div>
    </li>
  );
}
