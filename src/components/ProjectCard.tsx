import React from 'react';
import { Project } from '@/lib/types';

export const projectYears = (project: Project) => [project.start, project.end].filter(Boolean).join('–');

export function ProjectCard({ project }: { project: Project }) {
  return (
    <article className="project-card">
      <div className="project-card-top">
        <span>{project.status}</span>
        <span className="years">{projectYears(project)}</span>
      </div>
      <h3>{project.title}</h3>
      {project.summary && <p>{project.summary}</p>}
      {project.lead && <p className="lead">Led by {project.lead}</p>}
    </article>
  );
}
