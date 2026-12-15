import React from 'react';
import Link from 'next/link';
import { NewsItem } from '@/lib/types';

export const sortNews = (news: NewsItem[]) => [...news].sort((a, b) => b.date.localeCompare(a.date));

// A fixed locale and time zone keep the server and browser output the same.
function formatDate(date: string) {
  const parsed = new Date(`${date}T00:00:00Z`);
  return Number.isNaN(parsed.getTime())
    ? date
    : parsed.toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
}

export function NewsCard({ item }: { item: NewsItem }) {
  const link = item.link || '';
  const isInternal = /^\/(?!\/)/.test(link);
  const isExternal = /^https?:\/\//.test(link);

  return (
    <article className="card">
      <span className="tag">{item.category}</span>
      <h3>{item.title}</h3>
      <p>{item.summary}</p>
      {isInternal && (
        <Link className="card-link" href={link} aria-label={`Read more: ${item.title}`}>
          Read more →
        </Link>
      )}
      {isExternal && (
        <a className="card-link" href={link} target="_blank" rel="noopener noreferrer" aria-label={`Read more: ${item.title}`}>
          Read more →
        </a>
      )}
      <div className="card-meta">
        <span className="tag">{formatDate(item.date)}</span>
      </div>
    </article>
  );
}
