'use client';

import React, { useState } from 'react';

/** Lets visitors stop the moving orbit. Hidden when their device already asks for less motion. */
export function MotionToggle() {
  const [paused, setPaused] = useState(
    () => typeof document !== 'undefined' && document.documentElement.dataset.motion === 'off'
  );
  const toggle = () => {
    document.documentElement.dataset.motion = paused ? 'on' : 'off';
    setPaused(!paused);
  };
  return (
    <button type="button" className="motion-toggle" onClick={toggle} suppressHydrationWarning>
      <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" fill="currentColor">
        {paused ? <path d="M2 1l9 5-9 5z" /> : <path d="M2 1h3v10H2zM7 1h3v10H7z" />}
      </svg>
      {paused ? 'Play motion' : 'Pause motion'}
    </button>
  );
}
