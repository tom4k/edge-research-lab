import React from 'react';
import Link from 'next/link';
import { ResearchArea } from '@/lib/types';
import { Globe, ThemeIcon, between, iconFor, pointOn, spread } from '@/components/Brand';

const MAX_NODES = 5;

// All sizes are in cqw, so the picture keeps its proportions at every width.
const CX = 50;
const CY = 38.5;
const RADIUS = 31;

export function OrbitHero({ areas, linked }: { areas: ResearchArea[]; linked: boolean }) {
  const shown = areas.slice(0, MAX_NODES);
  const angles = spread(shown.length, shown.length === 2 ? 130 : 150, shown.length === 2 ? 50 : 30);

  // There is little room between the top of the ring and the globe, so that label has no second line.
  const isTop = (angle: number) => Math.abs(angle - 90) < 12;

  const labelStyle = (angle: number, x: number, y: number): React.CSSProperties => {
    if (isTop(angle)) return { left: `${x - 9}cqw`, top: `${y + 4.2}cqw`, width: '18cqw', textAlign: 'center' };
    const high = Math.abs(angle - 90) < 45;
    const top = `${y - (high ? 6.6 : 2.2)}cqw`;
    return angle > 90
      ? { right: `${100 - x + 4.8}cqw`, top, textAlign: 'right', width: high ? '19cqw' : '13cqw' }
      : { left: `${x + 4.8}cqw`, top, width: high ? '19cqw' : '13cqw' };
  };

  return (
    <div className="orbit">
      <div className="orbit-stage">
        <div className="orbit-ring" style={{ left: `${CX - RADIUS}cqw`, top: `${CY - RADIUS}cqw`, width: `${RADIUS * 2}cqw`, height: `${RADIUS * 2}cqw` }} />
        {between(angles).map((angle) => {
          const { x, y } = pointOn(CX, CY, RADIUS, angle);
          return <div key={angle} className="orbit-dot" style={{ left: `${x - 0.55}cqw`, top: `${y - 0.55}cqw` }} />;
        })}
        <Globe alt="Globe centred on India" className="orbit-globe" />
        {shown.map((area, i) => {
          const { x, y } = pointOn(CX, CY, RADIUS, angles[i]);
          const label = (
            <>
              <strong>{area.title}</strong>
              {!isTop(angles[i]) && area.tags?.length > 0 && <span>{area.tags.slice(0, 3).join(', ')}</span>}
            </>
          );
          return (
            <React.Fragment key={area.id}>
              <div className="orbit-node" style={{ left: `${x - 3.1}cqw`, top: `${y - 3.1}cqw` }}>
                <ThemeIcon name={iconFor(area, i)} />
              </div>
              {linked ? (
                <Link className="orbit-label" href={`/research#${area.id}`} style={labelStyle(angles[i], x, y)}>{label}</Link>
              ) : (
                <div className="orbit-label" style={labelStyle(angles[i], x, y)}>{label}</div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
