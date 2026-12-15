'use client';

import React from 'react';
import { useData } from '@/context/DataContext';
import { PageGuard } from '@/components/PageGuard';
import { PageHeading } from '@/components/PageHeading';
import { ThemeIcon, iconFor } from '@/components/Brand';

// The research areas sit along a large circle that enters from the left. Sizes are in pixels.
const ROW = 280;
const NODE_Y = 140;
const REACH = 275; // how far the circle comes into the page

function arc(count: number) {
  const height = ROW * count;
  // Wide enough to leave the page at the top and bottom, however many areas there are.
  const radius = Math.max(700, height * 0.625);
  const cx = REACH - 63 - radius;
  const xAt = (y: number) => Math.round(cx + Math.sqrt(radius ** 2 - (y - height / 2) ** 2));
  return { radius, left: cx - radius, top: height / 2 - radius, xAt };
}

export default function ResearchPage() {
  const { data } = useData();
  const areas = data.research;
  const { radius, left, top, xAt } = arc(areas.length);

  return (
    <PageGuard pageKey="research" title="Research">
      <PageHeading title="Research">
        <p>How to make many small machines learn and work together, close to the people who use them.</p>
      </PageHeading>

      {areas.length === 0 ? (
        <section className="section section-first"><div className="empty-state">No research areas have been added yet.</div></section>
      ) : (
        <section className="research-orbit">
          <div className="research-stage">
            <div className="research-ring" style={{ left, top, width: radius * 2, height: radius * 2 }} />
            {areas.slice(1).map((area, i) => (
              <div key={area.id} className="research-dot" style={{ left: xAt(ROW * (i + 1)) - 1, top: ROW * (i + 1) }} />
            ))}
            {areas.map((area, i) => (
              <article
                key={area.id}
                id={area.id}
                className="research-row"
                style={{ '--indent': `${xAt(NODE_Y + ROW * i) + 92}px` } as React.CSSProperties}
              >
                <div className="research-node"><ThemeIcon name={iconFor(area, i)} size={52} /></div>
                <div className="research-body">
                  <h2>{area.title}</h2>
                  <p>{area.description}</p>
                  {area.tags?.length > 0 && <p className="note">{area.tags.join(', ')}</p>}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </PageGuard>
  );
}
