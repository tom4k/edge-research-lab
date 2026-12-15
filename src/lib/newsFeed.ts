import { LabData } from './types';
import { getUniqueLabPublications } from './publicationUtils';

export interface FeedItem {
  id: string;
  title: string;
  /** Shown above the title, such as "14 Dec 2026, Announcement" or "New paper, 2026". */
  label: string;
  summary: string;
  link: string;
  /** YYYY-MM-DD, used only for ordering. */
  sortDate: string;
}

// Papers and patents from this year and last year count as recent.
const RECENT_YEARS = 2;
const MAX_AUTOMATIC = 15;

// A fixed locale and time zone keep the server and browser output the same.
export function formatDate(date: string) {
  const parsed = new Date(`${date}T00:00:00Z`);
  return Number.isNaN(parsed.getTime())
    ? date
    : parsed.toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
}

/**
 * Papers and patents only record a year, so they are ordered by the day they were added to the
 * CMS, but never later than the end of their own year: importing old work does not make it news.
 */
function sortDateFor(year: string, addedAt?: string) {
  const endOfYear = `${year}-12-31`;
  if (!addedAt) return `${year}-01-01`;
  return addedAt < endOfYear ? addedAt : endOfYear;
}

const newestFirst = (a: FeedItem, b: FeedItem) => b.sortDate.localeCompare(a.sortDate) || a.title.localeCompare(b.title);

/** News written in the CMS, plus recent papers and patents, newest first. */
export function getNewsFeed(data: LabData, thisYear = new Date().getFullYear()) {
  const pages = data.settings.activePages;
  const isRecent = (year: string) => Number(year) > thisYear - RECENT_YEARS;

  const written: FeedItem[] = (data.news || [])
    .map((n) => ({
      id: n.id,
      title: n.title,
      label: `${formatDate(n.date)}, ${n.category}`,
      summary: n.summary,
      link: n.link || '',
      sortDate: n.date
    }))
    .sort(newestFirst);

  const papers: FeedItem[] = pages?.publications
    ? getUniqueLabPublications(data.publications || [])
        .filter((p) => isRecent(p.year))
        .map((p) => ({
          id: `paper-${p.id}`,
          title: p.title,
          label: `New paper, ${p.year}`,
          summary: p.authors,
          link: p.url || (p.doi ? `https://doi.org/${p.doi.replace(/^https?:\/\/(dx\.)?doi\.org\//i, '')}` : '/publications'),
          sortDate: sortDateFor(p.year, p.addedAt)
        }))
    : [];

  const patents: FeedItem[] = pages?.patents
    ? (data.patents || [])
        .filter((p) => isRecent(p.year))
        .map((p) => ({
          id: `patent-${p.id}`,
          title: p.title,
          label: `Patent ${p.status.toLowerCase()}, ${p.year}`,
          summary: p.inventors,
          link: p.url || '/patents',
          sortDate: sortDateFor(p.year, p.addedAt)
        }))
    : [];

  return { written, automatic: [...papers, ...patents].sort(newestFirst).slice(0, MAX_AUTOMATIC), newestFirst };
}
