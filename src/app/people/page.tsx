'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useData } from '@/context/DataContext';
import { PageGuard } from '@/components/PageGuard';
import { PersonPublicationsModal } from '@/components/PersonPublicationsModal';
import { PersonCard } from '@/components/PersonCard';
import { PeopleOrbit } from '@/components/PeopleOrbit';
import { Person } from '@/lib/types';

const GROUP_ORDER = ['Faculty', 'Researchers', 'Project Staff', 'Students', 'Alumni'];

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
  const current = data.people.filter((p) => p.group !== 'Alumni');

  return (
    <PageGuard pageKey="people" title="People">
      <section className="hero">
        <div className="hero-text">
          <h1>People</h1>
          <p>The faculty, scholars, staff and students who do the work.</p>
        </div>
        {current.length > 0 && <PeopleOrbit people={current} />}
      </section>

      <section className="section">
        {data.people.length > 5 && (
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
        )}
        {groups.slice(1).map((group) => {
          const members = filteredPeople.filter((p) => p.group === group);
          return members.length > 0 && (
            <React.Fragment key={group}>
              <h2 className="people-group">{group}</h2>
              <div className={`people-grid ${group === 'Faculty' ? 'people-lead' : ''}`}>
                {members.map((person) => (
                  <PersonCard key={person.id} person={person} onShowPublications={() => setModalPerson(person)} />
                ))}
              </div>
            </React.Fragment>
          );
        })}
        {filteredPeople.length === 0 && (
          <div className="empty-state">{data.people.length ? 'No one matches your search.' : 'No people have been added yet.'}</div>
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
