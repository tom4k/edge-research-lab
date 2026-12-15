import React from 'react';
import { HEARTBEAT } from '@/components/Brand';

// How every wait on the site looks. Where motion is not wanted, these fade gently instead of moving.

/** A small ring that sits in front of text, such as inside a button. */
export const Spinner = () => <span className="spinner" aria-hidden="true" />;

interface BusyButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  busy: boolean;
  busyLabel: string;
}

/** A button that shows its work is under way, and cannot be pressed again until it is done. */
export function BusyButton({ busy, busyLabel, disabled, className = 'button', children, ...rest }: BusyButtonProps) {
  return (
    <button {...rest} className={className} disabled={busy || disabled} aria-busy={busy}>
      {busy ? (
        <>
          <Spinner />
          {busyLabel}
        </>
      ) : (
        children
      )}
    </button>
  );
}

/** How far a measured wait has got, from 0 to 1. */
export const ProgressBar = ({ value, label }: { value: number; label: string }) => (
  <progress className="progress-bar" max={1} value={Math.min(1, Math.max(0, value))} aria-label={label} />
);

/** The brand's heartbeat, for an area whose content is still on its way. */
export function PulseLoader({ label, progress }: { label: string; progress?: number }) {
  return (
    <div className="pulse-loader">
      <svg viewBox="89.3 5 94.5 94" aria-hidden="true">
        <polyline points={HEARTBEAT} pathLength={100} />
        <polyline className="pulse-loader-beat" points={HEARTBEAT} pathLength={100} />
      </svg>
      <span role="status">{label}</span>
      {progress !== undefined && <ProgressBar value={progress} label={label} />}
    </div>
  );
}
