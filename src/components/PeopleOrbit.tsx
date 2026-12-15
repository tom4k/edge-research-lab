import React from 'react';
import { Person } from '@/lib/types';
import { pointOn } from '@/components/Brand';
import { MotionToggle } from '@/components/MotionToggle';
import { Portrait } from '@/components/Portrait';
import { SpinningGlobe } from '@/components/SpinningGlobe';

interface Ring {
  people: Person[];
  radius: number;
  size: number;
}

/** Up to five people share one ring. A bigger lab has faculty inside and everyone else outside. */
function rings(people: Person[]): { globe: number; rings: Ring[] } {
  const faculty = people.filter((p) => p.group === 'Faculty');
  const others = people.filter((p) => p.group !== 'Faculty');
  // Portraits get smaller as a ring fills up, so they never touch.
  const ring = (list: Person[], radius: number, largest: number): Ring => ({
    people: list,
    radius,
    size: Math.min(largest, ((2 * Math.PI * radius) / Math.max(list.length, 1)) * 0.75)
  });

  if (people.length <= 5 || !faculty.length || !others.length) {
    return people.length <= 8
      ? { globe: 38, rings: [ring(people, 37, 21)] }
      : { globe: 52, rings: [ring(people, 41, 15)] };
  }
  return { globe: 24, rings: [ring(faculty, 23, 15), ring(others, 41.5, 14)] };
}

/** A picture of the whole lab. The cards below hold the same people as text, so this is hidden from screen readers. */
export function PeopleOrbit({ people }: { people: Person[] }) {
  const { globe, rings: list } = rings(people);
  return (
    <div className="people-orbit">
      <div className="people-stage" aria-hidden="true">
        <div style={{ position: 'absolute', inset: `${50 - globe / 2}cqw` }}>
          <SpinningGlobe alt="" className="people-globe" />
        </div>
        {list.map(({ people: members, radius, size }, r) => (
          <div key={radius} className={`people-ring ${r % 2 ? 'reverse' : ''}`}>
            <div className="orbit-ring" style={{ inset: `${50 - radius}cqw` }} />
            {members.map((person, i) => {
              const { x, y } = pointOn(50, 50, radius, 90 - (i * 360) / members.length);
              return (
                <a
                  key={person.id}
                  href={`#${person.id}`}
                  tabIndex={-1}
                  className="people-ring-item"
                  style={{ left: `${x - size / 2}cqw`, top: `${y - size / 2}cqw`, width: `${size}cqw`, height: `${size}cqw` }}
                >
                  <Portrait src={person.image} name={person.name} />
                  <span>{person.name}</span>
                </a>
              );
            })}
          </div>
        ))}
      </div>
      <MotionToggle />
    </div>
  );
}
