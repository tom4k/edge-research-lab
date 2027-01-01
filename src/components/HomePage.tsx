'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { useData } from '@/context/DataContext';
import { ThemeIcon, iconFor } from '@/components/Brand';
import { NewsSection } from '@/components/NewsFeed';
import { OrbitHero } from '@/components/OrbitHero';
import { PersonCard } from '@/components/PersonCard';
import { ProjectCard } from '@/components/ProjectCard';
import { latestFirst } from '@/lib/projects';
import { PublicationRow } from '@/components/PublicationRow';
import { compareGroups, visiblePeople } from '@/lib/people';
import { getUniqueLabPublications } from '@/lib/publicationUtils';

export function HomePage() {
  const { data } = useData();
  const s = data.settings;
  const active = s.activePages;

  const recentPapers = useMemo(
    () =>
      getUniqueLabPublications(data.publications || [])
        .sort((a, b) => Number(b.year || 0) - Number(a.year || 0))
        .slice(0, 4),
    [data.publications]
  );
  const projects = active?.projects ? latestFirst(data.projects).slice(0, 4) : [];
  // Sorting keeps the CMS order within each group.
  const people = active?.people
    ? visiblePeople(data.people).filter((p) => p.group !== 'Alumni').sort((a, b) => compareGroups(a.group, b.group)).slice(0, 4)
    : [];

  const firstLink = active?.research
    ? { href: '/research', label: 'See our research' }
    : active?.publications
      ? { href: '/publications', label: 'See our publications' }
      : null;

  return (
    <>
      <section className="hero">
        <div className="hero-text">
          <h1>{s.heroTitle}</h1>
          <p>{s.heroDescription}</p>
          {firstLink && <Link className="button" href={firstLink.href}>{firstLink.label}</Link>}
        </div>
        <OrbitHero areas={data.research} linked={!!active?.research} />
      </section>

      {active?.news && <NewsSection data={data} />}

      {data.research.length > 0 && (
        <section className="section">
          <div className="section-heading">
            <h2>What we work on</h2>
          </div>
          <div className="theme-grid">
            {data.research.map((area, i) => (
              <article key={area.id} className="theme-item">
                <ThemeIcon name={iconFor(area, i)} />
                <h3>{area.title}</h3>
                <p>{area.description}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* The news section already lists recent papers. */}
      {!active?.news && active?.publications && recentPapers.length > 0 && (
        <section className="section section-raised">
          <div className="section-heading">
            <h2>Recent papers</h2>
            <Link className="link" href="/publications">All publications</Link>
          </div>
          <ul className="rows">
            {recentPapers.map((pub) => <PublicationRow key={pub.id} pub={pub} showYear />)}
          </ul>
        </section>
      )}

      {projects.length > 0 && (
        <section className="section">
          <div className="section-heading">
            <h2>Projects</h2>
            <Link className="link" href="/projects">All projects</Link>
          </div>
          <div className="project-cards">
            {projects.map((project) => <ProjectCard key={project.id} project={project} />)}
          </div>
        </section>
      )}

      {people.length > 0 && (
        <section className={`section ${projects.length > 0 ? 'section-first' : ''}`}>
          <div className="section-heading">
            <h2>People</h2>
            <Link className="link" href="/people">Everyone in the lab</Link>
          </div>
          <div className="people-grid people-brief">
            {people.map((person) => <PersonCard key={person.id} person={person} brief />)}
          </div>
        </section>
      )}
    </>
  );
}
