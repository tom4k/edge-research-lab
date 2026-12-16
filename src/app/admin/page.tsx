'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import { AdminIcon } from '@/components/AdminIcon';
import { AdminModal } from '@/components/AdminModal';
import { AdminHeading, AdminNavGroup, AdminShell, useSection } from '@/components/AdminShell';
import { THEME_ICONS, iconFor } from '@/components/Brand';
import { Avatar, COLLECTIONS, Collection, CollectionTable } from '@/components/CollectionTable';
import { AdminUser, PageVisibilityMap, Person, UserRole } from '@/lib/types';
import { ROLE_LABELS } from '@/lib/roles';
import { visiblePeople } from '@/lib/people';
import { DEFAULT_THEME, ThemeMode } from '@/lib/theme';
import { BusyButton, PulseLoader } from '@/components/Loading';
import { PersonImageUploadField } from '@/components/PersonImageUploadField';
import { AccountRoleFields } from '@/components/AccountRoleFields';
import { DesignationFields, GalleryFields, PatentFields, ProjectFields, readItemForm } from '@/components/ItemFields';
import { MemberDashboard } from '@/components/MemberDashboard';
import { CuratePapers, ReorderPeople } from '@/components/PeopleDialogs';
import { RecruitmentAdmin } from '@/components/RecruitmentAdmin';
import { getUniqueLabPublications } from '@/lib/publicationUtils';

const NAV: AdminNavGroup<string>[] = [
  { items: [{ key: 'dashboard', label: 'Dashboard', icon: 'dashboard' }, { key: 'recruitment', label: 'Recruitment', icon: 'recruitment' }] },
  {
    label: 'Content',
    items: [
      { key: 'people', label: 'People', icon: 'people' },
      { key: 'publications', label: 'Publications', icon: 'publications' },
      { key: 'projects', label: 'Projects', icon: 'projects' },
      { key: 'patents', label: 'Patents', icon: 'patents' },
      { key: 'news', label: 'News', icon: 'news' },
      { key: 'gallery', label: 'Gallery', icon: 'gallery' },
      { key: 'research', label: 'Research Areas', icon: 'research' }
    ]
  },
  {
    label: 'Website',
    items: [
      { key: 'pages', label: 'Page Activation', icon: 'pages' },
      { key: 'theme', label: 'Website Theme', icon: 'theme' },
      { key: 'settings', label: 'Site Settings', icon: 'settings' },
      { key: 'data', label: 'Import / Export', icon: 'data' },
      { key: 'users', label: 'User Management', icon: 'users' }
    ]
  }
];
const SECTIONS = NAV.flatMap((group) => group.items.map((item) => item.key));
const SUPER_ADMIN_ONLY = ['users'];

const THEMES: { mode: ThemeMode; title: string; text: string }[] = [
  { mode: 'light', title: 'Light Mode', text: 'Navy text on a light background.' },
  { mode: 'dark', title: 'Dark Mode', text: 'White text on deep navy.' }
];

const PAGES: (keyof PageVisibilityMap)[] = ['research', 'people', 'publications', 'patents', 'gallery', 'projects', 'news', 'recruitment', 'contact'];
const pageName = (key: string) => (key === 'news' ? 'News section on the home page' : `${key[0].toUpperCase()}${key.slice(1)} page`);

export default function AdminPage() {
  const { user, isAuthenticated, isCheckingSession, isSuperAdmin, login, logout, usersList, isLoadingUsers, addAdminUser, updateAdminUser, removeAdminUser } = useAuth();
  const { data, isSaving, updateSettings, togglePageActive, addItem, updateItem, setPersonPublications, importJSON, exportJSON, resetDemoData, reloadContent } = useData();
  const { toast } = useToast();

  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');

  const [wantedSection, openSection] = useSection(SECTIONS, 'dashboard');
  const adminSection = SUPER_ADMIN_ONLY.includes(wantedSection) && !isSuperAdmin ? 'dashboard' : wantedSection;

  // Modal State for CRUD
  const [editingItem, setEditingItem] = useState<{ collection: Collection; id?: string; data?: any } | null>(null);
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [curatingPerson, setCuratingPerson] = useState<Person | null>(null);
  const [syncingPersonId, setSyncingPersonId] = useState<string | null>(null);
  const [isReorderingPeople, setIsReorderingPeople] = useState(false);
  // The account action under way: 'login', 'logout', 'create', 'update', or the ID of a user being removed.
  const [accountBusy, setAccountBusy] = useState<string | null>(null);
  const [isPhotoUploading, setIsPhotoUploading] = useState(false);

  const [userSearch, setUserSearch] = useState('');

  // Modal State for Adding User (Super Admin)
  const [addingAccount, setAddingAccount] = useState<'admin' | 'member' | null>(null);
  const [newUsername, setNewUsername] = useState('');
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');

  // The Back button can change the section while a dialog is open.
  useEffect(() => {
    setEditingItem(null);
    setEditingUser(null);
    setCuratingPerson(null);
    setIsReorderingPeople(false);
    setAddingAccount(null);
  }, [adminSection]);

  const withAccountBusy = async <T,>(key: string, action: () => Promise<T>) => {
    setAccountBusy(key);
    try {
      return await action();
    } finally {
      setAccountBusy(null);
    }
  };

  // A sync takes a while, so its result must be added to the content as it is by then.
  const latestSetPersonPublications = useRef(setPersonPublications);
  latestSetPersonPublications.current = setPersonPublications;

  const handleSyncPublications = async ({ id: personId, scholarUrl, name: personName }: Person) => {
    if (!scholarUrl) {
      toast('Please provide a Google Scholar profile URL for ' + personName);
      return;
    }
    setSyncingPersonId(personId);
    toast(`Syncing publications from Google Scholar for ${personName}...`);
    try {
      const res = await fetch('/api/publications/fetch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ personId, scholarUrl, personName })
      });
      const resData = await res.json();
      if (resData.success && Array.isArray(resData.publications)) {
        latestSetPersonPublications.current(personId, personName, resData.publications, resData);
      } else {
        toast(resData.error || 'Failed to fetch publications from Google Scholar');
      }
    } catch {
      toast('Error connecting to publication sync service');
    } finally {
      setSyncingPersonId(null);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    await withAccountBusy('login', () => login(usernameInput, passwordInput));
  };

  const handleCreateUser = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const success = await withAccountBusy('create', () =>
      addAdminUser({
        name: newName,
        email: newEmail,
        ...(addingAccount === 'member'
          ? { role: 'member' as const }
          : { username: newUsername, password: newPassword, role: form.get('role') as UserRole })
      })
    );
    if (success) {
      await reloadContent();
      setAddingAccount(null);
      setNewUsername('');
      setNewName('');
      setNewEmail('');
      setNewPassword('');
    }
  };

  if (isCheckingSession && !user) {
    return (
      <div className="page">
        <div className="login-card">
          <PulseLoader label="Checking your sign-in…" />
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="page">
        <div className="login-card">
          <span className="eyebrow">Authentication</span>
          <h1>Content Dashboard</h1>
          <p>Sign in with your lab account.</p>
          <form onSubmit={handleLogin}>
            <div className="field">
              <label htmlFor="admin-user">Username or email</label>
              <input
                className="input"
                id="admin-user"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                required
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="admin-pass">Password</label>
              <input
                className="input"
                id="admin-pass"
                type="password"
                autoComplete="current-password"
                required
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
              />
            </div>
            <BusyButton type="submit" busy={accountBusy === 'login'} busyLabel="Signing in…">
              Sign In
            </BusyButton>
            <Link className="link" href="/admin/reset-password">
              Forgot password?
            </Link>
          </form>
        </div>
      </div>
    );
  }

  if (user.role === 'member') return <MemberDashboard />;

  const activePages: PageVisibilityMap = data.settings.activePages || {
    research: true,
    people: true,
    publications: true,
    projects: true,
    news: true,
    contact: true
  };
  const themeMode = data.settings.themeMode || DEFAULT_THEME;
  const collection = adminSection in COLLECTIONS ? (adminSection as Collection) : null;
  const groups = NAV.map((group) => ({ ...group, items: group.items.filter((item) => isSuperAdmin || !SUPER_ADMIN_ONLY.includes(item.key)) }));

  const counts = [
    { key: 'people', label: 'People', count: visiblePeople(data.people).length },
    { key: 'publications', label: 'Distinct lab publications', count: getUniqueLabPublications(data.publications || []).length },
    { key: 'projects', label: 'Projects', count: data.projects.length },
    { key: 'patents', label: 'Patents', count: (data.patents || []).length },
    { key: 'gallery', label: 'Gallery photos', count: (data.gallery || []).length }
  ];

  const userQuery = userSearch.toLowerCase().trim();
  const filteredUsers = usersList.filter(
    (u) => !userQuery || `${u.name} ${u.username} ${u.email} ${u.role}`.toLowerCase().includes(userQuery)
  );

  const removeUser = (u: AdminUser) => {
    const person = data.people.find((p) => p.id === u.personId);
    const question = person
      ? `Remove the login of ${u.name}? They can no longer sign in, and ${person.name} is hidden from the People page. Their papers, projects, patents and photos stay on the website.`
      : `Remove the login of ${u.name}? They can no longer sign in.`;
    if (!confirm(question)) return;
    withAccountBusy(u.id, async () => {
      if (await removeAdminUser(u.id)) await reloadContent();
    });
  };

  return (
    <>
      <AdminShell
        user={user}
        groups={groups}
        section={adminSection}
        onSelect={openSection}
        isSigningOut={accountBusy === 'logout'}
        onSignOut={() => withAccountBusy('logout', logout)}
      >
        {adminSection === 'dashboard' && (
          <>
            <AdminHeading eyebrow="Overview" title="Dashboard">
              <Link className="button button-outline" href="/">
                <AdminIcon name="website" /> View website
              </Link>
            </AdminHeading>
            <div className="stats-grid">
              {counts.map(({ key, label, count }) => (
                <button key={key} className="stat-card" onClick={() => openSection(key)}>
                  <strong>{count}</strong>
                  <span>{label}</span>
                </button>
              ))}
            </div>
            <h2 className="admin-subheading">Quick actions</h2>
            <div className="quick-actions">
              <button onClick={() => openSection('recruitment')}><AdminIcon name="recruitment" /> Review applications</button>
              <button onClick={() => openSection('news')}><AdminIcon name="news" /> Post news</button>
              <button onClick={() => openSection('gallery')}><AdminIcon name="gallery" /> Add photos</button>
              <button onClick={() => openSection('pages')}><AdminIcon name="pages" /> Turn pages on or off</button>
            </div>
            <p className="note">Changes show on the website as soon as they are saved.</p>
          </>
        )}

        {adminSection === 'pages' && (
          <>
            <AdminHeading eyebrow="Website" title="Page Activation" />
            <p className="admin-intro">
              A page that is off disappears from the header and footer menus, and shows a notice to anyone who opens it directly.
            </p>
            {PAGES.map((key) => (
              <div key={key} className="page-toggle-row">
                <div className="page-toggle-info">
                  <strong id={`page-${key}`}>{pageName(key)}</strong>
                  <span>{activePages[key] ? 'On, visible to everyone' : 'Off, hidden'}</span>
                </div>
                <label className="switch">
                  <input type="checkbox" role="switch" aria-labelledby={`page-${key}`} checked={!!activePages[key]} onChange={() => togglePageActive(key)} />
                  <span className="slider" />
                </label>
              </div>
            ))}
          </>
        )}

        {adminSection === 'users' && (
          <>
            <AdminHeading eyebrow="Accounts" title="User Management">
              <button className="button button-outline" onClick={() => setAddingAccount('admin')}>
                <AdminIcon name="add" /> Add Admin
              </button>
              <button className="button" onClick={() => setAddingAccount('member')}>
                <AdminIcon name="add" /> Add Member
              </button>
            </AdminHeading>

            <div className="admin-table-wrapper">
              <div className="admin-filter-bar" role="search">
                <input
                  className="input"
                  type="search"
                  aria-label="Search accounts"
                  placeholder="Search"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                />
                <span className="admin-filter-count" role="status">
                  {!isLoadingUsers && `${filteredUsers.length} of ${usersList.length} accounts`}
                </span>
              </div>

              {isLoadingUsers ? (
                <PulseLoader label="Loading accounts…" />
              ) : filteredUsers.length > 0 ? (
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Account</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((u) => (
                      <tr key={u.id}>
                        <td>
                          <div className="table-user-cell">
                            <Avatar name={u.name} />
                            <div>
                              <strong>{u.name}</strong>
                              <small>@{u.username}</small>
                            </div>
                          </div>
                        </td>
                        <td className="quiet-cell">{u.email}</td>
                        <td>
                          <span className={`role-badge ${u.role}`}>{ROLE_LABELS[u.role]}</span>
                          {u.role === 'member' && (
                            <small className={`profile-note ${u.personId || u.canCreateProfile ? '' : 'field-error'}`}>
                              {u.personId ? `Profile: ${data.people.find((p) => p.id === u.personId)?.name ?? 'reload to see it'}` : u.canCreateProfile ? 'Has not created a profile yet' : 'No profile, so no access'}
                            </small>
                          )}
                        </td>
                        <td className="actions-cell">
                          <div className="row-actions">
                            <button aria-label={`Edit ${u.name}`} onClick={() => setEditingUser(u)}>
                              <AdminIcon name="edit" size={16} /> Edit
                            </button>
                            {u.id !== user.id && (
                              <BusyButton
                                className="button-danger"
                                busy={accountBusy === u.id}
                                busyLabel="Removing…"
                                disabled={!!accountBusy}
                                aria-label={`Remove ${u.name}`}
                                onClick={() => removeUser(u)}
                              >
                                <AdminIcon name="delete" size={16} /> Remove
                              </BusyButton>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="empty-state">No users match “{userSearch}”.</div>
              )}
            </div>
          </>
        )}

        {adminSection === 'theme' && (
          <>
            <AdminHeading eyebrow="Website" title="Website Theme" />
            <p className="admin-intro">
              Choose the theme visitors see first. They can switch it for themselves with the button in the site header.
            </p>
            <div className="theme-choices" role="group" aria-label="Theme">
              {THEMES.map(({ mode, title, text }) => (
                <button key={mode} className="theme-choice" aria-pressed={themeMode === mode} onClick={() => themeMode !== mode && updateSettings({ themeMode: mode })}>
                  <span className={`theme-sample ${mode}`} aria-hidden="true"><i /><i /><i /></span>
                  <strong>{title}</strong>
                  <span>{text}</span>
                  <span className={`tag ${themeMode === mode ? 'tag-success' : ''}`}>{themeMode === mode ? '✓ In use' : 'Use this theme'}</span>
                </button>
              ))}
            </div>
          </>
        )}

        {adminSection === 'settings' && (
          <>
            <AdminHeading eyebrow="Website" title="Site Settings" />
            <form
              className="admin-panel admin-form"
              onSubmit={(e) => {
                e.preventDefault();
                const form = new FormData(e.currentTarget);
                const updated: any = {};
                form.forEach((value, key) => {
                  updated[key] = String(value).trim();
                });
                updateSettings(updated);
              }}
            >
            <label className="field">
              <span>Lab Name</span>
              <input className="input" name="labName" defaultValue={data.settings.labName} required />
            </label>
            <label className="field">
              <span>Short Name</span>
              <input className="input" name="shortName" defaultValue={data.settings.shortName} required />
            </label>
            <label className="field">
              <span>Subtitle</span>
              <input className="input" name="subtitle" defaultValue={data.settings.subtitle} />
            </label>
            <label className="field">
              <span>Tagline</span>
              <input className="input" name="tagline" defaultValue={data.settings.tagline} />
            </label>
            <label className="field span-2">
              <span>Hero Title</span>
              <input className="input" name="heroTitle" defaultValue={data.settings.heroTitle} />
            </label>
            <label className="field span-2">
              <span>Hero Description</span>
              <textarea className="textarea" name="heroDescription" defaultValue={data.settings.heroDescription} />
            </label>
            <label className="field span-2">
              <span>Footer Description</span>
              <textarea className="textarea" name="description" defaultValue={data.settings.description} />
            </label>
            <label className="field">
              <span>Email</span>
              <input className="input" name="email" inputMode="email" defaultValue={data.settings.email} />
            </label>
            <label className="field">
              <span>Phone</span>
              <input className="input" name="phone" type="tel" defaultValue={data.settings.phone} />
            </label>
            <label className="field">
              <span>Appearance Mode</span>
              <select className="select" name="themeMode" defaultValue={data.settings.themeMode || DEFAULT_THEME}>
                <option value="light">Light Mode (Default)</option>
                <option value="dark">Dark Mode</option>
              </select>
            </label>
            <label className="field span-2">
              <span>Location</span>
              <input className="input" name="location" defaultValue={data.settings.location} />
            </label>
              <div className="form-actions">
                <BusyButton type="submit" busy={isSaving} busyLabel="Saving…">
                  Save Settings
                </BusyButton>
              </div>
            </form>
          </>
        )}

        {adminSection === 'recruitment' && <RecruitmentAdmin />}

        {collection && (
          <>
            <AdminHeading eyebrow="Content" title={COLLECTIONS[collection].title}>
              {collection === 'people' && (
                <button className="button button-outline" onClick={() => setIsReorderingPeople(true)}>
                  <AdminIcon name="reorder" /> Reorder
                </button>
              )}
              <button className="button" onClick={() => setEditingItem({ collection, data: {} })}>
                <AdminIcon name="add" /> Add {COLLECTIONS[collection].one}
              </button>
            </AdminHeading>

            {collection === 'news' && (
              <p className="admin-intro">
                These items appear in the scrolling news section on the home page, with the latest one highlighted. Lab relevant papers
                and patents from this year and last year are added there automatically, so you do not need to enter them here.
                {!activePages.news && <strong className="admin-warning">The news section is switched off. Turn it on under Page Activation.</strong>}
              </p>
            )}

            <CollectionTable
              key={collection}
              collection={collection}
              syncingPersonId={syncingPersonId}
              onSync={handleSyncPublications}
              onCurate={setCuratingPerson}
              onEdit={(item) => setEditingItem({ collection, id: item.id, data: item })}
            />
          </>
        )}

        {adminSection === 'data' && (
          <>
            <AdminHeading eyebrow="Website" title="Import / Export" />

            <div className="admin-panel">
              <h2>Export Content</h2>
              <p>Download a complete JSON backup of the website content and settings.</p>
              <button className="button" onClick={exportJSON}>
                Download JSON Backup
              </button>
            </div>

            <div className="admin-panel">
              <h2>Import Content</h2>
              <p>Select a previously exported JSON file to restore website content.</p>
              <input
                className="input"
                type="file"
                accept="application/json"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    importJSON(String(reader.result));
                  };
                  reader.readAsText(file);
                }}
              />
            </div>

            <div className="admin-panel">
              <h2>Reset Demo Data</h2>
              <p>Restore the original demonstration dataset.</p>
              <button
                className="button button-danger"
                onClick={() => {
                  if (confirm('Reset all website data to seed demonstration values?')) {
                    resetDemoData();
                  }
                }}
              >
                Reset All Content
              </button>
            </div>
          </>
        )}
      </AdminShell>

      {editingUser && (
        <AdminModal title={`Edit ${editingUser.name}`} note={`@${editingUser.username}`} isForm onClose={() => setEditingUser(null)}>
          <form
            className="admin-form"
          onSubmit={async (e) => {
            e.preventDefault();
            const formData = new FormData(e.currentTarget);
            const name = String(formData.get('name')).trim();
            const email = String(formData.get('email')).trim();
            const role = String(formData.get('role')) as UserRole;
            const personId = formData.get('personId') as string | null;
            const password = String(formData.get('password')).trim();

            const success = await withAccountBusy('update', () =>
              updateAdminUser(editingUser.id, {
                name,
                email,
                role,
                personId,
                ...(password ? { password } : {})
              })
            );

            if (success) {
              await reloadContent();
              setEditingUser(null);
            }
          }}
          >
          <label className="field">
            <span>Full Name</span>
            <input className="input" name="name" defaultValue={editingUser.name} required />
          </label>
          <label className="field">
            <span>Email</span>
            <input className="input" name="email" type="email" defaultValue={editingUser.email} required />
          </label>
          <AccountRoleFields account={editingUser} people={data.people} users={usersList} />
          <label className="field">
            <span>New Password (Optional)</span>
            <input
              className="input"
              name="password"
              type="password"
              placeholder="Leave blank to keep unchanged"
            />
          </label>
            <div className="modal-actions">
              <BusyButton type="submit" busy={accountBusy === 'update'} busyLabel="Saving…">
                Update Details
              </BusyButton>
            </div>
          </form>
        </AdminModal>
      )}

      {addingAccount && (
        <AdminModal title={addingAccount === 'member' ? 'Add Lab Member' : 'Add Admin'} isForm onClose={() => setAddingAccount(null)}>
          <form className="admin-form" onSubmit={handleCreateUser}>
          <div className="field">
            <label htmlFor="new-name">Full Name</label>
            <input className="input" id="new-name" required value={newName} onChange={(e) => setNewName(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="new-email">Email</label>
            <input className="input" id="new-email" type="email" required value={newEmail} onChange={(e) => setNewEmail(e.target.value)} />
          </div>
          {addingAccount === 'member' ? (
            <p className="note span-2">
              They get a welcome email with a link to choose a password and a request to complete their profile. If their
              email is already on the People page, the login is linked to that entry.
            </p>
          ) : (
            <>
              <div className="field">
                <label htmlFor="new-username">Username</label>
                <input className="input" id="new-username" required value={newUsername} onChange={(e) => setNewUsername(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="new-account-password">Password (at least 10 characters)</label>
                <input
                  className="input"
                  id="new-account-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={10}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              <div className="field span-2">
                <label htmlFor="new-role">Role</label>
                <select className="select" id="new-role" name="role" defaultValue="admin">
                  <option value="admin">Admin (Content & Settings)</option>
                  <option value="superadmin">Super Admin (Content + User Management)</option>
                </select>
              </div>
            </>
          )}
            <div className="modal-actions">
              <BusyButton type="submit" busy={accountBusy === 'create'} busyLabel="Creating account…">
                {addingAccount === 'member' ? 'Add and Send Email' : 'Create Account'}
              </BusyButton>
            </div>
          </form>
        </AdminModal>
      )}

      {editingItem && (
        <AdminModal title={`${editingItem.id ? 'Edit' : 'Add'} ${COLLECTIONS[editingItem.collection].one}`} isForm onClose={() => setEditingItem(null)}>
          <form
            className="admin-form"
            onSubmit={(e) => {
              e.preventDefault();
              const values = readItemForm(e.currentTarget, editingItem.collection);

              if (editingItem.id) {
                updateItem(editingItem.collection, editingItem.id, values);
              } else {
                addItem(editingItem.collection, values);
              }
              setEditingItem(null);
            }}
          >
          {editingItem.collection === 'research' && (
            <>
              <label className="field span-2"><span>Research Area Title</span><input className="input" name="title" defaultValue={editingItem.data?.title || ''} required /></label>
              <label className="field">
                <span>Icon</span>
                <select className="select" name="icon" defaultValue={iconFor({ icon: editingItem.data?.icon || '' })}>
                  {THEME_ICONS.map((name) => <option key={name}>{name}</option>)}
                </select>
              </label>
              <label className="field span-2"><span>Description</span><textarea className="textarea" name="description" defaultValue={editingItem.data?.description || ''} required /></label>
              <label className="field span-2"><span>Tags (comma-separated)</span><input className="input" name="tags" defaultValue={(editingItem.data?.tags || []).join(', ')} /></label>
            </>
          )}

          {editingItem.collection === 'people' && (
            <>
              <label className="field"><span>Full Name</span><input className="input" name="name" defaultValue={editingItem.data?.name || ''} required /></label>
              <DesignationFields item={editingItem.data} />
              <label className="field"><span>Email Address</span><input className="input" name="email" type="email" defaultValue={editingItem.data?.email || ''} required /></label>
              <label className="field span-2">
                <span>Google Scholar Profile URL (Compulsory)</span>
                <input
                  className="input"
                  name="scholarUrl"
                  type="url"
                  placeholder="https://scholar.google.com/citations?user=..."
                  defaultValue={editingItem.data?.scholarUrl || ''}
                  required
                />
              </label>
              <label className="field span-2">
                <span>LinkedIn Handle or URL (Optional)</span>
                <input
                  className="input"
                  name="linkedin"
                  type="text"
                  placeholder="e.g. ananya-rao or https://linkedin.com/in/ananya-rao"
                  defaultValue={editingItem.data?.linkedin || ''}
                />
              </label>
              <label className="field span-2"><span>Research Interests</span><input className="input" name="interests" defaultValue={editingItem.data?.interests || ''} /></label>
              <PersonImageUploadField
                onUploadingChange={setIsPhotoUploading}
                initialUrl={editingItem.data?.image || ''}
              />
            </>
          )}

          {editingItem.collection === 'publications' && (
            <>
              <label className="field span-2"><span>Publication Title</span><input className="input" name="title" defaultValue={editingItem.data?.title || ''} required /></label>
              <label className="field span-2"><span>Authors (comma-separated)</span><input className="input" name="authors" defaultValue={editingItem.data?.authors || ''} required /></label>
              <label className="field"><span>Venue (Journal / Conference / Workshop)</span><input className="input" name="venue" defaultValue={editingItem.data?.venue || ''} required /></label>
              <label className="field">
                <span>Publication Year</span>
                <select className="select" name="year" defaultValue={editingItem.data?.year || '2026'} required>
                  {Array.from({ length: 16 }, (_, i) => String(2027 - i)).map((yr) => (
                    <option key={yr} value={yr}>{yr}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Publication Type</span>
                <select className="select" name="type" defaultValue={editingItem.data?.type || 'Journal'} required>
                  <option value="Journal">Journal Article</option>
                  <option value="Conference">Conference Paper</option>
                  <option value="Workshop">Workshop Paper</option>
                  <option value="Book Chapter">Book Chapter</option>
                  <option value="Preprint">Preprint (arXiv)</option>
                  <option value="Patent">Patent / Standard</option>
                </select>
              </label>
              <label className="field">
                <span>Lab Relevance</span>
                <select className="select" name="isLabRelevant" defaultValue={editingItem.data?.isLabRelevant !== false ? 'true' : 'false'}>
                  <option value="true">✓ Lab Relevant (Public on /publications)</option>
                  <option value="false">✕ Non-Lab Paper (Internal Archive)</option>
                </select>
              </label>
              <label className="field span-2"><span>DOI URL / Identifier (Optional)</span><input className="input" name="doi" defaultValue={editingItem.data?.doi || ''} placeholder="e.g. 10.1109/TMC.2025.1234567" /></label>
            </>
          )}

          {editingItem.collection === 'patents' && <PatentFields item={editingItem.data} />}

          {editingItem.collection === 'gallery' && <GalleryFields item={editingItem.data} onUploadingChange={setIsPhotoUploading} />}

          {editingItem.collection === 'projects' && <ProjectFields item={editingItem.data} people={visiblePeople(data.people)} />}

          {editingItem.collection === 'news' && (
            <>
              <label className="field span-2"><span>News Headline</span><input className="input" name="title" defaultValue={editingItem.data?.title || ''} required /></label>
              <label className="field"><span>Publish Date (YYYY-MM-DD)</span><input className="input" name="date" type="date" defaultValue={editingItem.data?.date || new Date().toISOString().slice(0, 10)} required /></label>
              <label className="field">
                <span>Category</span>
                <select className="select" name="category" defaultValue={editingItem.data?.category || 'Lab Update'} required>
                  <option value="Announcement">Announcement</option>
                  <option value="Lab Update">Lab Update</option>
                  <option value="Publication">Publication</option>
                  <option value="Presentation">Presentation / Talk</option>
                  <option value="Award">Award & Recognition</option>
                  <option value="Opportunity">Opportunity / Hiring</option>
                  <option value="Event">Event / Workshop</option>
                </select>
              </label>
              <label className="field span-2"><span>Summary & Highlights</span><textarea className="textarea" name="summary" defaultValue={editingItem.data?.summary || ''} required /></label>
              <label className="field span-2">
                <span>Link (optional)</span>
                <input
                  className="input"
                  name="link"
                  defaultValue={editingItem.data?.link || ''}
                  pattern="(/|https?://).*"
                  title="Start with / for a page on this site, or with https://"
                  placeholder="/recruitment or https://..."
                />
              </label>
            </>
          )}

            <div className="modal-actions">
              <BusyButton type="submit" busy={isPhotoUploading} busyLabel="Waiting for the photo…">
                Save {COLLECTIONS[editingItem.collection].one}
              </BusyButton>
            </div>
          </form>
        </AdminModal>
      )}

      {curatingPerson && (
        <CuratePapers person={curatingPerson} syncingPersonId={syncingPersonId} onSync={handleSyncPublications} onClose={() => setCuratingPerson(null)} />
      )}

      {isReorderingPeople && <ReorderPeople onClose={() => setIsReorderingPeople(false)} />}
    </>
  );
}
