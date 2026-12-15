'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import { BusyButton, PulseLoader } from '@/components/Loading';
import { DesignationFields, GalleryFields, PatentFields, ProjectFields, readItemForm } from '@/components/ItemFields';
import { PersonImageUploadField } from '@/components/PersonImageUploadField';
import { ROLE_LABELS } from '@/lib/roles';
import { GalleryItem, Patent, Person, Project, Publication } from '@/lib/types';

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

/** An item the member added, being edited. */
type OwnItem = { id: string } & Partial<Project & Patent & GalleryItem>;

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
  const { user, logout, refreshUser } = useAuth();
  const { data, reloadContent } = useData();
  const { toast } = useToast();
  const [section, setSection] = useState<Section>('profile');
  // The form that is open: a new item, or one of the member's own.
  const [form, setForm] = useState<{ item?: OwnItem } | null>(null);
  // The action under way: 'profile', 'item', 'sync', 'logout', or the ID of the item being changed.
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
    if (!profile.image) {
      toast('Add your photo first');
      return;
    }
    if (person) {
      run('profile', 'Profile saved', () => send('/api/member/profile', 'PUT', profile));
    } else {
      run('profile', 'You are now on the People page', async () => {
        await send('/api/member/profile', 'POST', profile);
        await reloadContent(); // Before the login is linked, so the new entry is there to show.
        await refreshUser();
      });
    }
  };

  const saveItem = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const id = form?.item?.id;
    const body = { collection: section, id, item: readItemForm(e.currentTarget, section) };
    if (await run('item', id ? 'Changes saved' : 'Added to the website', () => send('/api/member/items', id ? 'PUT' : 'POST', body))) {
      setForm(null);
    }
  };

  const deleteItem = (id: string, title: string) => {
    if (confirm(`Delete "${title}" from the website?`)) {
      run(id, 'Deleted', () => send('/api/member/items', 'DELETE', { collection: section, id }));
    }
  };

  const setLabRelevant = (pub: Publication) =>
    run(pub.id, pub.isLabRelevant ? 'Taken off the Publications page' : 'Now on the Publications page', () =>
      send('/api/member/publications', 'PUT', { id: pub.id, isLabRelevant: !pub.isLabRelevant })
    );

  if (!user) return null;

  const profileForm = (
    // The key fills the form again once the saved profile has loaded.
    <form key={JSON.stringify(person)} className="admin-panel admin-form" onSubmit={saveProfile}>
      <div className="field"><label htmlFor="my-name">Full Name</label><input className="input" id="my-name" name="name" defaultValue={person?.name ?? user.name} required /></div>
      <div className="field"><label htmlFor="my-email">Email Address</label><input className="input" id="my-email" name="email" type="email" defaultValue={person?.email ?? user.email} required /></div>
      {person ? (
        <p className="span-2" style={{ margin: 0, color: 'var(--muted)' }}>
          {person.role}, {person.group}. Ask an admin to change your designation or group.
          {person.hidden && ' An admin has hidden your profile from the website for now. You can still edit it here.'}
        </p>
      ) : (
        <DesignationFields />
      )}
      <div className="field span-2">
        <label htmlFor="my-scholar">Google Scholar Profile URL</label>
        <input className="input" id="my-scholar" name="scholarUrl" type="url" placeholder="https://scholar.google.com/citations?user=..." defaultValue={person?.scholarUrl} required />
      </div>
      <div className="field span-2">
        <label htmlFor="my-linkedin">LinkedIn Handle or URL</label>
        <input className="input" id="my-linkedin" name="linkedin" placeholder="https://www.linkedin.com/in/..." defaultValue={person?.linkedin} required />
      </div>
      <div className="field span-2"><label htmlFor="my-interests">Research Interests</label><input className="input" id="my-interests" name="interests" defaultValue={person?.interests} required /></div>
      <PersonImageUploadField onUploadingChange={setIsPhotoUploading} initialUrl={person?.image} name={person?.name ?? user.name} />
      <div className="span-2">
        <BusyButton
          type="submit"
          busy={isPhotoUploading || busy === 'profile'}
          busyLabel={isPhotoUploading ? 'Waiting for the photo…' : 'Saving…'}
        >
          {person ? 'Save Profile' : 'Add me to People'}
        </BusyButton>
      </div>
    </form>
  );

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
        {!person && user.canCreateProfile ? (
          <>
            <div className="admin-topbar">
              <div>
                <span className="eyebrow">Lab Member</span>
                <h1>Create your profile</h1>
              </div>
            </div>
            <p style={{ margin: '0 0 20px', color: 'var(--muted)' }}>
              Every field and your photo are required. You appear on the People page once you save.
            </p>
            {profileForm}
          </>
        ) : !person ? (
          <div className="admin-panel">
            <h1>Your login has no profile</h1>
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
                <button className="button" onClick={() => setForm({})}>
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

            {section === 'profile' && profileForm}
            {section === 'publications' && <MyPublications person={person} busy={busy} onToggle={setLabRelevant} />}
            {canAdd(section) && <MyItems section={section} person={person} busy={busy} onEdit={(item) => setForm({ item })} onDelete={deleteItem} />}
          </>
        )}
      </section>

      {form && person && canAdd(section) && (
        <div className="modal-backdrop" onClick={() => setForm(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{form.item ? 'Edit' : 'Add'} {ADD_LABELS[section]}</h2>
              <button className="icon-button" aria-label="Close" onClick={() => setForm(null)}>×</button>
            </div>
            <p style={{ color: 'var(--muted)' }}>This appears on the website as soon as you save.</p>
            <form className="admin-form" style={{ marginTop: '20px' }} onSubmit={saveItem}>
              {section === 'projects' && <ProjectFields item={form.item ?? { lead: person.name }} people={data.people} />}
              {section === 'patents' && <PatentFields item={form.item ?? { inventors: person.name }} />}
              {section === 'gallery' && <GalleryFields item={form.item} onUploadingChange={setIsPhotoUploading} />}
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

function MyPublications({ person, busy, onToggle }: { person: Person; busy: string | null; onToggle: (pub: Publication) => void }) {
  const { data } = useData();
  const mine = data.publications
    .filter((pub) => pub.personId === person.id)
    .sort((a, b) => b.year.localeCompare(a.year) || a.title.localeCompare(b.title));

  if (busy === 'sync' && mine.length === 0) return <PulseLoader label="Fetching papers from Google Scholar…" />;
  return (
    <>
      <p style={{ margin: '0 0 20px', color: 'var(--muted)' }}>
        {person.scholarUrl
          ? 'Papers come from your Google Scholar profile. Mark the ones that are lab relevant to show them on the Publications page.'
          : 'Add your Google Scholar profile under My Profile to sync your papers.'}
      </p>
      {mine.length === 0 ? (
        <div className="empty-state">No publications yet.</div>
      ) : (
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead><tr><th>Publication</th><th>Venue & Year</th><th>Lab relevant</th></tr></thead>
            <tbody>
              {mine.map((pub) => (
                <tr key={pub.id}>
                  <td><strong style={{ display: 'block' }}>{pub.title}</strong><small style={{ color: 'var(--muted)' }}>{pub.authors}</small></td>
                  <td>{[pub.venue, !pub.venue.includes(pub.year) && pub.year].filter(Boolean).join(', ')}</td>
                  <td>
                    <BusyButton
                      className={`button button-small ${pub.isLabRelevant ? 'button-secondary' : 'button-outline'}`}
                      busy={busy === pub.id}
                      busyLabel="Saving…"
                      disabled={!!busy}
                      aria-pressed={pub.isLabRelevant}
                      aria-label={`Lab relevant: ${pub.title}`}
                      onClick={() => onToggle(pub)}
                    >
                      {pub.isLabRelevant ? '✓ Lab relevant' : '+ Mark relevant'}
                    </BusyButton>
                  </td>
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

interface MyItemsProps {
  section: AddableSection;
  person: Person;
  busy: string | null;
  onEdit: (item: OwnItem) => void;
  onDelete: (id: string, title: string) => void;
}

/**
 * What the member added, plus projects they lead and patents that name them, whoever entered those.
 * Only what they added can be changed here.
 */
function MyItems({ section, person, busy, onEdit, onDelete }: MyItemsProps) {
  const { data } = useData();

  const actions = (item: OwnItem, title: string) => (
    <div className="row-actions">
      <button disabled={!!busy} aria-label={`Edit ${title}`} onClick={() => onEdit(item)}>✏️ Edit</button>
      <BusyButton className="button-danger" busy={busy === item.id} busyLabel="Deleting…" disabled={!!busy} aria-label={`Delete ${title}`} onClick={() => onDelete(item.id, title)}>
        🗑️ Delete
      </BusyButton>
    </div>
  );

  if (section === 'gallery') {
    const photos = (data.gallery ?? []).filter((photo) => photo.personId === person.id);
    if (photos.length === 0) return <div className="empty-state">You have not added any photos yet.</div>;
    return (
      <div className="grid grid-3">
        {photos.map((photo) => (
          <figure key={photo.id} className="card" style={{ margin: 0 }}>
            <img src={photo.imageUrl} alt={photo.caption || 'Gallery photo'} style={{ width: '100%', aspectRatio: '16 / 10', objectFit: 'cover', borderRadius: '8px' }} />
            <figcaption style={{ margin: '8px 0 12px' }}>{[photo.caption, photo.date].filter(Boolean).join(', ') || 'No caption'}</figcaption>
            {actions(photo, photo.caption || 'this photo')}
          </figure>
        ))}
      </div>
    );
  }

  const rows: { item: Project | Patent; detail: string; years: string }[] =
    section === 'projects'
      ? data.projects
          .filter((p) => p.personId === person.id || sameName(p.lead, person.name))
          .map((item) => ({ item, detail: `Led by ${item.lead}`, years: `${item.start}–${item.end}` }))
      : data.patents
          .filter((p) => p.personId === person.id || p.inventors.split(',').some((name) => sameName(name, person.name)))
          .map((item) => ({ item, detail: `${item.patentNumber}, ${item.inventors}`, years: item.year }));

  if (rows.length === 0) return <div className="empty-state">No {section} yet.</div>;
  return (
    <div className="admin-table-wrapper">
      <table className="admin-table">
        <thead><tr><th>{ADD_LABELS[section]}</th><th>Status</th><th>{section === 'projects' ? 'Years' : 'Year'}</th><th>Actions</th></tr></thead>
        <tbody>
          {rows.map(({ item, detail, years }) => (
            <tr key={item.id}>
              <td><strong style={{ display: 'block' }}>{item.title}</strong><small style={{ color: 'var(--muted)' }}>{detail}</small></td>
              <td>{item.status}</td>
              <td>{years}</td>
              <td>{item.personId === person.id ? actions(item as OwnItem, item.title) : <small style={{ color: 'var(--muted)' }}>Added by someone else</small>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
