'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useData } from '@/context/DataContext';
import { PageGuard } from '@/components/PageGuard';
import { PersonPublicationsModal } from '@/components/PersonPublicationsModal';
import { PageHeading } from '@/components/PageHeading';
import { PersonCard } from '@/components/PersonCard';
import { Portrait } from '@/components/Portrait';
import { between, pointOn, spread } from '@/components/Brand';
import { Person } from '@/lib/types';

const GROUP_ORDER = ['Faculty', 'Researchers', 'Project Staff', 'Students', 'Alumni'];

// A small lab fits on the orbit: the end angle and the portrait size for each number of people.
const ORBIT: Record<number, { from: number; size: number }> = {
  1: { from: 90, size: 19 },
  2: { from: 115, size: 19 },
  3: { from: 128, size: 19 },
  4: { from: 136, size: 16 },
  5: { from: 140, size: 13 }
};
const CX = 50;
const CY = 60;
const RADIUS = 48;

function PeopleOrbit({ people }: { people: Person[] }) {
  const { from, size } = ORBIT[people.length];
  const angles = spread(people.length, from, 180 - from);
  return (
    <div className="people-orbit" aria-hidden="true">
      <div className="people-stage">
        <div className="orbit-ring" style={{ left: `${CX - RADIUS}cqw`, top: `${CY - RADIUS}cqw`, width: `${RADIUS * 2}cqw`, height: `${RADIUS * 2}cqw` }} />
        {between(angles).map((angle) => {
          const { x, y } = pointOn(CX, CY, RADIUS, angle);
          return <div key={angle} className="orbit-dot" style={{ left: `${x - 0.55}cqw`, top: `${y - 0.55}cqw` }} />;
        })}
        {people.map((person, i) => {
          const { x, y } = pointOn(CX, CY, RADIUS, angles[i]);
          return (
            <Portrait
              key={person.id}
              src={person.image}
              name={person.name}
              style={{ left: `${x - size / 2}cqw`, top: `${y - size / 2}cqw`, width: `${size}cqw`, height: `${size}cqw` }}
            />
          );
        })}
      </div>
    </div>
  );
}

export default function PeoplePage() {
  const { data } = useData();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedGroup, setSelectedGroup] = useState('All');
  const [modalPerson, setModalPerson] = useState<Person | null>(null);

  const groups = useMemo(() => {
    const order = (group: string) => (GROUP_ORDER.indexOf(group) + 1) || GROUP_ORDER.length;
    return ['All', ...Array.from(new Set(data.people.map((p) => p.group))).sort((a, b) => order(a) - order(b))];
  }, [data.people]);

  const filteredPeople = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return data.people.filter((p) => {
      const matchesGroup = selectedGroup === 'All' || p.group === selectedGroup;
      const matchesQuery = !q || `${p.name} ${p.role} ${p.interests} ${p.linkedin || ''}`.toLowerCase().includes(q);
      return matchesGroup && matchesQuery;
    });
  }, [data.people, searchTerm, selectedGroup]);

  const getPersonPublications = (person: Person) => {
    const lastName = (person.name || '').trim().split(/\s+/).pop()?.toLowerCase();
    return (data.publications || []).filter((pub) => {
      if (pub.personId) {
        return pub.personId === person.id;
      }
      return !!(lastName && lastName.length >= 2 && pub.authors?.toLowerCase().includes(lastName));
    });
  };

  const recruiting = data.settings.activePages?.recruitment;
  const onOrbit = data.people.length > 0 && data.people.length <= 5;
  const card = (person: Person) => (
    <PersonCard key={person.id} person={person} onShowPublications={() => setModalPerson(person)} />
  );

  return (
    <PageGuard pageKey="people" title="People">
      <PageHeading title="People">
        <p>The faculty, scholars, staff and students who do the work.</p>
      </PageHeading>

      {onOrbit && <PeopleOrbit people={data.people} />}

      <section className="section section-first">
        {onOrbit ? (
          <div className="people-grid with-orbit" style={{ '--count': data.people.length } as React.CSSProperties}>
            {data.people.map(card)}
          </div>
        ) : (
          <>
            <div className="toolbar">
              <input
                className="input"
                type="search"
                aria-label="Search people"
                placeholder="Search by name or interest"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <select className="select" aria-label="Group" value={selectedGroup} onChange={(e) => setSelectedGroup(e.target.value)}>
                {groups.map((g) => <option key={g} value={g}>{g === 'All' ? 'Everyone' : g}</option>)}
              </select>
            </div>
            {groups.slice(1).map((group) => {
              const members = filteredPeople.filter((p) => p.group === group);
              return members.length > 0 && (
                <React.Fragment key={group}>
                  <h2 className="people-group">{group}</h2>
                  <div className="people-grid">{members.map(card)}</div>
                </React.Fragment>
              );
            })}
            {filteredPeople.length === 0 && (
              <div className="empty-state">{data.people.length ? 'No one matches your search.' : 'No people have been added yet.'}</div>
            )}
          </>
        )}
      </section>

      {recruiting && (
        <section className="section section-first">
          <div className="callout">
            <div>
              <h2>Join the lab</h2>
              <p>See the research posts we are recruiting for and how to apply.</p>
            </div>
            <Link className="button" href="/recruitment">See the openings</Link>
          </div>
        </section>
      )}

      {modalPerson && (
        <PersonPublicationsModal
          isOpen={!!modalPerson}
          onClose={() => setModalPerson(null)}
          personName={modalPerson.name}
          publications={getPersonPublications(modalPerson)}
        />
      )}
    </PageGuard>
  );
}
