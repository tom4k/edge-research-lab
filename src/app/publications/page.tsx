'use client';

import React, { useMemo, useState } from 'react';
import { useData } from '@/context/DataContext';
import { PageGuard } from '@/components/PageGuard';
import { PageHeading } from '@/components/PageHeading';
import { PublicationRow } from '@/components/PublicationRow';
import { Publication } from '@/lib/types';
import { getUniqueLabPublications } from '@/lib/publicationUtils';

const PAGE_SIZE = 30;
const CHART_YEARS = 8;
const isJournal = (pub: Publication) => pub.type === 'Journal';
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export default function PublicationsPage() {
  const { data } = useData();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedYear, setSelectedYear] = useState('All');
  const [selectedType, setSelectedType] = useState('All');
  const [limit, setLimit] = useState(PAGE_SIZE);

  // Papers shared by several lab members appear once.
  const papers = useMemo(
    () => getUniqueLabPublications(data.publications || []).sort((a, b) => Number(b.year || 0) - Number(a.year || 0)),
    [data.publications]
  );
  const years = useMemo(() => Array.from(new Set(papers.map((p) => p.year).filter(Boolean))).sort().reverse(), [papers]);
  const types = useMemo(() => Array.from(new Set(papers.map((p) => p.type).filter(Boolean))), [papers]);

  const chart = years.slice(0, CHART_YEARS).reverse().map((year) => {
    const inYear = papers.filter((p) => p.year === year);
    const journals = inYear.filter(isJournal).length;
    return { year, total: inYear.length, journals };
  });
  const dense = chart.some((c) => c.total > 12);

  const found = papers.filter((p) => {
    const q = searchTerm.toLowerCase().trim();
    return (
      (selectedYear === 'All' || p.year === selectedYear) &&
      (selectedType === 'All' || p.type === selectedType) &&
      (!q || `${p.title} ${p.authors} ${p.venue}`.toLowerCase().includes(q))
    );
  });
  const shown = found.slice(0, limit);
  const shownYears = Array.from(new Set(shown.map((p) => p.year || '')));

  const journals = papers.filter(isJournal).length;
  const filter = (change: () => void) => {
    change();
    setLimit(PAGE_SIZE);
  };

  return (
    <PageGuard pageKey="publications" title="Publications">
      <PageHeading title="Publications">
        {papers.length > 0 && (
          <p>
            {plural(papers.length, 'paper', 'papers')}
            {years.length > 1 && ` since ${years[years.length - 1]}`}: {journals} in journals and {papers.length - journals} at conferences and elsewhere.
          </p>
        )}
      </PageHeading>

      {chart.length > 1 && (
        <section className="section section-first">
          <div className="record">
            <div className={`record-years ${dense ? 'dense' : ''}`}>
              {chart.map(({ year, total, journals: inJournals }) => (
                <button
                  key={year}
                  type="button"
                  className="record-year"
                  aria-pressed={selectedYear === year}
                  aria-label={`${year}: ${plural(total, 'paper', 'papers')}, ${inJournals} in journals. Show only this year.`}
                  onClick={() => filter(() => setSelectedYear(selectedYear === year ? 'All' : year))}
                >
                  <strong>{total}</strong>
                  {Array.from({ length: total }, (_, i) => (
                    <span
                      key={i}
                      className={`block ${i >= total - inJournals ? 'journal' : ''}`}
                      style={{ animationDelay: `${(total - i) * (dense ? 20 : 60)}ms` }}
                    />
                  ))}
                  <span className="year">{year}</span>
                </button>
              ))}
            </div>
            <div className="record-key">
              <span><i className="journal" />Journal</span>
              <span><i />Conference and other</span>
            </div>
          </div>
        </section>
      )}

      <section className="section section-first">
        <div className="toolbar">
          <input
            className="input"
            type="search"
            aria-label="Search publications"
            placeholder="Search by title, author or venue"
            value={searchTerm}
            onChange={(e) => filter(() => setSearchTerm(e.target.value))}
          />
          <select className="select" aria-label="Year" value={selectedYear} onChange={(e) => filter(() => setSelectedYear(e.target.value))}>
            <option value="All">All years</option>
            {years.map((y) => <option key={y}>{y}</option>)}
          </select>
          <select className="select" aria-label="Type" value={selectedType} onChange={(e) => filter(() => setSelectedType(e.target.value))}>
            <option value="All">All types</option>
            {types.map((t) => <option key={t}>{t}</option>)}
          </select>
        </div>

        {shownYears.map((year) => (
          <div key={year} className="year-group">
            <h2>{year || 'Undated'}</h2>
            <ul className="rows">
              {shown.filter((p) => (p.year || '') === year).map((pub) => <PublicationRow key={pub.id} pub={pub} />)}
            </ul>
          </div>
        ))}
        {found.length === 0 && (
          <div className="empty-state">{papers.length ? 'No publications match your search.' : 'No publications have been added yet.'}</div>
        )}
        {found.length > limit && (
          <button type="button" className="button button-outline" onClick={() => setLimit(limit + PAGE_SIZE)}>
            Show more ({found.length - limit} left)
          </button>
        )}
      </section>
    </PageGuard>
  );
}
