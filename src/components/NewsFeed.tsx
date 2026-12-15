'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { LabData } from '@/lib/types';
import { FeedItem, getNewsFeed } from '@/lib/newsFeed';
import { motionAllowed } from '@/lib/motion';
import { MotionToggle } from '@/components/MotionToggle';

const PIXELS_PER_SECOND = 26;
const REST_AFTER_TOUCH = 4000;

/** Renders nothing unless the link is a page on this site or an http(s) address. */
function NewsLink({ item, className, children }: { item: FeedItem; className?: string; children: React.ReactNode }) {
  if (/^\/(?!\/)/.test(item.link)) {
    return <Link className={className} href={item.link} aria-label={`Read more: ${item.title}`}>{children}</Link>;
  }
  if (/^https?:\/\//.test(item.link)) {
    return (
      <a className={className} href={item.link} target="_blank" rel="noopener noreferrer" aria-label={`Read more: ${item.title}`}>
        {children}
      </a>
    );
  }
  return null;
}

function Rows({ items, copy = false }: { items: FeedItem[]; copy?: boolean }) {
  return (
    <ul className="rows" aria-hidden={copy || undefined} inert={copy || undefined}>
      {items.map((item) => (
        <li key={item.id}>
          <p>{item.label}</p>
          <h3>{item.title}</h3>
          <p>{item.summary}</p>
          <NewsLink item={item} className="link">Read more</NewsLink>
        </li>
      ))}
    </ul>
  );
}

/** A list that scrolls by itself, and waits while someone is reading, scrolling or tabbing through it. */
function ScrollingList({ items }: { items: FeedItem[] }) {
  const boxRef = useRef<HTMLDivElement>(null);
  // A second copy follows the list so that it can loop. It is added only when the list is moving.
  const [looping, setLooping] = useState(false);

  useEffect(() => {
    const box = boxRef.current;
    const list = box?.firstElementChild as HTMLElement | null;
    if (!box || !list) return;

    let frame = 0;
    let last = 0;
    let position = box.scrollTop;
    let visible = false;
    let hovered = false;
    let restUntil = 0;

    const tick = (now: number) => {
      const elapsed = last ? Math.min(now - last, 100) : 0;
      last = now;
      const height = list.offsetHeight;
      // Clicking also focuses the box, so only focus from the keyboard holds it still.
      const focused = document.activeElement;
      const tabbing = !!focused && box.contains(focused) && focused.matches(':focus-visible');
      if (hovered || now < restUntil || tabbing) {
        position = box.scrollTop;
      } else {
        position += (elapsed / 1000) * PIXELS_PER_SECOND;
        if (position >= height) position -= height;
        box.scrollTop = position;
      }
      frame = requestAnimationFrame(tick);
    };

    const update = () => {
      const moves = motionAllowed() && list.offsetHeight > box.clientHeight;
      setLooping(moves);
      cancelAnimationFrame(frame);
      last = 0;
      if (moves && visible) {
        position = box.scrollTop;
        frame = requestAnimationFrame(tick);
      }
    };

    const rest = () => {
      restUntil = performance.now() + REST_AFTER_TOUCH;
    };
    const enter = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') hovered = true;
    };
    const leave = () => {
      hovered = false;
    };

    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    seen.observe(box);
    const resized = new ResizeObserver(update);
    resized.observe(list);
    const switched = new MutationObserver(update);
    switched.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    reduced.addEventListener('change', update);
    box.addEventListener('pointerenter', enter);
    box.addEventListener('pointerleave', leave);
    box.addEventListener('wheel', rest, { passive: true });
    box.addEventListener('touchstart', rest, { passive: true });
    box.addEventListener('touchmove', rest, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
      resized.disconnect();
      switched.disconnect();
      reduced.removeEventListener('change', update);
      box.removeEventListener('pointerenter', enter);
      box.removeEventListener('pointerleave', leave);
      box.removeEventListener('wheel', rest);
      box.removeEventListener('touchstart', rest);
      box.removeEventListener('touchmove', rest);
    };
  }, [items.length]);

  return (
    <div ref={boxRef} className="news-scroll" role="region" aria-label="More news, papers and patents" tabIndex={0}>
      <Rows items={items} />
      {looping && <Rows items={items} copy />}
    </div>
  );
}

/** The latest announcement beside a scrolling list of everything else. */
export function NewsSection({ data }: { data: LabData }) {
  const { written, automatic, newestFirst } = getNewsFeed(data);
  const [latest, ...older] = written;
  const rest = [...older, ...automatic].sort(newestFirst);
  if (!latest && rest.length === 0) return null;

  return (
    <section className="section section-raised" id="news">
      <div className="section-heading">
        <h2>News and announcements</h2>
        {rest.length > 0 && <MotionToggle />}
      </div>
      <div className="news-split">
        {latest && (
          <article className="news-feature">
            <p className="when">{latest.label}</p>
            <h3>{latest.title}</h3>
            <p>{latest.summary}</p>
            <NewsLink item={latest} className="button button-light">Read more</NewsLink>
          </article>
        )}
        {rest.length > 0 && <ScrollingList items={rest} />}
      </div>
    </section>
  );
}
