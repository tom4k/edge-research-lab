'use client';

import React, { useEffect, useRef, useState } from 'react';
import { BusyButton, PulseLoader } from '@/components/Loading';
import { MergedPart, SourceDocument, mergeDocuments } from '@/lib/mergeDocuments';

interface Props {
  title: string;
  fileName: string;
  documents: SourceDocument[];
  verified: string | null; // who verified and when
  onVerify: (verified: boolean) => Promise<void>;
  onClose: () => void;
}

/** Shows all of an applicant's documents as one PDF, with a button to mark them as verified. */
export function ApplicationDocuments({ title, fileName, documents, verified, onVerify, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [initialDocuments] = useState(documents);
  const [merged, setMerged] = useState<{ url: string; parts: MergedPart[] } | null>(null);
  const [page, setPage] = useState(1);
  const [progress, setProgress] = useState(0);
  const [problem, setProblem] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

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
    <dialog ref={dialogRef} className="modal application-documents" aria-labelledby="application-documents-title" onClose={onClose}>
      <div className="modal-header">
        <h2 id="application-documents-title">{title}</h2>
        <button className="icon-button" aria-label="Close" onClick={() => dialogRef.current?.close()}>
          ×
        </button>
      </div>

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
            <ol>
              {merged.parts.map((part) => (
                <li key={part.url}>
                  <button className="text-button" onClick={() => setPage(part.page)}>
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
          {/* The key reloads the viewer, which otherwise ignores a change of page. */}
          <iframe key={page} src={`${merged.url}#page=${page}`} title="All documents as one PDF" />
        </div>
      )}

      <div className="application-documents-footer">
        <span role="status">{verified ? `✓ Verified by ${verified}` : 'Not verified yet'}</span>
        {merged && (
          <a className="button button-small button-outline" href={merged.url} download={fileName}>
            Download merged PDF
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
    </dialog>
  );
}
