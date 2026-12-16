'use client';

import React, { useEffect, useState } from 'react';
import { AdminModal } from '@/components/AdminModal';
import { BusyButton, PulseLoader } from '@/components/Loading';
import { PdfPages, needsDrawnPages } from '@/components/PdfPages';
import { MergedPart, SourceDocument, mergeDocuments } from '@/lib/mergeDocuments';

interface Props {
  title: string;
  note: string;
  fileName: string;
  documents: SourceDocument[];
  verified: string | null; // who verified and when
  onVerify: (verified: boolean) => Promise<void>;
  onClose: () => void;
}

/** Shows all of an applicant's documents as one PDF, with a button to mark them as verified. */
export function ApplicationDocuments({ title, note, fileName, documents, verified, onVerify, onClose }: Props) {
  const [initialDocuments] = useState(documents);
  const [merged, setMerged] = useState<{ url: string; parts: MergedPart[] } | null>(null);
  const [target, setTarget] = useState({ page: 1 });
  const [progress, setProgress] = useState(0);
  const [problem, setProblem] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let url = '';
    let cancelled = false;
    mergeDocuments(initialDocuments, (done) => !cancelled && setProgress(done))
      .then(({ pdf, parts }) => {
        if (cancelled) return;
        url = URL.createObjectURL(pdf);
        setMerged({ url, parts });
      })
      .catch((err: Error) => !cancelled && setProblem(err.message || 'The documents could not be loaded.'));
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [initialDocuments]);

  const changeVerified = async (value: boolean) => {
    setSaving(true);
    await onVerify(value);
    setSaving(false);
  };

  return (
    <AdminModal className="application-documents" title={title} note={note} onClose={onClose}>
      {!merged && (
        <div className="empty-state">
          {problem ? (
            <span role="alert">{problem}</span>
          ) : (
            <PulseLoader
              label={`Merging document ${progress + 1} of ${initialDocuments.length}…`}
              progress={progress / initialDocuments.length}
            />
          )}
        </div>
      )}

      {merged && (
        <div className="application-documents-body">
          <nav aria-label="Documents in this PDF">
            {/* A list beside the pages on a computer, and a menu above them on a phone. */}
            <select
              className="select"
              aria-label="Go to a document"
              value={merged.parts.findLastIndex((part) => part.page <= target.page)}
              onChange={(e) => setTarget({ page: merged.parts[Number(e.target.value)].page })}
            >
              {merged.parts.map((part, i) => (
                <option key={part.url} value={i}>
                  {i + 1}. {part.label}
                </option>
              ))}
            </select>
            <ol>
              {merged.parts.map((part) => (
                <li key={part.url} className={part.problem ? 'has-problem' : ''}>
                  <button className="text-button" onClick={() => setTarget({ page: part.page })}>
                    {part.label}
                  </button>
                  {part.problem && (
                    <span className="field-error">
                      {part.problem}{' '}
                      <a href={part.url} target="_blank" rel="noreferrer">
                        Open
                      </a>
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
          {needsDrawnPages() ? (
            <PdfPages url={merged.url} target={target} />
          ) : (
            // The key reloads the viewer, which otherwise ignores a change of page.
            <iframe key={target.page} src={`${merged.url}#page=${target.page}`} title="All documents as one PDF" />
          )}
        </div>
      )}

      <div className="application-documents-footer">
        <span role="status">{verified ? `✓ Verified by ${verified}` : 'Not verified yet'}</span>
        {merged && (
          <a className="button button-small button-outline" href={merged.url} download={fileName}>
            Download PDF
          </a>
        )}
        {verified ? (
          <BusyButton className="button button-small button-secondary" busy={saving} busyLabel="Removing…" onClick={() => changeVerified(false)}>
            Remove verification
          </BusyButton>
        ) : (
          <BusyButton className="button button-small" busy={saving} busyLabel="Saving…" disabled={!merged} onClick={() => changeVerified(true)}>
            Verify documents
          </BusyButton>
        )}
      </div>
    </AdminModal>
  );
}
