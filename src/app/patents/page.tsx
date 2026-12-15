'use client';

import React, { useMemo, useState } from 'react';
import { useData } from '@/context/DataContext';
import { PageGuard } from '@/components/PageGuard';
import { PageHeading } from '@/components/PageHeading';

export default function PatentsPage() {
  const { data } = useData();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const patents = useMemo(() => [...(data.patents || [])].sort((a, b) => Number(b.year || 0) - Number(a.year || 0)), [data.patents]);
  const statuses = Array.from(new Set(patents.map((p) => p.status)));

  const q = searchTerm.toLowerCase().trim();
  const found = patents.filter(
    (p) =>
      (statusFilter === 'All' || p.status === statusFilter) &&
      (!q || `${p.title} ${p.inventors} ${p.patentNumber} ${p.jurisdiction} ${p.summary || ''}`.toLowerCase().includes(q))
  );
  const years = Array.from(new Set(found.map((p) => p.year || '')));

  return (
    <PageGuard pageKey="patents" title="Patents">
      <PageHeading title="Patents">
        <p>Inventions from the lab that have been filed, published or granted.</p>
      </PageHeading>

      <section className="section section-first">
        {patents.length > 0 && (
          <div className="toolbar">
            <input
              type="search"
              className="input"
              aria-label="Search patents"
              placeholder="Search by title, inventor or patent number"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <select className="select" aria-label="Status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="All">Any status</option>
              {statuses.map((status) => <option key={status}>{status}</option>)}
            </select>
          </div>
        )}

        {years.map((year) => (
          <div key={year} className="year-group">
            <h2>{year || 'Undated'}</h2>
            <ul className="rows">
              {found.filter((p) => (p.year || '') === year).map((patent) => (
                <li key={patent.id}>
                  <div className="project-detail" style={{ border: 0, padding: 0 }}>
                    <div>
                      <h3>{patent.title}</h3>
                      <p>{patent.inventors}</p>
                      {patent.summary && <p>{patent.summary}</p>}
                      {/^https?:\/\//.test(patent.url || '') && (
                        <a className="link" href={patent.url} target="_blank" rel="noopener noreferrer" aria-label={`View patent: ${patent.title}`}>
                          View patent
                        </a>
                      )}
                    </div>
                    <dl className="facts">
                      <dt>Status</dt><dd>{patent.status}</dd>
                      {patent.patentNumber && <><dt>Number</dt><dd>{patent.patentNumber}</dd></>}
                      {patent.jurisdiction && <><dt>Office</dt><dd>{patent.jurisdiction}</dd></>}
                    </dl>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
        {found.length === 0 && (
          <div className="empty-state">{patents.length ? 'No patents match your search.' : 'No patents have been added yet.'}</div>
        )}
      </section>
    </PageGuard>
  );
}
