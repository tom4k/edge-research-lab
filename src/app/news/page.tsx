'use client';

import React from 'react';
import { useData } from '@/context/DataContext';
import { PageGuard } from '@/components/PageGuard';
import { NewsCard, sortNews } from '@/components/NewsCard';

export default function NewsPage() {
  const { data } = useData();

  const sortedNews = sortNews(data.news);

  return (
    <PageGuard pageKey="news" title="News & Announcements">
      <div className="page">
        <section className="page-heading">
          <span className="eyebrow">News & announcements</span>
          <h1>Updates from the lab.</h1>
          <p>
            Announcements, research milestones, events, opportunities, talks, and achievements.
          </p>
        </section>

        <section className="section">
          <div className="grid grid-3">
            {sortedNews.map((item) => (
              <NewsCard key={item.id} item={item} />
            ))}
          </div>
        </section>
      </div>
    </PageGuard>
  );
}
