'use client';

import React, { useState } from 'react';
import { AdminIcon } from '@/components/AdminIcon';
import { Spinner } from '@/components/Loading';
import { useData } from '@/context/DataContext';
import { formatLinkedInUrl } from '@/lib/publicationUtils';
import { latestFirst } from '@/lib/projects';
import { seedData } from '@/lib/seedData';
import { LabData, Person } from '@/lib/types';

export const COLLECTIONS = {
  research: { title: 'Research Areas', one: 'Research Area' },
  people: { title: 'People', one: 'Person' },
  publications: { title: 'Publications', one: 'Publication' },
  patents: { title: 'Patents', one: 'Patent' },
  gallery: { title: 'Gallery', one: 'Photo' },
  projects: { title: 'Projects', one: 'Project' },
  news: { title: 'News & Announcements', one: 'News Item' }
};
export type Collection = keyof typeof COLLECTIONS;

/** A person's papers: the ones linked to them, and unlinked ones that carry their last name. */
export function papersOf(person: Person, data: LabData) {
  const lastName = (person.name || '').trim().split(/\s+/).pop()?.toLowerCase();
  return (data.publications || []).filter((p) =>
    p.personId ? p.personId === person.id : !!(lastName && lastName.length >= 2 && p.authors?.toLowerCase().includes(lastName))
  );
}

const initialsOf = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase() || 'RL';

export const Avatar = ({ name, image }: { name: string; image?: string }) => (
  <div className={`table-user-avatar ${image ? 'has-image' : ''}`} aria-hidden="true">
    {image ? <img src={image} alt="" /> : initialsOf(name)}
  </div>
);

interface Filter {
  label: string;
  options: string[];
  matches: (item: any, option: string) => boolean;
}

const FILTERS: Partial<Record<Collection, Filter>> = {
  people: {
    label: 'All groups',
    options: ['Faculty', 'Researchers', 'Project Staff', 'Students', 'Alumni'],
    matches: (item, option) => item.group === option
  },
  publications: {
    label: 'All publications',
    options: ['Lab relevant', 'Not lab relevant'],
    matches: (item, option) => !!item.isLabRelevant === (option === 'Lab relevant')
  },
  patents: {
    label: 'All statuses',
    options: ['Granted', 'Published', 'Filed', 'Pending'],
    matches: (item, option) => item.status === option
  }
};

const SEARCHED = ['title', 'name', 'role', 'venue', 'authors', 'inventors', 'patentNumber', 'jurisdiction', 'lead', 'summary', 'interests', 'category', 'caption'];

// Long lists start short, so that a phone does not have to lay out hundreds of entries.
const PAGE_SIZE = 40;

interface Column {
  label: string;
  /** Names the value where the table is shown as cards. Leave out for values that speak for themselves. */
  cardLabel?: string;
  className?: string;
  render: (item: any) => React.ReactNode;
}

interface CollectionTableProps {
  collection: Collection;
  syncingPersonId: string | null;
  onSync: (person: Person) => void;
  onCurate: (person: Person) => void;
  onEdit: (item: any) => void;
}

/** The entries of one collection, with search. It is a table where there is room, and cards on a phone. */
export function CollectionTable({ collection, syncingPersonId, onSync, onCurate, onEdit }: CollectionTableProps) {
  const { data, updateItem, deleteItem, moveItem } = useData();
  const [search, setSearch] = useState('');
  const [option, setOption] = useState('');
  const [limit, setLimit] = useState(PAGE_SIZE);

  const filter = FILTERS[collection];
  const items: any[] = (collection === 'projects' ? latestFirst(data.projects) : data[collection]) || (collection === 'patents' || collection === 'gallery' ? seedData[collection] : []) || [];
  const query = search.toLowerCase().trim();
  const found = items.filter(
    (item) =>
      (!query || SEARCHED.map((key) => item[key] || '').join(' ').toLowerCase().includes(query)) &&
      (!filter || !option || filter.matches(item, option))
  );

  const tags = (item: any) =>
    (item.tags || []).length > 0 && (
      <div className="tag-row">
        {item.tags.slice(0, 3).map((t: string, i: number) => <span key={i} className="tag">{t}</span>)}
      </div>
    );

  const columns: Record<Collection, Column[]> = {
    people: [
      {
        label: 'Order',
        className: 'order-cell',
        render: (item) => {
          const index = data.people.findIndex((p) => p.id === item.id);
          return (
            <div className="order-buttons">
              <button type="button" aria-label={`Move ${item.name} up`} title="Move up" disabled={index === 0} onClick={() => moveItem('people', item.id, 'up')}>
                <AdminIcon name="up" size={16} />
              </button>
              <span>{index + 1}</span>
              <button type="button" aria-label={`Move ${item.name} down`} title="Move down" disabled={index === data.people.length - 1} onClick={() => moveItem('people', item.id, 'down')}>
                <AdminIcon name="down" size={16} />
              </button>
            </div>
          );
        }
      },
      {
        label: 'Person',
        render: (item) => (
          <div className="table-user-cell">
            <Avatar name={item.name} image={item.image} />
            <div>
              <strong>{item.name}</strong>
              <small>{item.role}</small>
              <div className="tag-row">
                <span className="tag">{item.group}</span>
                {item.hidden && <span className="tag tag-danger">Hidden</span>}
              </div>
            </div>
          </div>
        )
      },
      {
        label: 'Contact',
        render: (item) => (
          <>
            <a className="table-link" href={`mailto:${item.email}`}>{item.email}</a>
            <div className="tag-row">
              <span className={`tag ${item.scholarUrl ? 'tag-success' : ''}`}>{item.scholarUrl ? '✓ Scholar' : 'No Scholar'}</span>
              {item.linkedin && (
                <a className="tag tag-link" href={formatLinkedInUrl(item.linkedin)} target="_blank" rel="noopener noreferrer">
                  LinkedIn
                </a>
              )}
            </div>
          </>
        )
      },
      {
        label: 'Publications',
        render: (item) => (
          <div className="papers-cell">
            <span>{papersOf(item, data).length} papers</span>
            <div className="row-actions">
              <button disabled={!!syncingPersonId} aria-label={`Sync papers of ${item.name}`} onClick={() => onSync(item)}>
                {syncingPersonId === item.id ? <><Spinner /> Syncing…</> : <><AdminIcon name="sync" size={16} /> Sync</>}
              </button>
              <button aria-label={`Choose the lab relevant papers of ${item.name}`} onClick={() => onCurate(item)}>
                <AdminIcon name="check" size={16} /> Curate
              </button>
            </div>
          </div>
        )
      }
    ],
    publications: [
      {
        label: 'Publication',
        render: (item) => (
          <>
            <strong>{item.title}</strong>
            <div className="tag-row">
              <span className="tag">{item.type}</span>
              {item.doi && (
                <a className="tag tag-link" href={`https://doi.org/${item.doi}`} target="_blank" rel="noopener noreferrer">DOI</a>
              )}
            </div>
          </>
        )
      },
      { label: 'Authors', cardLabel: 'Authors', className: 'quiet-cell', render: (item) => item.authors },
      { label: 'Venue & Year', cardLabel: 'Venue', className: 'quiet-cell', render: (item) => [item.venue, item.year].filter(Boolean).join(', ') },
      {
        label: 'Lab relevant',
        render: (item) => (
          <button
            className={`relevance-toggle ${item.isLabRelevant ? 'on' : ''}`}
            aria-pressed={!!item.isLabRelevant}
            aria-label={`Lab relevant: ${item.title}`}
            onClick={() => updateItem('publications', item.id, { isLabRelevant: !item.isLabRelevant })}
          >
            <AdminIcon name={item.isLabRelevant ? 'check' : 'add'} size={16} />
            {item.isLabRelevant ? 'Lab relevant' : 'Mark relevant'}
          </button>
        )
      }
    ],
    patents: [
      {
        label: 'Patent',
        render: (item) => (
          <>
            <strong>{item.title}</strong>
            <div className="tag-row">
              <span className={`tag ${item.status === 'Granted' ? 'tag-success' : ''}`}>{item.status}</span>
            </div>
          </>
        )
      },
      { label: 'Inventors', cardLabel: 'Inventors', className: 'quiet-cell', render: (item) => item.inventors },
      { label: 'Office', cardLabel: 'Office', className: 'quiet-cell', render: (item) => item.jurisdiction },
      { label: 'Number & Year', cardLabel: 'Number', className: 'quiet-cell', render: (item) => [item.patentNumber, item.year].filter(Boolean).join(', ') }
    ],
    gallery: [
      {
        label: 'Photo',
        className: 'photo-cell',
        render: (item) => (item.imageUrl ? <img src={item.imageUrl} alt={item.caption || 'Gallery photo'} loading="lazy" /> : <AdminIcon name="gallery" size={28} />)
      },
      { label: 'Caption', render: (item) => item.caption || <span className="quiet-cell">No caption</span> },
      { label: 'Date', className: 'quiet-cell date-cell', render: (item) => item.date || 'No date' }
    ],
    projects: [
      {
        label: 'Project',
        render: (item) => (
          <>
            <strong>{item.title}</strong>
            <div className="tag-row">
              <span className={`tag ${item.status === 'Ongoing' ? 'tag-success' : ''}`}>{item.status}</span>
            </div>
          </>
        )
      },
      { label: 'Lead', cardLabel: 'Lead', className: 'quiet-cell', render: (item) => item.lead },
      { label: 'Funding', cardLabel: 'Funding', className: 'quiet-cell', render: (item) => [item.funding || 'Institutional', item.fundingAmount].filter(Boolean).join(', ') },
      {
        label: 'Years & Tags',
        cardLabel: 'Years',
        className: 'quiet-cell',
        render: (item) => (
          <>
            {item.start}–{item.end}
            {tags(item)}
          </>
        )
      }
    ],
    news: [
      {
        label: 'News',
        render: (item) => (
          <>
            <strong>{item.title}</strong>
            <div className="tag-row"><span className="tag">{item.category}</span></div>
          </>
        )
      },
      { label: 'Date', cardLabel: 'Date', className: 'quiet-cell date-cell', render: (item) => item.date },
      { label: 'Summary', className: 'quiet-cell', render: (item) => <span className="clamped">{item.summary}</span> }
    ],
    research: [
      { label: 'Research area', render: (item) => <><strong>{item.title}</strong>{tags(item)}</> },
      { label: 'Description', className: 'quiet-cell', render: (item) => item.description }
    ]
  };

  const remove = (item: any) => {
    const name = item.title || item.name;
    const papers = collection === 'people' ? papersOf(item, data).length : 0;
    if (confirm(papers > 0 ? `Delete "${name}" and their ${papers} corresponding publication(s)?` : `Delete "${name}"?`)) {
      deleteItem(collection, item.id);
    }
  };

  return (
    <div className="admin-table-wrapper">
      <div className="admin-filter-bar" role="search">
        <input
          className="input"
          type="search"
          aria-label={`Search ${COLLECTIONS[collection].title}`}
          placeholder="Search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setLimit(PAGE_SIZE);
          }}
        />
        {filter && (
          <select
            className="select"
            aria-label="Filter"
            value={option}
            onChange={(e) => {
              setOption(e.target.value);
              setLimit(PAGE_SIZE);
            }}
          >
            <option value="">{filter.label}</option>
            {filter.options.map((o) => <option key={o}>{o}</option>)}
          </select>
        )}
        <span className="admin-filter-count" role="status">
          {found.length === items.length ? `${items.length} in total` : `${found.length} of ${items.length}`}
        </span>
      </div>

      {found.length === 0 ? (
        <div className="empty-state">{items.length === 0 ? 'Nothing here yet.' : 'Nothing matches your search.'}</div>
      ) : (
        <table className={`admin-table ${collection}-table`}>
          <thead>
            <tr>
              {columns[collection].map((c) => <th key={c.label} className={c.className}>{c.label}</th>)}
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {found.slice(0, limit).map((item) => {
              const name = item.title || item.name;
              return (
                <tr key={item.id}>
                  {columns[collection].map((c) => (
                    <td key={c.label} className={c.className} data-label={c.cardLabel}>{c.render(item)}</td>
                  ))}
                  <td className="actions-cell">
                    <div className="row-actions">
                      {collection === 'people' && (
                        <button
                          title={item.hidden ? 'Show on the website' : 'Hide from the website. Nothing is deleted.'}
                          aria-label={`${item.hidden ? 'Show' : 'Hide'} ${name}`}
                          onClick={() => updateItem('people', item.id, { hidden: !item.hidden })}
                        >
                          <AdminIcon name={item.hidden ? 'show' : 'hide'} size={16} /> {item.hidden ? 'Show' : 'Hide'}
                        </button>
                      )}
                      <button aria-label={`Edit ${name}`} onClick={() => onEdit(item)}>
                        <AdminIcon name="edit" size={16} /> Edit
                      </button>
                      <button className="button-danger" aria-label={`Delete ${name}`} onClick={() => remove(item)}>
                        <AdminIcon name="delete" size={16} /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      {found.length > limit && (
        <div className="admin-table-more">
          <button className="button button-outline" onClick={() => setLimit(limit + PAGE_SIZE)}>
            Show {Math.min(PAGE_SIZE, found.length - limit)} more of {found.length}
          </button>
        </div>
      )}
    </div>
  );
}
