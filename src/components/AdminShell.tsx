'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AdminIcon, AdminIconName } from '@/components/AdminIcon';
import { Spinner } from '@/components/Loading';
import { ROLE_LABELS } from '@/lib/roles';
import { AdminUser } from '@/lib/types';

/** The open section, kept in the address as #section, so reloading and the Back button work. */
export function useSection<T extends string>(sections: readonly T[], initial: T): [T, (section: T) => void] {
  const [section, setSection] = useState<T>(initial);

  useEffect(() => {
    const read = () => {
      const wanted = window.location.hash.slice(1);
      if (!wanted) setSection(initial);
      // Anything else, such as the skip link's target, leaves the section as it is.
      else if ((sections as readonly string[]).includes(wanted)) setSection(wanted as T);
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, [sections, initial]);

  const open = useCallback((next: T) => {
    window.location.hash = next;
    setSection(next);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  return [section, open];
}

export interface AdminNavGroup<T extends string> {
  label?: string;
  items: { key: T; label: string; icon: AdminIconName }[];
}

interface AdminShellProps<T extends string> {
  user: Pick<AdminUser, 'name' | 'role'>;
  groups: AdminNavGroup<T>[];
  section: T;
  onSelect: (section: T) => void;
  isSigningOut: boolean;
  onSignOut: () => void;
  children: React.ReactNode;
}

/** The frame of the console: a sidebar on a computer, and a top bar with a slide-in menu on a phone or tablet. */
export function AdminShell<T extends string>({ user, groups, section, onSelect, isSigningOut, onSignOut, children }: AdminShellProps<T>) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const opener = menuButton.current;
    const onKeyDown = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false);
    // Turning a tablet can bring the sidebar back while the menu is open.
    const wide = window.matchMedia('(min-width: 1024px)');
    const onWide = () => setMenuOpen(false);
    document.documentElement.classList.add('scroll-locked');
    document.addEventListener('keydown', onKeyDown);
    wide.addEventListener('change', onWide);
    closeButton.current?.focus();
    return () => {
      document.documentElement.classList.remove('scroll-locked');
      document.removeEventListener('keydown', onKeyDown);
      wide.removeEventListener('change', onWide);
      opener?.focus();
    };
  }, [menuOpen]);

  return (
    <div className="admin-shell">
      <header className="admin-bar" inert={menuOpen}>
        <button ref={menuButton} type="button" className="admin-bar-button" aria-expanded={menuOpen} aria-controls="admin-sidebar" onClick={() => setMenuOpen(true)}>
          <AdminIcon name="menu" size={24} />
          Menu
        </button>
        <Link href="/" title="Visit website">
          <img src="/brand/word-reverse.svg" alt="PULSE, visit website" />
        </Link>
      </header>

      {menuOpen && <div className="admin-menu-backdrop" onClick={() => setMenuOpen(false)} />}

      <aside id="admin-sidebar" className={`admin-sidebar ${menuOpen ? 'open' : ''}`} aria-label="Console menu">
        <div className="admin-sidebar-top">
          <Link href="/" title="Visit website">
            <img src="/brand/word-reverse.svg" alt="PULSE, visit website" />
          </Link>
          <button ref={closeButton} type="button" className="admin-bar-button admin-menu-close" aria-label="Close menu" onClick={() => setMenuOpen(false)}>
            <AdminIcon name="close" size={24} />
          </button>
        </div>
        <div className="admin-user-profile">
          <strong>{user.name}</strong>
          <span className={`role-badge ${user.role}`}>{ROLE_LABELS[user.role]}</span>
        </div>

        <nav className="admin-nav" aria-label="Console">
          {groups.map((group, i) => (
            <div key={group.label ?? i} className="admin-nav-group" role="group" aria-label={group.label}>
              {group.label && <span className="admin-nav-label" aria-hidden="true">{group.label}</span>}
              {group.items.map(({ key, label, icon }) => (
                <button
                  key={key}
                  type="button"
                  className={section === key ? 'active' : ''}
                  aria-current={section === key ? 'page' : undefined}
                  onClick={() => {
                    onSelect(key);
                    setMenuOpen(false);
                  }}
                >
                  <AdminIcon name={icon} />
                  {label}
                </button>
              ))}
            </div>
          ))}
          <div className="admin-nav-group">
            <button id="admin-logout" type="button" disabled={isSigningOut} aria-busy={isSigningOut} onClick={onSignOut}>
              {isSigningOut ? <Spinner /> : <AdminIcon name="logout" />}
              {isSigningOut ? 'Signing out…' : 'Sign out'}
            </button>
          </div>
        </nav>
      </aside>

      <section className="admin-content" inert={menuOpen}>
        {children}
      </section>
    </div>
  );
}

/** The title of a section, with its main actions. */
export const AdminHeading = ({ eyebrow, title, children }: { eyebrow: string; title: string; children?: React.ReactNode }) => (
  <div className="admin-topbar">
    <div>
      <span className="eyebrow">{eyebrow}</span>
      <h1>{title}</h1>
    </div>
    {children && <div className="admin-topbar-actions">{children}</div>}
  </div>
);
