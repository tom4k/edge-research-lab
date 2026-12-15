'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useData } from '@/context/DataContext';
import { PulseLine } from '@/components/Brand';
import { getNavItems } from '@/lib/navigation';

export const SiteFooter: React.FC = () => {
  const pathname = usePathname();
  const { data } = useData();

  if (pathname?.startsWith('/admin')) return null;
  const s = data.settings;

  return (
    <footer className="site-footer">
      <div className="footer-top">
        <Link className="footer-emblem" href="/" aria-label={`${s.labName} home`}>
          <img src="/brand/emblem-h-reverse.svg" alt="PULSE, Pervasive Ubiquitous Learning Systems for Everyone" />
        </Link>
        <div className="footer-ask">
          <p>Want to work with us, or study with us? Write and tell us what you are trying to do.</p>
          <a className="button button-pulse" href={`mailto:${s.email}`}>Email the lab</a>
        </div>
      </div>

      <nav className="footer-links" aria-label="Footer">
        {getNavItems(s.activePages).map((item) => (
          <Link key={item.href} href={item.href}>{item.label}</Link>
        ))}
      </nav>

      <PulseLine />

      <div className="footer-base">
        <p>
          {s.description}
          <br />
          {s.location}
          <br />
          <a href={`mailto:${s.email}`}>{s.email}</a>
        </p>
        <a href="https://www.iiitkottayam.ac.in/" target="_blank" rel="noopener noreferrer">
          <img src="/images/iiitk-logo.png" alt="Indian Institute of Information Technology Kottayam" className="iiitk-footer-logo" />
        </a>
        <p style={{ flexBasis: '100%', maxWidth: 'none' }}>© {new Date().getFullYear()} {s.labName}</p>
      </div>
    </footer>
  );
};
