'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { AdminIcon } from '@/components/AdminIcon';
import { PulseLoader } from '@/components/Loading';

const ZOOMS = [1, 1.5, 2, 3];
// Phones refuse to draw larger pictures than this.
const MAX_PIXELS = 12_000_000;

/** Phones and tablets show at most the first page of a PDF inside a page, so there the pages are drawn here. */
export const needsDrawnPages = () => navigator.pdfViewerEnabled === false || window.matchMedia('(pointer: coarse)').matches;

async function openPdf(url: string) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/legacy/build/pdf.worker.min.mjs', import.meta.url).toString();
  // The fonts are for PDFs that rely on the reader to have them, such as the tick marks of form fields.
  return pdfjs.getDocument({ url, isEvalSupported: false, standardFontDataUrl: '/pdfjs/standard_fonts/' });
}

interface PdfPagesProps {
  url: string;
  /** The page to go to. A new object goes there again, even for the same page. */
  target: { page: number };
}

/** Every page of a PDF, one under the other, with buttons to enlarge them. */
export function PdfPages({ url, target }: PdfPagesProps) {
  const scroller = useRef<HTMLDivElement>(null);
  const [pdf, setPdf] = useState<{ document: PDFDocumentProxy; ratios: number[] } | null>(null);
  const [problem, setProblem] = useState(false);
  const [zoom, setZoom] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let destroy = () => {};
    openPdf(url)
      .then(async (task) => {
        // Closing early rejects this promise, which is not an error.
        task.promise.catch(() => {});
        destroy = () => void task.destroy();
        if (cancelled) return destroy();
        const document = await task.promise;
        // With every page's shape known from the start, jumping to a page lands in the right place.
        const ratios = await Promise.all(
          Array.from({ length: document.numPages }, async (_, i) => {
            const { width, height } = (await document.getPage(i + 1)).getViewport({ scale: 1 });
            return width / height;
          })
        );
        if (!cancelled) setPdf({ document, ratios });
      })
      .catch((error) => {
        if (cancelled) return;
        console.error('The PDF could not be shown:', error);
        setProblem(true);
      });
    return () => {
      cancelled = true;
      destroy();
    };
  }, [url]);

  useEffect(() => {
    const box = scroller.current;
    const page = box?.querySelector<HTMLElement>(`[data-page="${target.page}"]`);
    if (box && page) box.scrollTo({ top: page.offsetTop - 8, behavior: 'instant' });
  }, [target, pdf]);

  const changeZoom = (next: number) => {
    const box = scroller.current;
    if (box) {
      // Keeps the middle of the view in the middle.
      const grow = ZOOMS[next] / ZOOMS[zoom];
      const left = (box.scrollLeft + box.clientWidth / 2) * grow - box.clientWidth / 2;
      const top = (box.scrollTop + box.clientHeight / 2) * grow - box.clientHeight / 2;
      requestAnimationFrame(() => box.scrollTo({ left, top, behavior: 'instant' }));
    }
    setZoom(next);
  };

  if (problem) return <div className="empty-state" role="alert">The pages could not be shown here. Use the download button instead.</div>;
  if (!pdf) return <PulseLoader label="Preparing the pages…" />;

  return (
    <div className="pdf-viewer">
      <div ref={scroller} className="pdf-scroller" tabIndex={0} role="region" aria-label="All documents as one PDF">
        <div className="pdf-pages" style={{ width: `${ZOOMS[zoom] * 100}%` }}>
          {pdf.ratios.map((ratio, i) => (
            <PdfPage key={i} document={pdf.document} number={i + 1} total={pdf.ratios.length} ratio={ratio} zoom={zoom} />
          ))}
        </div>
      </div>
      <div className="pdf-zoom">
        <button type="button" className="icon-button" aria-label="Make smaller" disabled={zoom === 0} onClick={() => changeZoom(zoom - 1)}>
          <AdminIcon name="zoomOut" />
        </button>
        <button type="button" className="icon-button" aria-label="Make larger" disabled={zoom === ZOOMS.length - 1} onClick={() => changeZoom(zoom + 1)}>
          <AdminIcon name="zoomIn" />
        </button>
      </div>
    </div>
  );
}

/** One page. It is drawn when it comes near the screen and cleared when it leaves, to save memory. */
function PdfPage({ document, number, total, ratio, zoom }: { document: PDFDocumentProxy; number: number; total: number; ratio: number; zoom: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isNear, setIsNear] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new IntersectionObserver(([entry]) => setIsNear(entry.isIntersecting), {
      root: canvas.closest('.pdf-scroller'),
      rootMargin: '100% 0px'
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !isNear) return;
    let stop = () => {};
    let cancelled = false;
    document
      .getPage(number)
      .then(async (page) => {
        if (cancelled) return;
        const base = page.getViewport({ scale: 1 });
        const wanted = (canvas.clientWidth * Math.min(window.devicePixelRatio || 1, 2)) / base.width;
        const scale = Math.min(wanted, Math.sqrt(MAX_PIXELS / (base.width * base.height)));
        const viewport = page.getViewport({ scale });
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        const task = page.render({ canvasContext: canvas.getContext('2d')!, viewport });
        stop = () => task.cancel();
        await task.promise;
      })
      .catch((error) => {
        if (!cancelled) console.error(`Page ${number} could not be drawn:`, error);
      });
    return () => {
      cancelled = true;
      stop();
      canvas.width = canvas.height = 0;
    };
  }, [document, number, isNear, zoom]);

  return <canvas ref={canvasRef} data-page={number} role="img" aria-label={`Page ${number} of ${total}`} style={{ aspectRatio: ratio }} />;
}
