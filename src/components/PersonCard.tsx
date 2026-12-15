import React from 'react';
import { Person } from '@/lib/types';
import { Portrait } from '@/components/Portrait';
import { formatLinkedInUrl } from '@/lib/publicationUtils';

const external = { className: 'link', target: '_blank', rel: 'noopener noreferrer' };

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
      {!brief && (
        <div className="person-links">
          {person.email && <a className="link" href={`mailto:${person.email}`} aria-label={`Email ${person.name}`}>Email</a>}
          {onShowPublications && (
            <button type="button" className="text-button link" onClick={onShowPublications} aria-label={`Publications by ${person.name}`}>
              Publications
            </button>
          )}
          {/^https?:\/\//.test(person.scholarUrl || '') && (
            <a {...external} href={person.scholarUrl} aria-label={`${person.name} on Google Scholar`}>Google Scholar</a>
          )}
          {person.linkedin && (
            <a {...external} href={formatLinkedInUrl(person.linkedin)} aria-label={`${person.name} on LinkedIn`}>LinkedIn</a>
          )}
          {orcid && <a {...external} href={`https://orcid.org/${orcid}`} aria-label={`${person.name} on ORCID`}>ORCID</a>}
        </div>
      )}
      </div>
    </article>
  );
}
