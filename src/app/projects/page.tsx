'use client';

import React from 'react';
import { useData } from '@/context/DataContext';
import { PageGuard } from '@/components/PageGuard';
import { PageHeading } from '@/components/PageHeading';
import { projectYears } from '@/components/ProjectCard';
import { latestFirst } from '@/lib/projects';
import { Project } from '@/lib/types';

const yearOf = (text?: string) => Number(text?.match(/\b\d{4}\b/)?.[0]) || null;

function Timeline({ projects }: { projects: Project[] }) {
  const bars = projects
    .map((project) => ({ project, start: yearOf(project.start), end: yearOf(project.end) }))
    .filter((b): b is { project: Project; start: number; end: number | null } => b.start !== null)
    .map((b) => ({ ...b, end: Math.max(b.start, b.end ?? b.start) + 1 }))
    .sort((a, b) => a.start - b.start);
  if (bars.length < 2) return null;

  const first = bars[0].start;
  const last = Math.max(...bars.map((b) => b.end));
  const at = (year: number) => `${((year - first) / (last - first)) * 100}%`;
  const step = Math.ceil((last - first) / 10);

  return (
    <section className="section section-first timeline-section">
      <div className="timeline">
        {Array.from({ length: Math.ceil((last - first) / step) }, (_, i) => first + i * step).map((year) => (
          <span key={year} className="timeline-year" style={{ left: at(year) }}>{year}</span>
        ))}
        {bars.map(({ project, start, end }) => (
          <a
            key={project.id}
            href={`#${project.id}`}
            title={project.title}
            className={`timeline-bar ${project.status === 'Completed' ? 'completed' : ''}`}
            style={{ marginLeft: at(start), width: `${((end - start) / (last - first)) * 100}%` }}
          >
            {project.title}
          </a>
        ))}
      </div>
    </section>
  );
}

export default function ProjectsPage() {
  const { data } = useData();

  return (
    <PageGuard pageKey="projects" title="Projects">
      <PageHeading title="Projects">
        <p>What we are building now, what we have finished, and who to ask about it.</p>
      </PageHeading>

      <Timeline projects={data.projects} />

      <section className="section section-first">
        {latestFirst(data.projects).map((project) => (
          <article key={project.id} id={project.id} className="project-detail">
            <div>
              <h2>{project.title}</h2>
              {project.summary && <p>{project.summary}</p>}
              {project.tags?.length > 0 && <p className="note">{project.tags.join(', ')}</p>}
            </div>
            <dl className="facts">
              <dt>Status</dt><dd>{project.status}</dd>
              <dt>Years</dt><dd>{projectYears(project)}</dd>
              {project.lead && <><dt>Led by</dt><dd>{project.lead}</dd></>}
              {project.funding && <><dt>Funding</dt><dd>{project.funding}</dd></>}
              {project.fundingAmount && <><dt>Amount</dt><dd>{project.fundingAmount}</dd></>}
            </dl>
          </article>
        ))}
        {data.projects.length === 0 && <div className="empty-state">No projects have been added yet.</div>}
      </section>
    </PageGuard>
  );
}
