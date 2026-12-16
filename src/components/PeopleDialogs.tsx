'use client';

import React, { useState } from 'react';
import { AdminIcon, AdminIconName } from '@/components/AdminIcon';
import { AdminModal } from '@/components/AdminModal';
import { Avatar, papersOf } from '@/components/CollectionTable';
import { PulseLoader, Spinner } from '@/components/Loading';
import { useData } from '@/context/DataContext';
import { Person } from '@/lib/types';

/** Sets the order of the People page, by dragging with a mouse or with the buttons, which also work by touch. */
export function ReorderPeople({ onClose }: { onClose: () => void }) {
  const { data, moveItem, reorderItems } = useData();
  const [dragged, setDragged] = useState<number | null>(null);
  const people = data.people || [];

  const moveTo = (from: number, to: number) => {
    const list = [...people];
    const [person] = list.splice(from, 1);
    list.splice(to, 0, person);
    reorderItems('people', list);
  };

  return (
    <AdminModal title="Reorder People" note="This is the order of the public People page. Use the arrows, or drag with a mouse." onClose={onClose}>
      <ol className="reorder-list">
        {people.map((person, index) => {
          const isFirst = index === 0;
          const isLast = index === people.length - 1;
          const buttons: { icon: AdminIconName; label: string; disabled: boolean; move: () => void }[] = [
            { icon: 'top', label: 'to the top', disabled: isFirst, move: () => moveTo(index, 0) },
            { icon: 'up', label: 'up', disabled: isFirst, move: () => moveItem('people', person.id, 'up') },
            { icon: 'down', label: 'down', disabled: isLast, move: () => moveItem('people', person.id, 'down') },
            { icon: 'bottom', label: 'to the bottom', disabled: isLast, move: () => moveTo(index, people.length - 1) }
          ];
          return (
            <li
              key={person.id}
              className={dragged === index ? 'dragging' : ''}
              draggable
              onDragStart={() => setDragged(index)}
              onDragEnd={() => setDragged(null)}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (dragged !== null && dragged !== index) moveTo(dragged, index);
                setDragged(null);
              }}
            >
              <span className="reorder-number">{index + 1}</span>
              <Avatar name={person.name} image={person.image} />
              <div className="reorder-name">
                <strong>{person.name}</strong>
                <small>{person.role}, {person.group}{person.hidden ? ', hidden' : ''}</small>
              </div>
              <div className="reorder-buttons">
                {buttons.map(({ icon, label, disabled, move }) => (
                  <button key={icon} type="button" aria-label={`Move ${person.name} ${label}`} title={`Move ${label}`} disabled={disabled} onClick={move}>
                    <AdminIcon name={icon} />
                  </button>
                ))}
              </div>
            </li>
          );
        })}
      </ol>
      <div className="modal-actions">
        <button className="button" onClick={onClose}>Done</button>
      </div>
    </AdminModal>
  );
}

interface CuratePapersProps {
  person: Person;
  syncingPersonId: string | null;
  onSync: (person: Person) => void;
  onClose: () => void;
}

/** Chooses which of one person's papers are on the public Publications page. */
export function CuratePapers({ person, syncingPersonId, onSync, onClose }: CuratePapersProps) {
  const { data, updateItem } = useData();
  const papers = papersOf(person, data);
  const isSyncing = syncingPersonId === person.id;

  return (
    <AdminModal title={person.name} note="Choose which of their papers are shown on the Publications page." onClose={onClose}>
      <button className="button button-small button-outline" disabled={!!syncingPersonId} onClick={() => onSync(person)}>
        {isSyncing ? <><Spinner /> Syncing…</> : <><AdminIcon name="sync" size={16} /> Sync from Google Scholar</>}
      </button>
      {papers.length === 0 ? (
        isSyncing ? (
          <PulseLoader label="Fetching papers from Google Scholar…" />
        ) : (
          <div className="empty-state paper-list">No papers yet. Sync from Google Scholar to fetch them.</div>
        )
      ) : (
        <ul className="paper-list">
          {papers.map((pub) => (
            <li key={pub.id}>
              <div>
                <strong>{pub.title}</strong>
                <small>{pub.authors}</small>
                <small>{[pub.type, pub.venue, pub.year].filter(Boolean).join(', ')}</small>
              </div>
              <button
                className={`relevance-toggle ${pub.isLabRelevant ? 'on' : ''}`}
                aria-pressed={!!pub.isLabRelevant}
                aria-label={`Lab relevant: ${pub.title}`}
                onClick={() => updateItem('publications', pub.id, { isLabRelevant: !pub.isLabRelevant })}
              >
                <AdminIcon name={pub.isLabRelevant ? 'check' : 'add'} size={16} />
                {pub.isLabRelevant ? 'Lab relevant' : 'Mark relevant'}
              </button>
            </li>
          ))}
        </ul>
      )}
    </AdminModal>
  );
}
