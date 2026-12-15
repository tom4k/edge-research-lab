'use client';

import React from 'react';
import Link from 'next/link';
import { useData } from '@/context/DataContext';
import { PageVisibilityMap } from '@/lib/types';

interface PageGuardProps {
  pageKey: keyof PageVisibilityMap;
  title: string;
  children: React.ReactNode;
}

export const PageGuard: React.FC<PageGuardProps> = ({ pageKey, title, children }) => {
  const { data } = useData();
  const activePages = data.settings.activePages || {
    research: true,
    people: true,
    publications: true,
    projects: true,
    news: true,
    contact: true
  };

  if (!activePages[pageKey]) {
    return (
      <section className="section">
        <div className="empty-state">
          <h1 style={{ fontSize: '32px', lineHeight: 1.2, margin: '0 0 12px' }}>{title} is not available right now</h1>
          <p style={{ margin: '0 0 24px' }}>This page has been switched off. Please check back later.</p>
          <Link href="/" className="button">Go to the home page</Link>
        </div>
      </section>
    );
  }

  return <>{children}</>;
};
