'use client';

import React from 'react';
import { useData } from '@/context/DataContext';
import { PageGuard } from '@/components/PageGuard';
import { PageHeading } from '@/components/PageHeading';
import { NewsFeature, NewsRows, sortNews } from '@/components/NewsCard';

export default function NewsPage() {
  const { data } = useData();
  const [latest, ...older] = sortNews(data.news || []);

  return (
    <PageGuard pageKey="news" title="News">
      <PageHeading title="News and announcements">
        <p>What has changed in the lab, and what you can apply for.</p>
      </PageHeading>
      <section className="section section-first">
        {latest ? <NewsFeature item={latest} heading="h2" /> : <div className="empty-state">No news has been added yet.</div>}
      </section>
      {older.length > 0 && (
        <section className="section section-first">
          <NewsRows items={older} detailed />
        </section>
      )}
    </PageGuard>
  );
}
