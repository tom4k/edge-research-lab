'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import { BusyButton, PulseLoader } from '@/components/Loading';
import { GalleryFields, PatentFields, ProjectFields, readItemForm } from '@/components/ItemFields';
import { PersonImageUploadField } from '@/components/PersonImageUploadField';
import { ROLE_LABELS } from '@/lib/roles';
import { Person } from '@/lib/types';

const SECTIONS = {
  profile: 'My Profile',
  publications: 'My Publications',
  projects: 'My Projects',
  patents: 'My Patents',
  gallery: 'Gallery'
};
type Section = keyof typeof SECTIONS;

const ADD_LABELS = { projects: 'Project', patents: 'Patent', gallery: 'Photo' };
type AddableSection = keyof typeof ADD_LABELS;

const canAdd = (section: Section): section is AddableSection => section in ADD_LABELS;

async function send(url: string, method: string, body: unknown) {
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const result = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(result.error || 'Something went wrong. Please try again.');
}

/** The console of a Lab Member. The server enforces the same limits, so hiding things here is only for clarity. */
export function MemberDashboard() {
  const { user, logout } = useAuth();
  const { data, reloadContent } = useData();
  const { toast } = useToast();
  const [section, setSection] = useState<Section>('profile');
  const [isAdding, setIsAdding] = useState(false);
  // The action under way: 'profile', 'item', 'sync' or 'logout'.
  const [busy, setBusy] = useState<string | null>(null);
  const [isPhotoUploading, setIsPhotoUploading] = useState(false);

  const person = data.people.find((p) => p.id === user?.personId);

  const run = async (key: string, done: string, action: () => Promise<void>) => {
    setBusy(key);
    try {
      await action();
      await reloadContent();
      toast(done);
      return true;
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not reach the server');
      return false;
    } finally {
      setBusy(null);
    }
  };

  const saveProfile = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const profile = readItemForm(e.currentTarget, 'people');
    run('profile', 'Profile saved', () => send('/api/member/profile', 'PUT', profile));
  };

  const addItem = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const item = readItemForm(e.currentTarget, section);
    if (await run('item', 'Added to the website', () => send('/api/member/items', 'POST', { collection: section, item }))) {
      setIsAdding(false);
    }
  };

  if (!user) return null;

  return (
    <div className="page admin-shell">
      <aside className="admin-sidebar">
        <Link href="/" style={{ textDecoration: 'none', display: 'block', marginBottom: '16px' }} title="Visit Website">
          <img src="/brand/word-reverse.svg" alt="PULSE" style={{ width: '150px', display: 'block' }} />
        </Link>
        <div className="admin-user-profile">
          <strong>{user.name}</strong>
          <span className={`role-badge ${user.role}`}>{ROLE_LABELS[user.role]}</span>
        </div>
        <nav className="admin-nav">
          {person &&
            (Object.keys(SECTIONS) as Section[]).map((key) => (
              <button key={key} className={section === key ? 'active' : ''} onClick={() => setSection(key)}>
                {SECTIONS[key]}
              </button>
            ))}
          <BusyButton
            className=""
            busy={busy === 'logout'}
            busyLabel="Signing out…"
            onClick={async () => {
              setBusy('logout');
              await logout();
              setBusy(null);
            }}
            style={{ marginTop: '16px', color: 'var(--danger)' }}
          >
            Sign out
          </BusyButton>
        </nav>
      </aside>

      <section className="admin-content">
        {!person ? (
          <div className="admin-panel">
            <h1>Your profile is not linked yet</h1>
            <p>Please ask a Super Admin to link your login to your entry on the People page, then sign in again.</p>
          </div>
        ) : (
          <>
            <div className="admin-topbar">
              <div>
                <span className="eyebrow">Lab Member</span>
                <h1>{SECTIONS[section]}</h1>
              </div>
              {canAdd(section) && (
                <button className="button" onClick={() => setIsAdding(true)}>
                  + Add {ADD_LABELS[section]}
                </button>
              )}
              {section === 'publications' && (
                <BusyButton
                  busy={busy === 'sync'}
                  busyLabel="Syncing…"
                  disabled={!person.scholarUrl}
                  onClick={() => run('sync', 'Publications synced from Google Scholar', () => send('/api/publications/fetch', 'POST', {}))}
                >
                  Sync from Google Scholar
                </BusyButton>
              )}
            </div>

            {section === 'profile' && (
              // The key fills the form again once the saved profile has loaded.
              <form key={JSON.stringify(person)} className="admin-panel admin-form" onSubmit={saveProfile}>
                <div className="field"><label htmlFor="my-name">Full Name</label><input className="input" id="my-name" name="name" defaultValue={person.name} required /></div>
                <div className="field"><label htmlFor="my-email">Email Address</label><input className="input" id="my-email" name="email" type="email" defaultValue={person.email} required /></div>
                <p className="span-2" style={{ margin: 0, color: 'var(--muted)' }}>
                  {person.role}, {person.group}. Ask an admin to change your designation or group.
                </p>
                <div className="field span-2">
                  <label htmlFor="my-scholar">Google Scholar Profile URL</label>
                  <input className="input" id="my-scholar" name="scholarUrl" type="url" placeholder="https://scholar.google.com/citations?user=..." defaultValue={person.scholarUrl} />
                </div>
                <div className="field span-2">
                  <label htmlFor="my-linkedin">LinkedIn Handle or URL (Optional)</label>
                  <input className="input" id="my-linkedin" name="linkedin" defaultValue={person.linkedin} />
                </div>
                <div className="field span-2"><label htmlFor="my-interests">Research Interests</label><input className="input" id="my-interests" name="interests" defaultValue={person.interests} /></div>
                <PersonImageUploadField onUploadingChange={setIsPhotoUploading} initialUrl={person.image} name={person.name} />
                <div className="span-2">
                  <BusyButton
                    type="submit"
                    busy={isPhotoUploading || busy === 'profile'}
                    busyLabel={isPhotoUploading ? 'Waiting for the photo…' : 'Saving…'}
                  >
                    Save Profile
                  </BusyButton>
                </div>
              </form>
            )}

            {section === 'publications' && <MyPublications person={person} isSyncing={busy === 'sync'} />}
            {canAdd(section) && <MyItems section={section} person={person} />}
          </>
        )}
      </section>

      {isAdding && person && canAdd(section) && (
        <div className="modal-backdrop" onClick={() => setIsAdding(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Add {ADD_LABELS[section]}</h2>
              <button className="icon-button" aria-label="Close" onClick={() => setIsAdding(false)}>×</button>
            </div>
            <p style={{ color: 'var(--muted)' }}>This appears on the website as soon as you save. Only an admin can change or remove it afterwards.</p>
            <form className="admin-form" style={{ marginTop: '20px' }} onSubmit={addItem}>
              {section === 'projects' && <ProjectFields item={{ lead: person.name }} people={data.people} />}
              {section === 'patents' && <PatentFields item={{ inventors: person.name }} />}
              {section === 'gallery' && <GalleryFields onUploadingChange={setIsPhotoUploading} />}
              <div className="span-2">
                <BusyButton
                  type="submit"
                  busy={isPhotoUploading || busy === 'item'}
                  busyLabel={isPhotoUploading ? 'Waiting for the photo…' : 'Saving…'}
                >
                  Save {ADD_LABELS[section]}
                </BusyButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function MyPublications({ person, isSyncing }: { person: Person; isSyncing: boolean }) {
  const { data } = useData();
  const mine = data.publications
    .filter((pub) => pub.personId === person.id)
    .sort((a, b) => b.year.localeCompare(a.year) || a.title.localeCompare(b.title));

  if (isSyncing && mine.length === 0) return <PulseLoader label="Fetching papers from Google Scholar…" />;
  return (
    <>
      <p style={{ margin: '0 0 20px', color: 'var(--muted)' }}>
        {person.scholarUrl
          ? 'Papers come from your Google Scholar profile. An admin chooses which ones appear on the Publications page.'
          : 'Add your Google Scholar profile under My Profile to sync your papers.'}
      </p>
      {mine.length === 0 ? (
        <div className="empty-state">No publications yet.</div>
      ) : (
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead><tr><th>Publication</th><th>Venue & Year</th><th>On Publications page</th></tr></thead>
            <tbody>
              {mine.map((pub) => (
                <tr key={pub.id}>
                  <td><strong style={{ display: 'block' }}>{pub.title}</strong><small style={{ color: 'var(--muted)' }}>{pub.authors}</small></td>
                  <td>{[pub.venue, !pub.venue.includes(pub.year) && pub.year].filter(Boolean).join(', ')}</td>
                  <td>{pub.isLabRelevant ? 'Yes' : 'No'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** What the member added, plus projects they lead and patents that name them, whoever entered those. */
function MyItems({ section, person }: { section: AddableSection; person: Person }) {
  const { data } = useData();

  if (section === 'gallery') {
    const photos = (data.gallery ?? []).filter((photo) => photo.personId === person.id);
    if (photos.length === 0) return <div className="empty-state">You have not added any photos yet.</div>;
    return (
      <div className="grid grid-3">
        {photos.map((photo) => (
          <figure key={photo.id} className="card" style={{ margin: 0 }}>
            <img src={photo.imageUrl} alt={photo.caption || 'Gallery photo'} style={{ width: '100%', aspectRatio: '16 / 10', objectFit: 'cover', borderRadius: '8px' }} />
            <figcaption style={{ marginTop: '8px' }}>{[photo.caption, photo.date].filter(Boolean).join(', ') || 'No caption'}</figcaption>
          </figure>
        ))}
      </div>
    );
  }

  const rows =
    section === 'projects'
      ? data.projects
          .filter((p) => p.personId === person.id || sameName(p.lead, person.name))
          .map((p) => ({ id: p.id, title: p.title, detail: `Led by ${p.lead}`, status: p.status, years: `${p.start}–${p.end}` }))
      : data.patents
          .filter((p) => p.personId === person.id || p.inventors.split(',').some((name) => sameName(name, person.name)))
          .map((p) => ({ id: p.id, title: p.title, detail: `${p.patentNumber}, ${p.inventors}`, status: p.status, years: p.year }));

  if (rows.length === 0) return <div className="empty-state">No {section} yet.</div>;
  return (
    <div className="admin-table-wrapper">
      <table className="admin-table">
        <thead><tr><th>{ADD_LABELS[section]}</th><th>Status</th><th>{section === 'projects' ? 'Years' : 'Year'}</th></tr></thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <td><strong style={{ display: 'block' }}>{row.title}</strong><small style={{ color: 'var(--muted)' }}>{row.detail}</small></td>
              <td>{row.status}</td>
              <td>{row.years}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
