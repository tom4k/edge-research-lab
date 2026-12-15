import type { PDFDocument } from '@cantoo/pdf-lib';

export interface SourceDocument {
  label: string;
  url: string;
}

export interface MergedPart extends SourceDocument {
  page: number; // where the document starts, counted from 1
  problem?: string;
}

/**
 * Builds one PDF in the browser from an applicant's documents, so no combined copy is ever stored.
 * A document that cannot be read gets a page saying so, and is never left out silently.
 */
export async function mergeDocuments(
  documents: SourceDocument[],
  onProgress: (done: number) => void
): Promise<{ pdf: Blob; parts: MergedPart[] }> {
  const { PDFDocument, StandardFonts } = await import('@cantoo/pdf-lib');
  const merged = await PDFDocument.create();
  const font = await merged.embedFont(StandardFonts.Helvetica);
  const parts: MergedPart[] = [];

  const addPdf = async (bytes: ArrayBuffer) => {
    // Many official PDFs are protected against editing but open with an empty password.
    const open = () => PDFDocument.load(bytes, { password: '', updateMetadata: false });
    let source: PDFDocument = await open();
    try {
      // Typed form entries are lost when pages are copied, unless they become part of the page first.
      if (source.getForm().getFields().length) source.getForm().flatten();
    } catch {
      source = await open();
    }
    const pages = await merged.copyPages(source, source.getPageIndices());
    if (!pages.length) throw new Error('No pages');
    pages.forEach((page) => merged.addPage(page));
  };

  const addImage = async (bytes: ArrayBuffer, type: string) => {
    const image = type === 'image/png' ? await merged.embedPng(bytes) : await merged.embedJpg(bytes);
    const page = merged.addPage();
    const { width, height } = image.scaleToFit(page.getWidth() - 100, page.getHeight() - 100);
    page.drawImage(image, { x: (page.getWidth() - width) / 2, y: page.getHeight() - 50 - height, width, height });
  };

  for (const [i, document] of documents.entries()) {
    onProgress(i);
    const part: MergedPart = { ...document, page: merged.getPageCount() + 1 };
    const res = await fetch(document.url);
    if (res.status === 401) throw new Error('Please sign in again.');
    try {
      if (!res.ok) throw new Error('Not available');
      const type = res.headers.get('content-type') || '';
      const bytes = await res.arrayBuffer();
      await (type.startsWith('image/') ? addImage(bytes, type) : addPdf(bytes));
    } catch {
      part.problem = 'Could not be merged. Open it separately.';
      const page = merged.addPage();
      page.drawText(document.label, { x: 50, y: page.getHeight() - 80, size: 18, font });
      page.drawText(part.problem, { x: 50, y: page.getHeight() - 110, size: 12, font });
    }
    parts.push(part);
  }

  const bytes = await merged.save();
  return { pdf: new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' }), parts };
}
