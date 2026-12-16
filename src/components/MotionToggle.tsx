'use client';

import React, { useSyncExternalStore } from 'react';

// The choice is an attribute on <html>, so every button on the page and the CSS agree on it.
const subscribe = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
  return () => observer.disconnect();
};
const isPaused = () => document.documentElement.dataset.motion === 'off';

/** Lets visitors stop everything that keeps moving. Hidden when their device already asks for less motion. */
export function MotionToggle() {
  const paused = useSyncExternalStore(subscribe, isPaused, () => false);
  const label = paused ? 'Play motion' : 'Pause motion';
  return (
    <button
      type="button"
      className="motion-toggle"
      aria-label={label}
      title={label}
      onClick={() => {
        document.documentElement.dataset.motion = paused ? 'on' : 'off';
      }}
    >
      <svg viewBox="0 0 12 12" width="14" height="14" aria-hidden="true" fill="currentColor">
        {paused ? <path d="M2 1l9 5-9 5z" /> : <path d="M2 1h3v10H2zM7 1h3v10H7z" />}
      </svg>
    </button>
  );
}
