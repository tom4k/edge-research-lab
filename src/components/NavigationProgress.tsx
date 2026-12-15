'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

/** A bar along the top of the window, from the click on an internal link until the new page is shown. */
export function NavigationProgress() {
  const pathname = usePathname();
  const [target, setTarget] = useState<string | null>(null);

  useEffect(() => setTarget(null), [pathname]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element).closest?.('a[href]') as HTMLAnchorElement | null;
      if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return;
      if (link.origin !== window.location.origin) return;
      setTarget(link.pathname);
    };
    // The address has already changed here; the page for it may still be loading.
    const onPopState = () => setTarget(window.location.pathname);
    document.addEventListener('click', onClick, true);
    window.addEventListener('popstate', onPopState);
    return () => {
      document.removeEventListener('click', onClick, true);
      window.removeEventListener('popstate', onPopState);
    };
  }, []);

  const loading = target !== null && target !== pathname;
  return (
    <div role="status">
      {loading && (
        <>
          <div className="navigation-progress" aria-hidden="true" />
          <span className="visually-hidden">Loading page…</span>
        </>
      )}
    </div>
  );
}
