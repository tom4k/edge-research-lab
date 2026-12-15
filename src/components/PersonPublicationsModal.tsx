'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Publication } from '@/lib/types';
import { PublicationRow } from '@/components/PublicationRow';

interface PersonPublicationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  personName: string;
  publications: Publication[];
}

export function PersonPublicationsModal({
  isOpen,
  onClose,
  personName,
  publications
}: PersonPublicationsModalProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedYear, setSelectedYear] = useState('All');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Prevent background scrolling while modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const years = useMemo(() => {
    const list = Array.from(new Set(publications.map((p) => p.year).filter(Boolean))).sort().reverse();
    return ['All', ...list];
  }, [publications]);

  const filtered = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return [...publications]
      .sort((a, b) => Number(b.year || 0) - Number(a.year || 0))
      .filter((p) => {
        const matchesYear = selectedYear === 'All' || p.year === selectedYear;
        const matchesQuery = !q || `${p.title} ${p.authors} ${p.venue}`.toLowerCase().includes(q);
        return matchesYear && matchesQuery;
      });
  }, [publications, searchTerm, selectedYear]);

  if (!isOpen || !mounted) return null;

  const modalContent = (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="person-publications-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2 id="person-publications-title">{personName}</h2>
            <p className="note">
              {filtered.length === publications.length
                ? `${publications.length} publications`
                : `${filtered.length} of ${publications.length} publications`}
            </p>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close" autoFocus>
            ×
          </button>
        </div>

        <div className="toolbar">
          <input
            className="input"
            type="search"
            aria-label="Search publications"
            placeholder="Search by title, author or venue"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <select className="select" aria-label="Year" value={selectedYear} onChange={(e) => setSelectedYear(e.target.value)}>
            {years.map((y) => <option key={y} value={y}>{y === 'All' ? 'All years' : y}</option>)}
          </select>
        </div>

        {filtered.length > 0 ? (
          <ul className="rows">
            {filtered.map((pub) => <PublicationRow key={pub.id} pub={pub} showYear />)}
          </ul>
        ) : (
          <div className="empty-state">No publications found.</div>
        )}
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
