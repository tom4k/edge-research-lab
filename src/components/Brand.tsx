import React from 'react';
import { ResearchArea } from '@/lib/types';

export const THEME_ICONS = ['Edge', 'Cloud', 'AI', 'Community'] as const;
export type ThemeIconName = (typeof THEME_ICONS)[number];

// Research areas saved before the rebrand use two-letter codes.
const OLD_CODES: Record<string, ThemeIconName> = {
  EI: 'Edge', VE: 'Edge', UA: 'Edge', '5G': 'Edge', IOT: 'Edge',
  FD: 'Cloud', RO: 'Cloud', CE: 'Cloud',
  ML: 'AI', SEC: 'AI', SYS: 'AI'
};

export function iconFor(area: Pick<ResearchArea, 'icon'>, index = 0): ThemeIconName {
  const known = THEME_ICONS.find((name) => name === area.icon);
  return known || OLD_CODES[area.icon] || THEME_ICONS[index % THEME_ICONS.length];
}

const PATHS: Record<ThemeIconName, React.ReactNode> = {
  Edge: (
    <>
      <circle className="fill" cx="12" cy="9" r="1.6" />
      <path d="M8.8 5.8a4.5 4.5 0 0 0 0 6.4M15.2 5.8a4.5 4.5 0 0 1 0 6.4M6 3a8.5 8.5 0 0 0 0 12M18 3a8.5 8.5 0 0 1 0 12M12 11 8.5 21.5M12 11l3.5 10.5M9.6 18h4.8" />
    </>
  ),
  Cloud: (
    <path d="M7 18.5h10.5a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.6 9.7 4.4 4.4 0 0 0 7 18.5zM9.5 13.2h5M9.5 15.8h5" />
  ),
  AI: (
    <>
      <rect x="6" y="6" width="12" height="12" rx="2" />
      <path d="M9.5 3v3M12 3v3M14.5 3v3M9.5 18v3M12 18v3M14.5 18v3M3 9.5h3M3 12h3M3 14.5h3M18 9.5h3M18 12h3M18 14.5h3M9 15l1.6-6 1.6 6M9.5 13.3h2.2M14.6 9v6" />
    </>
  ),
  Community: (
    <>
      <circle cx="8" cy="6.8" r="2.3" />
      <path d="M3.8 16c0-2.6 1.9-4.5 4.2-4.5s4.2 1.9 4.2 4.5" />
      <circle cx="15.8" cy="6.8" r="2.3" />
      <path d="M13.9 11.9a4.3 4.3 0 0 1 1.9-.4c2 0 3.6 1.3 4.1 3.2" />
      <path className="leaf" d="M13.6 22c0-3.3 2.5-5.6 6.6-5.6 0 3.3-2.5 5.6-6.6 5.6zM13.6 22l3.4-3.1" />
    </>
  )
};

export function ThemeIcon({ name, size = 44 }: { name: ThemeIconName; size?: number }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      {PATHS[name]}
    </svg>
  );
}

/** A picture with one file for each theme. Only the one for the current theme is shown. */
export function Themed({ light, dark, alt, className = '' }: { light: string; dark: string; alt: string; className?: string }) {
  return (
    <>
      <img className={`on-light ${className}`} src={light} alt={alt} />
      <img className={`on-dark ${className}`} src={dark} alt={alt} />
    </>
  );
}

export const HEARTBEAT = '89.3,67.7 112,67.7 117.6,75.7 127.3,12 139.4,92 148.2,54.7 153.9,67.7 183.8,67.7';

/** The header logo: the orbit, PULSE and IIIT Kottayam. A light runs along its heartbeat line once on arrival, and again on hover. */
export const HeaderLogo = () => (
  <>
    <Themed className="brand-orbit" light="/brand/orbit-color.svg" dark="/brand/orbit-reverse.svg" alt="" />
    <span className="brand-word">
      <Themed light="/brand/word-iiit-color.svg" dark="/brand/word-iiit-reverse.svg" alt="PULSE, IIIT Kottayam" />
      <svg className="wordmark-beat" viewBox="4.5 6 425 136" aria-hidden="true">
        <polyline points={HEARTBEAT} pathLength={100} />
      </svg>
    </span>
  </>
);

/** A rule with the brand's heartbeat in it. */
export const PulseLine = () => (
  <div className="pulse-line" aria-hidden="true">
    <svg viewBox="89.3 5 94.5 94">
      <polyline points={HEARTBEAT} pathLength={100} />
      <polyline className="beat" points={HEARTBEAT} pathLength={100} />
    </svg>
  </div>
);

export const Globe = ({ alt, className }: { alt: string; className?: string }) => (
  <Themed light="/brand/globe-light.svg" dark="/brand/globe-dark.svg" alt={alt} className={className} />
);

/** Rounded so the server and the browser write the same style text. */
const round = (n: number) => Math.round(n * 100) / 100;

/** A point on a circle, with angles measured anticlockwise from the right. */
export function pointOn(cx: number, cy: number, radius: number, degrees: number) {
  const a = (degrees * Math.PI) / 180;
  return { x: round(cx + radius * Math.cos(a)), y: round(cy - radius * Math.sin(a)) };
}

/** Spreads items evenly from the left of an arc to the right. */
export function spread(count: number, from: number, to: number) {
  if (count === 1) return [90];
  return Array.from({ length: count }, (_, i) => from + ((to - from) * i) / (count - 1));
}

export const between = (angles: number[]) => angles.slice(1).map((angle, i) => (angle + angles[i]) / 2);
