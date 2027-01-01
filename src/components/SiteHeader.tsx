'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useData } from '@/context/DataContext';
import { HeaderLogo } from '@/components/Brand';
import { ThemeToggle } from '@/components/ThemeToggle';
import { getNavItems } from '@/lib/navigation';

export const SiteHeader: React.FC = () => {
  const { data } = useData();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (pathname?.startsWith('/admin')) return null;

  return (
    <header
      className="site-header"
      id="site-header"
      onKeyDown={(e) => {
        if (e.key === 'Escape') setMobileMenuOpen(false);
      }}
    >
      <Link className="brand" href="/" aria-label="PULSE, IIIT Kottayam, home" onClick={() => setMobileMenuOpen(false)}>
        <HeaderLogo />
      </Link>

      <button
        type="button"
        className="menu-toggle"
        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        aria-expanded={mobileMenuOpen}
        aria-controls="primary-nav"
      >
        {mobileMenuOpen ? 'Close' : 'Menu'}
      </button>

      <nav id="primary-nav" className={`primary-nav ${mobileMenuOpen ? 'open' : ''}`} aria-label="Primary navigation">
        {[{ href: '/', label: 'Home' }, ...getNavItems(data.settings.activePages)].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={pathname === item.href ? 'active' : ''}
            aria-current={pathname === item.href ? 'page' : undefined}
            onClick={() => setMobileMenuOpen(false)}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      <ThemeToggle />
    </header>
  );
};
