import React from 'react';
import Link from 'next/link';
import { ResearchArea } from '@/lib/types';
import { ThemeIcon, between, iconFor, pointOn, spread } from '@/components/Brand';
import { MotionToggle } from '@/components/MotionToggle';
import { SpinningGlobe } from '@/components/SpinningGlobe';

const MAX_NODES = 5;

// All sizes are in cqw, so the picture keeps its proportions at every width. Keep the
// stage height (78cqw), the globe and LAP in step with the .orbit styles in globals.css.
const CX = 50;
const CY = 44;
const RADIUS = 31;
const NODE = 4.6;
const LAP = 12; // seconds for the pulse to go round once

/** When the pulse, which starts at the top and goes clockwise, reaches an angle. */
const beatDelay = (angle: number) => ({ animationDelay: `${(((90 - angle + 360) % 360) / 360) * LAP - LAP}s` });

export function OrbitHero({ areas, linked }: { areas: ResearchArea[]; linked: boolean }) {
  const shown = areas.slice(0, MAX_NODES);
  const angles = spread(shown.length, shown.length === 2 ? 130 : 155, shown.length === 2 ? 50 : 25);

  const isTop = (angle: number) => Math.abs(angle - 90) < 12;

  const labelStyle = (angle: number, x: number, y: number): React.CSSProperties => {
    if (isTop(angle)) return { left: `${x - 15}cqw`, bottom: `${78 - y + NODE + 1.2}cqw`, width: '30cqw', textAlign: 'center' };
    const high = Math.abs(angle - 90) < 45;
    const top = `${y - (high ? 6 : 3)}cqw`;
    return angle > 90
      ? { right: `${100 - x + NODE + 1.6}cqw`, top, textAlign: 'right', width: high ? '28cqw' : '16cqw' }
      : { left: `${x + NODE + 1.6}cqw`, top, width: high ? '28cqw' : '16cqw' };
  };

  return (
    <div className="orbit">
      <div className="orbit-stage">
        <svg className="orbit-track" viewBox="0 0 100 78" aria-hidden="true">
          <circle className="track" cx={CX} cy={CY} r={RADIUS} pathLength={100} />
          <circle className="runner" cx={CX} cy={CY} r={RADIUS} pathLength={100} />
        </svg>
        {[...between(angles), 225, 270, 315].map((angle) => {
          const { x, y } = pointOn(CX, CY, RADIUS, angle);
          return <div key={angle} className="orbit-dot" style={{ left: `${x - 0.7}cqw`, top: `${y - 0.7}cqw`, ...beatDelay(angle) }} />;
        })}
        <SpinningGlobe alt="Turning globe, with Kottayam marked" className="orbit-globe" />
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
              <div className="orbit-node" style={{ left: `${x - NODE}cqw`, top: `${y - NODE}cqw`, ...beatDelay(angles[i]) }}>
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
      <MotionToggle />
    </div>
  );
}
