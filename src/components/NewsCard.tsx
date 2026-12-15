import React from 'react';
import Link from 'next/link';
import { NewsItem } from '@/lib/types';

export const sortNews = (news: NewsItem[]) => [...news].sort((a, b) => b.date.localeCompare(a.date));

// A fixed locale and time zone keep the server and browser output the same.
export function formatDate(date: string) {
  const parsed = new Date(`${date}T00:00:00Z`);
  return Number.isNaN(parsed.getTime())
    ? date
    : parsed.toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
}

/** Renders nothing unless the link is a page on this site or an http(s) address. */
function NewsLink({ item, className, children }: { item: NewsItem; className?: string; children: React.ReactNode }) {
  const link = item.link || '';
  if (/^\/(?!\/)/.test(link)) {
    return <Link className={className} href={link} aria-label={`Read more: ${item.title}`}>{children}</Link>;
  }
  if (/^https?:\/\//.test(link)) {
    return (
      <a className={className} href={link} target="_blank" rel="noopener noreferrer" aria-label={`Read more: ${item.title}`}>
        {children}
      </a>
    );
  }
  return null;
}

/** The newest item, on a navy panel. */
export function NewsFeature({ item, heading: Heading = 'h3' }: { item: NewsItem; heading?: 'h2' | 'h3' }) {
  return (
    <article className="news-feature">
      <p className="when">{formatDate(item.date)}, {item.category}</p>
      <Heading>{item.title}</Heading>
      <p>{item.summary}</p>
      <NewsLink item={item} className="button button-light">Read more</NewsLink>
    </article>
  );
}

export function NewsRows({ items, detailed = false }: { items: NewsItem[]; detailed?: boolean }) {
  return (
    <ul className="rows">
      {items.map((item) => (
        <li key={item.id} className={detailed ? 'row-dated' : undefined}>
          <p>{formatDate(item.date)}{detailed ? <br /> : ', '}{item.category}</p>
          <div>
            <h3>{item.title}</h3>
            {detailed && <p>{item.summary}</p>}
            <NewsLink item={item} className="link">Read more</NewsLink>
          </div>
        </li>
      ))}
    </ul>
  );
}
