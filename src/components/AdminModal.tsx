'use client';

import React, { useEffect, useId, useRef } from 'react';
import { AdminIcon } from '@/components/AdminIcon';

interface AdminModalProps {
  title: string;
  /** A line under the title. */
  note?: string;
  className?: string;
  /** Ask before closing once something was typed or chosen. */
  isForm?: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), iframe, [tabindex="0"]';

/**
 * A dialog of the console. It fills the screen on a phone. It is not a <dialog>, because the browser
 * draws those above the messages and the "Saving…" note, which must stay visible.
 */
export function AdminModal({ title, note, className = '', isForm = false, onClose, children }: AdminModalProps) {
  const titleId = useId();
  const box = useRef<HTMLDivElement>(null);
  const isChanged = useRef(false);

  const close = () => {
    if (isForm && isChanged.current && !confirm('Close without saving your changes?')) return;
    onClose();
  };

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    document.documentElement.classList.add('scroll-locked');
    box.current?.focus();
    return () => {
      document.documentElement.classList.remove('scroll-locked');
      opener?.focus?.();
    };
  }, []);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      close();
    }
    if (e.key !== 'Tab' || !box.current) return;
    const stops = [...box.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.getClientRects().length);
    const first = stops[0];
    const last = stops[stops.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === box.current)) {
      e.preventDefault();
      last?.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first?.focus();
    }
  };

  return (
    // On press, not on click: selecting text and letting go outside the box is not a wish to close it.
    <div className="admin-modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div
        ref={box}
        className={`admin-modal ${className}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        onChange={() => {
          isChanged.current = true;
        }}
      >
        <div className="admin-modal-header">
          <div>
            <h2 id={titleId}>{title}</h2>
            {note && <p>{note}</p>}
          </div>
          <button type="button" className="icon-button" aria-label="Close" onClick={close}>
            <AdminIcon name="close" />
          </button>
        </div>
        <div className="admin-modal-body">{children}</div>
      </div>
    </div>
  );
}
