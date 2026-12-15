import React from 'react';
import { LoadingImage } from '@/components/LoadingImage';

const initials = (name: string) =>
  name.replace(/^(dr|prof|mr|ms|mrs)\.?\s+/i, '').split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase();

export function Portrait({ src, name, style }: { src?: string; name: string; style?: React.CSSProperties }) {
  return (
    <div className="portrait" style={style}>
      {src ? <LoadingImage src={src} alt={name} loading="lazy" /> : <span aria-hidden="true">{initials(name)}</span>}
    </div>
  );
}
