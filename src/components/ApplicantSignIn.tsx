'use client';

import React, { useEffect, useState } from 'react';
import { BusyButton } from '@/components/Loading';
import { callApplicantApi } from '@/lib/applicantApi';

const RESEND_SECONDS = 60;

/** Asks for an email address, then for the code sent to it. */
export function ApplicantSignIn({ initialEmail = '', onVerified }: { initialEmail?: string; onVerified: () => Promise<void> }) {
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState('');
  const [isSent, setIsSent] = useState(false);
  const [wait, setWait] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const sendCode = () =>
    run(async () => {
      await callApplicantApi('code', 'POST', { email });
      setCode('');
      setIsSent(true);
      setWait(RESEND_SECONDS);
    });

  const verify = () =>
    run(async () => {
      await callApplicantApi('session', 'POST', { email, code });
      await onVerified();
    });

  return (
    <div className="login-card applicant-sign-in">
      <h2>{isSent ? 'Enter the code' : 'Verify your email'}</h2>
      <p role="status">
        {isSent ? (
          <>We sent a 6-digit code to <strong>{email.trim()}</strong>. It works for 10 minutes. Check the spam folder if you do not see it.</>
        ) : (
          'Enter your email ID and we will send you a code. Use the same email ID later to continue a saved application.'
        )}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          (isSent ? verify : sendCode)();
        }}
      >
        {isSent ? (
          <div className="field">
            <label htmlFor="applicant-code">6-digit code</label>
            <input
              className="input applicant-code"
              id="applicant-code"
              key="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={7}
              required
              autoFocus
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          </div>
        ) : (
          <div className="field">
            <label htmlFor="applicant-email">Email ID</label>
            <input
              className="input"
              id="applicant-email"
              key="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
        )}
        {error && <p className="field-error" role="alert">{error}</p>}
        <BusyButton type="submit" busy={busy} busyLabel="Please wait…">
          {isSent ? 'Continue to the application' : 'Send code'}
        </BusyButton>
      </form>
      {isSent && (
        <p className="applicant-sign-in-options">
          <button className="text-button" type="button" disabled={busy || wait > 0} onClick={sendCode}>
            {wait > 0 ? `Send a new code in ${wait} s` : 'Send a new code'}
          </button>
          <button className="text-button" type="button" disabled={busy} onClick={() => { setIsSent(false); setError(''); }}>
            Use a different email
          </button>
        </p>
      )}
    </div>
  );
}
