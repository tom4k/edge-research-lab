import React from 'react';
import { Person } from '@/lib/types';
import { Portrait } from '@/components/Portrait';
import { formatLinkedInUrl } from '@/lib/publicationUtils';

const external = { className: 'person-link', target: '_blank', rel: 'noopener noreferrer' };

const ICONS = {
  email: 'M3.5 5.5h17v13h-17zM4 6.5l8 6.5 8-6.5',
  publications: 'M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h7',
  scholar: 'M12 4.5 1.5 9.5 12 14.5l10.5-5zM6 12v5c1.6 1.4 3.6 2 6 2s4.4-.6 6-2v-5M22.5 9.5V16',
  linkedin: 'M3.5 3.5h17v17h-17zM8 11v5.5M8 7.5v.01M12 16.5V11M12 13.5c0-1.6 1-2.5 2.2-2.5s2.1.9 2.1 2.5v3',
  orcid: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.5 11v5M8.5 8v.01M11.5 8.5V16h1.7a3.75 3.75 0 0 0 0-7.5z'
};

/** Decorates a profile link: the link carries its own name. */
const LinkIcon = ({ name }: { name: keyof typeof ICONS }) => (
  <svg viewBox="0 0 24 24" width={18} height={18} aria-hidden="true"><path d={ICONS[name]} /></svg>
);

export function PersonCard({ person, brief = false, onShowPublications }: { person: Person; brief?: boolean; onShowPublications?: () => void }) {
  const orcid = person.orcid?.trim().replace(/^https?:\/\/orcid\.org\//i, '');
  return (
    <article className="person" id={brief ? undefined : person.id}>
      <Portrait src={person.image} name={person.name} />
      <div>
      <h3>{person.name}</h3>
      <p>{person.role}</p>
      {!brief && person.bio && <p className="interests">{person.bio}</p>}
      {person.interests && <p className="interests">{person.interests}</p>}
      </div>
      {!brief && (
        <div className="person-links">
          {person.email && <a className="person-link" href={`mailto:${person.email}`} aria-label={`Email ${person.name}`}><LinkIcon name="email" />Email</a>}
          {onShowPublications && (
            <button type="button" className="person-link" onClick={onShowPublications} aria-label={`Publications by ${person.name}`}>
              <LinkIcon name="publications" />Publications
            </button>
          )}
          {/^https?:\/\//.test(person.scholarUrl || '') && (
            <a {...external} href={person.scholarUrl} aria-label={`${person.name} on Google Scholar`}><LinkIcon name="scholar" />Scholar</a>
          )}
          {person.linkedin && (
            <a {...external} href={formatLinkedInUrl(person.linkedin)} aria-label={`${person.name} on LinkedIn`}><LinkIcon name="linkedin" />LinkedIn</a>
          )}
          {orcid && <a {...external} href={`https://orcid.org/${orcid}`} aria-label={`${person.name} on ORCID`}><LinkIcon name="orcid" />ORCID</a>}
        </div>
      )}
    </article>
  );
}
