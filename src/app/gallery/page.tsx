'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useData } from '@/context/DataContext';
import { LoadingImage } from '@/components/LoadingImage';
import { PageGuard } from '@/components/PageGuard';
import { PulseLoader } from '@/components/Loading';
import { PageHeading } from '@/components/PageHeading';
import { GalleryItem } from '@/lib/types';

export default function GalleryPage() {
  const { data } = useData();
  const [activeLightboxIndex, setActiveLightboxIndex] = useState<number | null>(null);
  const [isZoomed, setIsZoomed] = useState(false);
  const [mounted, setMounted] = useState(false);

  const galleryItems: GalleryItem[] = data.gallery || [];

  useEffect(() => {
    setMounted(true);
  }, []);

  const openLightbox = (index: number) => {
    setIsZoomed(false);
    setActiveLightboxIndex(index);
  };

  const closeLightbox = () => {
    setIsZoomed(false);
    setActiveLightboxIndex(null);
  };

  // Keyboard navigation for Lightbox
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (activeLightboxIndex === null) return;
      if (e.key === 'Escape') {
        closeLightbox();
      } else if (e.key === 'ArrowRight') {
        setIsZoomed(false);
        setActiveLightboxIndex((prev) =>
          prev !== null && prev < galleryItems.length - 1 ? prev + 1 : 0
        );
      } else if (e.key === 'ArrowLeft') {
        setIsZoomed(false);
        setActiveLightboxIndex((prev) =>
          prev !== null && prev > 0 ? prev - 1 : galleryItems.length - 1
        );
      }
    },
    [activeLightboxIndex, galleryItems.length]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // Lock body scroll when lightbox is open
  useEffect(() => {
    if (activeLightboxIndex !== null) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [activeLightboxIndex]);

  const activeItem = activeLightboxIndex !== null ? galleryItems[activeLightboxIndex] : null;

  return (
    <PageGuard pageKey="gallery" title="Gallery">
      <>
        <PageHeading title="Gallery">
          <p>Photographs of the lab, our testbeds, field trials and events.</p>
        </PageHeading>

        <section className="section section-first">
          {galleryItems.length === 0 ? (
            <div className="empty-state">No photos have been added yet.</div>
          ) : (
            <div className="gallery-grid">
              {galleryItems.map((item, index) => (
                <button
                  type="button"
                  key={item.id}
                  className="gallery-card"
                  onClick={() => openLightbox(index)}
                  aria-label={`View larger: ${item.title || 'photo'}`}
                >
                  <LoadingImage src={item.imageUrl} alt={item.caption || item.title || 'Gallery photo'} className="gallery-thumb-img" loading="lazy" />
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Lightbox Modal — Rendered via Portal directly to body to bypass any ancestor stacking contexts */}
        {mounted &&
          activeItem &&
          activeLightboxIndex !== null &&
          createPortal(
            <div
              className="lightbox-backdrop"
              onClick={closeLightbox}
              role="dialog"
              aria-modal="true"
              aria-label="Photo viewer"
            >
              {/* Close Button — Permanently visible at top right */}
              <button
                type="button"
                className="lightbox-close-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  closeLightbox();
                }}
                aria-label="Close photo viewer"
                title="Close (Esc)"
              >
                ✕
              </button>

              {/* Previous Button */}
              {galleryItems.length > 1 && (
                <button
                  type="button"
                  className="lightbox-nav-btn lightbox-prev"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsZoomed(false);
                    setActiveLightboxIndex(
                      activeLightboxIndex > 0
                        ? activeLightboxIndex - 1
                        : galleryItems.length - 1
                    );
                  }}
                  aria-label="Previous photo"
                  title="Previous (Left arrow)"
                >
                  ‹
                </button>
              )}

              {/* Centered Large Image */}
              <div
                className="lightbox-content"
                onClick={closeLightbox}
              >
                <div
                  className="lightbox-img-wrapper"
                  onClick={(e) => e.stopPropagation()}
                >
                  <LoadingImage
                    src={activeItem.imageUrl}
                    alt={activeItem.caption || activeItem.title || 'Gallery photo'}
                    className={`lightbox-img ${isZoomed ? 'zoomed' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsZoomed((prev) => !prev);
                    }}
                    title={isZoomed ? 'Click to reset zoom' : 'Click to zoom in'}
                  />
                  <PulseLoader label="Loading photo…" />
                </div>
              </div>

              {/* Next Button */}
              {galleryItems.length > 1 && (
                <button
                  type="button"
                  className="lightbox-nav-btn lightbox-next"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsZoomed(false);
                    setActiveLightboxIndex(
                      activeLightboxIndex < galleryItems.length - 1
                        ? activeLightboxIndex + 1
                        : 0
                    );
                  }}
                  aria-label="Next photo"
                  title="Next (Right arrow)"
                >
                  ›
                </button>
              )}
            </div>,
            document.body
          )}
      </>
    </PageGuard>
  );
}
