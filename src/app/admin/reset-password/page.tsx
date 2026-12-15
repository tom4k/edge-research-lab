'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { BusyButton } from '@/components/Loading';

async function post(url: string, body: unknown): Promise<string | null> {
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (res.ok) return null;
    const data = await res.json().catch(() => ({}));
    return data.error || 'Something went wrong. Please try again.';
  } catch {
    return 'Could not reach the server. Please try again.';
  }
}

/** Without a token in the address it asks for an account; with one it asks for the new password. */
export default function ResetPasswordPage() {
  const [token, setToken] = useState<string | null | undefined>(undefined);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const readToken = () => {
      setToken(new URLSearchParams(window.location.hash.slice(1)).get('token'));
      setDone(false);
      setError(null);
    };
    readToken();
    window.addEventListener('hashchange', readToken);
    return () => window.removeEventListener('hashchange', readToken);
  }, []);

  if (token === undefined) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (token && password !== confirmation) {
      setError('The two passwords are different.');
      return;
    }
    setBusy(true);
    setError(null);
    const failure = token
      ? await post('/api/auth/reset-password', { token, password })
      : await post('/api/auth/forgot-password', { identifier });
    setBusy(false);
    setError(failure);
    setDone(!failure);
  };

  return (
    <div className="page">
      <div className="login-card">
        <span className="eyebrow">Authentication</span>
        <h1>{token ? 'Choose a new password' : 'Reset your password'}</h1>
        {done ? (
          <p role="status">
            {token
              ? 'Your password has been changed. You can sign in with it now.'
              : 'If that account exists, an email with a reset link is on its way. The link works for 30 minutes. Check the spam folder if you do not see it.'}
          </p>
        ) : (
          <>
            {!token && <p>Enter your username or email, and we will email you a link to choose a new password.</p>}
            <form onSubmit={handleSubmit}>
              {token ? (
                <>
                  <div className="field">
                    <label htmlFor="new-password">New password (at least 10 characters)</label>
                    <input
                      className="input"
                      id="new-password"
                      type="password"
                      autoComplete="new-password"
                      minLength={10}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="confirm-password">Repeat new password</label>
                    <input
                      className="input"
                      id="confirm-password"
                      type="password"
                      autoComplete="new-password"
                      required
                      value={confirmation}
                      onChange={(e) => setConfirmation(e.target.value)}
                    />
                  </div>
                </>
              ) : (
                <div className="field">
                  <label htmlFor="reset-account">Username or email</label>
                  <input
                    className="input"
                    id="reset-account"
                    autoComplete="username"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                  />
                </div>
              )}
              {error && (
                <p className="field-error" role="alert">
                  {error}
                </p>
              )}
              <BusyButton type="submit" busy={busy} busyLabel={token ? 'Changing password…' : 'Sending link…'}>
                {token ? 'Change password' : 'Send reset link'}
              </BusyButton>
            </form>
          </>
        )}
        <p>
          {token && error && (
            <>
              <a className="link" href="#">
                Ask for a new link
              </a>
              {' · '}
            </>
          )}
          <Link className="link" href="/admin">
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
