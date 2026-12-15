'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { ApplicantSignIn } from '@/components/ApplicantSignIn';
import { PulseLoader } from '@/components/Loading';
import { RecruitmentForm } from '@/components/RecruitmentForm';
import { ApiError, callApplicantApi } from '@/lib/applicantApi';
import { ApplicantView } from '@/lib/recruitment';

/** Takes an applicant from verifying their email to the form, and then to the receipt. */
export function ApplicationFlow({ directUpload }: { directUpload: boolean }) {
  const [view, setView] = useState<ApplicantView | null>(null);
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [problem, setProblem] = useState('');

  const load = useCallback(async () => {
    setProblem('');
    try {
      const next = await callApplicantApi<ApplicantView>('draft');
      // Signing in again to the same application keeps the open form and anything typed into it.
      setView((prev) => (prev?.state === 'draft' && next.state === 'draft' && prev.uploadId === next.uploadId ? prev : next));
      setNeedsSignIn(false);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) setNeedsSignIn(true);
      else setProblem(err instanceof Error ? err.message : 'Your application could not be loaded.');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const signOut = async () => {
    try {
      await callApplicantApi('session', 'DELETE');
      setView(null);
      setNeedsSignIn(true);
    } catch (err) {
      setProblem(err instanceof Error ? err.message : 'You could not be signed out.');
    }
  };

  if (!view && !needsSignIn && !problem) return <PulseLoader label="Opening the application…" />;

  return (
    <>
      {problem && (
        <div className="empty-state" role="alert">
          {problem}{' '}
          <button className="text-button" onClick={load}>Try again</button>
        </div>
      )}

      {needsSignIn && <ApplicantSignIn initialEmail={view?.email} onVerified={load} />}

      {view && (
        <div hidden={needsSignIn}>
          <p className="applicant-account">
            <span>Signed in as <strong>{view.email}</strong></span>
            <button className="text-button" onClick={signOut}>Sign out</button>
          </p>
          {view.state === 'draft' ? (
            <RecruitmentForm
              key={view.uploadId}
              draft={view}
              directUpload={directUpload}
              onSignInNeeded={() => setNeedsSignIn(true)}
              onSubmitted={setView}
            />
          ) : (
            <div className="admin-panel" role="status" tabIndex={-1} ref={(el) => el?.focus()}>
              <h2>Application submitted</h2>
              <p>
                Thank you, {view.name}. Your application for the post of {view.post} was received on{' '}
                {new Date(view.submittedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'long', timeStyle: 'short' })}.
                It can no longer be changed.
              </p>
              <p>Application ID: <strong>{view.id}</strong></p>
              <p>A confirmation is on its way to your email. Please keep this ID for future reference. Shortlisted candidates will be contacted by email.</p>
            </div>
          )}
        </div>
      )}
    </>
  );
}
