'use client';

import React from 'react';
import Link from 'next/link';
import { useData } from '@/context/DataContext';
import { visiblePeople } from '@/lib/people';
import { Globe } from '@/components/Brand';
import { PageGuard } from '@/components/PageGuard';
import { PageHeading } from '@/components/PageHeading';

export default function ContactPage() {
  const { data } = useData();
  const s = data.settings;
  const faculty = visiblePeople(data.people).filter((p) => p.group === 'Faculty' && p.email);

  return (
    <PageGuard pageKey="contact" title="Contact">
      <PageHeading title="Tell us what you are trying to do">
        <p>If you are a student, say what you have worked on so far.</p>
      </PageHeading>

      <section className="contact-layout">
        <ul className="rows">
          <li>
            <h3>Write to the lab</h3>
            <p>For anything general, including project ideas and visits.</p>
            <a className="link" href={`mailto:${s.email}`}>{s.email}</a>
            {s.phone && (
              <>
                <br />
                <a className="link" href={`tel:${s.phone.replace(/[^\d+]/g, '')}`}>{s.phone}</a>
              </>
            )}
          </li>
          {s.activePages?.recruitment && (
            <li>
              <h3>Apply for a research post</h3>
              <p>Use the online form on the openings page.</p>
              <Link className="link" href="/recruitment">See the openings</Link>
            </li>
          )}
          {faculty.length > 0 && (
            <li>
              <h3>Work with a faculty member</h3>
              {faculty.map((person) => (
                <p key={person.id}>
                  {person.name}
                  <br />
                  <a className="link" href={`mailto:${person.email}`}>{person.email}</a>
                </p>
              ))}
            </li>
          )}
          <li>
            <h3>Visit</h3>
            <address>{s.location}</address>
            {/^https?:\/\//.test(s.website) && (
              <a className="link" href={s.website} target="_blank" rel="noopener noreferrer">Institute website</a>
            )}
          </li>
        </ul>
        <div className="contact-globe">
          <div>
            <Globe alt="Globe showing India, with Kottayam marked" />
            <div className="contact-line" />
            <div className="contact-pin" />
            <div className="contact-place">Kottayam, Kerala</div>
          </div>
        </div>
      </section>
    </PageGuard>
  );
}
