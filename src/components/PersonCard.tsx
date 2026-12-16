import React from 'react';
import { Person } from '@/lib/types';
import { Portrait } from '@/components/Portrait';
import { LinkIcon } from '@/components/LinkIcon';
import { formatLinkedInUrl } from '@/lib/publicationUtils';

const external = { className: 'icon-link', target: '_blank', rel: 'noopener noreferrer' };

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
          {person.email && <a className="icon-link" href={`mailto:${person.email}`} aria-label={`Email ${person.name}`}><LinkIcon name="email" />Email</a>}
          {onShowPublications && (
            <button type="button" className="icon-link" onClick={onShowPublications} aria-label={`Publications by ${person.name}`}>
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
