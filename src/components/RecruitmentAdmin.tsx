'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useToast } from '@/context/ToastContext';
import { BusyButton, PulseLoader, Spinner } from '@/components/Loading';
import { ApplicationDocuments } from '@/components/ApplicationDocuments';
import {
  Application,
  ApplicationFilters,
  FILTER_CHOICES,
  NO_FILTERS,
  applicationsToCsv,
  countByPost,
  filterApplications
} from '@/lib/applicationFilters';
import { APPLICATION_STATUSES, DOCUMENT_FIELDS, MAX_NOTIFY_EMAILS, RecruitmentSettings } from '@/lib/recruitment';

interface Loaded {
  settings: RecruitmentSettings;
  storageReady: boolean;
  applications: Application[];
}

async function callApi(url: string, method = 'GET', body?: unknown) {
  const res = await fetch(url, {
    method,
    ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {})
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

const API = '/api/recruitment/applications';

const formatTime = (value: string) =>
  new Date(value).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });

export function RecruitmentAdmin() {
  const { toast } = useToast();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [problem, setProblem] = useState('');
  const [filters, setFilters] = useState<ApplicationFilters>(NO_FILTERS);
  const [openId, setOpenId] = useState<string | null>(null);
  // Which change is being saved: 'settings', or an action and an application's ID.
  const [busy, setBusy] = useState<string | null>(null);
  const [reviewId, setReviewId] = useState<string | null>(null);

  const load = useCallback(
    () =>
      callApi(API)
        .then(setLoaded)
        .catch((err: Error) => setProblem(err.message)),
    []
  );
  useEffect(() => {
    load();
  }, [load]);

  const run = async (key: string, action: () => Promise<unknown>, message: string) => {
    setBusy(key);
    try {
      await action();
      // The list shows the change only once it has been read again.
      await load();
      toast(message);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setBusy(null);
    }
  };

  const saveSettings = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    run(
      'settings',
      () =>
        callApi('/api/recruitment/settings', 'PUT', {
          acceptingApplications: form.get('accepting') === 'yes',
          closesOn: form.get('closesOn'),
          notice: form.get('notice'),
          notifyEmails: form.get('notifyEmails')
        }),
      'Recruitment settings saved'
    );
  };

  const remove = (application: Application) => {
    if (!confirm(`Permanently delete the application from ${application.name} and all its documents? This cannot be undone.`)) return;
    setOpenId(null);
    run(`delete ${application.id}`, () => callApi(`${API}/${application.id}`, 'DELETE'), 'Application deleted');
  };

  const reviewed = loaded?.applications.find((a) => a.id === reviewId);

  const applications = loaded?.applications ?? [];
  const visible = filterApplications(applications, filters);
  const isFiltered = Object.values(filters).some(Boolean);
  const setFilter = (key: keyof ApplicationFilters, value: string) => setFilters((prev) => ({ ...prev, [key]: value }));

  const downloadCsv = () => {
    const url = URL.createObjectURL(applicationsToCsv(visible));
    const link = document.createElement('a');
    link.href = url;
    link.download = `recruitment-applications${filters.post ? `-${filters.post}` : ''}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="admin-topbar">
        <div>
          <span className="eyebrow">JRF / SRF</span>
          <h1>Recruitment</h1>
        </div>
        {visible.length > 0 && (
          <button className="button button-outline" onClick={downloadCsv}>
            Download {isFiltered ? 'these' : 'all'} as CSV
          </button>
        )}
      </div>

      {!loaded && (
        <div className="empty-state">
          {problem ? <span role="alert">{problem}</span> : <PulseLoader label="Loading applications…" />}
        </div>
      )}

      {loaded && (
        <>
          {!loaded.storageReady && (
            <div className="recruitment-notice" role="alert">
              Private document storage is not connected, so the application form stays closed.
            </div>
          )}

          <form className="admin-panel admin-form" onSubmit={saveSettings}>
            <div className="field">
              <label htmlFor="recruitment-accepting">Applications</label>
              <select
                className="select"
                id="recruitment-accepting"
                name="accepting"
                defaultValue={loaded.settings.acceptingApplications ? 'yes' : 'no'}
              >
                <option value="yes">Open until the closing date</option>
                <option value="no">Closed</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="recruitment-closes">Last date to apply (end of day, Indian time)</label>
              <input
                className="input"
                id="recruitment-closes"
                name="closesOn"
                type="date"
                defaultValue={loaded.settings.closesOn}
                required
              />
            </div>
            <div className="field span-2">
              <label htmlFor="recruitment-notice">Notice at the top of the page (optional)</label>
              <textarea
                className="textarea"
                id="recruitment-notice"
                name="notice"
                maxLength={1000}
                defaultValue={loaded.settings.notice}
                placeholder="e.g. The last date to apply has been extended."
              />
            </div>
            <div className="field span-2">
              <label htmlFor="recruitment-notify">Email these addresses about each new application (optional)</label>
              <input
                className="input"
                id="recruitment-notify"
                name="notifyEmails"
                defaultValue={loaded.settings.notifyEmails}
                placeholder="e.g. name@iiitkottayam.ac.in, another@iiitkottayam.ac.in"
                aria-describedby="recruitment-notify-hint"
              />
              <small id="recruitment-notify-hint">
                Separate up to {MAX_NOTIFY_EMAILS} addresses with commas. The email gives the post and application ID only.
              </small>
            </div>
            <div className="span-2">
              <BusyButton type="submit" busy={busy === 'settings'} busyLabel="Saving…" disabled={!!busy}>
                Save
              </BusyButton>
            </div>
          </form>

          <div className="admin-table-wrapper">
            <div className="application-filters" role="search" aria-label="Filter applications">
              <div className="application-positions" role="group" aria-label="Position">
                {[{ post: '', count: applications.length }, ...countByPost(applications)].map(({ post, count }) => (
                  <button
                    key={post}
                    className={`button button-small ${filters.post === post ? '' : 'button-outline'}`}
                    aria-pressed={filters.post === post}
                    onClick={() => setFilter('post', post)}
                  >
                    {post || 'All positions'} ({count})
                  </button>
                ))}
              </div>
              <div className="application-filter-fields">
                <div className="field">
                  <label htmlFor="filter-search">Search</label>
                  <input
                    className="input"
                    id="filter-search"
                    type="search"
                    placeholder="Name, phone or ID"
                    value={filters.search}
                    onChange={(e) => setFilter('search', e.target.value)}
                  />
                </div>
                {FILTER_CHOICES.map(({ key, label, options }) => (
                  <div className="field" key={key}>
                    <label htmlFor={`filter-${key}`}>{label}</label>
                    <select
                      className="select"
                      id={`filter-${key}`}
                      value={filters[key]}
                      onChange={(e) => setFilter(key, e.target.value)}
                    >
                      <option value="">All</option>
                      {options.map((option) => <option key={option}>{option}</option>)}
                    </select>
                  </div>
                ))}
                {(['from', 'to'] as const).map((key) => (
                  <div className="field" key={key}>
                    <label htmlFor={`filter-${key}`}>Submitted {key}</label>
                    <input
                      className="input"
                      id={`filter-${key}`}
                      type="date"
                      value={filters[key]}
                      onChange={(e) => setFilter(key, e.target.value)}
                    />
                  </div>
                ))}
              </div>
              <div className="application-filter-summary">
                <span role="status">
                  Showing {visible.length} of {applications.length} applications
                </span>
                {isFiltered && (
                  <button className="button button-small button-outline" onClick={() => setFilters(NO_FILTERS)}>
                    Clear filters
                  </button>
                )}
              </div>
            </div>

            {visible.length === 0 ? (
              <div className="empty-state">{isFiltered ? 'No applications match these filters.' : 'No applications yet.'}</div>
            ) : (
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Applicant</th>
                    <th>Post</th>
                    <th>Submitted</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((a) => (
                    <React.Fragment key={a.id}>
                      <tr>
                        <td>
                          <strong>{a.name}</strong>
                          <br />
                          <small>{a.id}</small>
                          {a.verifiedAt && (
                            <>
                              <br />
                              <span className="tag">✓ Documents verified</span>
                            </>
                          )}
                        </td>
                        <td>{a.post}</td>
                        <td>
                          {formatTime(a.createdAt)}
                        </td>
                        <td>
                          <select
                            className="select"
                            aria-label={`Status of ${a.name}`}
                            value={a.status}
                            disabled={!!busy}
                            onChange={(e) =>
                              run(
                                `status ${a.id}`,
                                () => callApi(`${API}/${a.id}`, 'PATCH', { status: e.target.value }),
                                'Status updated'
                              )
                            }
                          >
                            {APPLICATION_STATUSES.map((s) => <option key={s}>{s}</option>)}
                          </select>
                          {busy === `status ${a.id}` && (
                            <small className="busy-note" role="status">
                              <Spinner />
                              Saving…
                            </small>
                          )}
                        </td>
                        <td>
                          <div className="row-actions">
                            <button onClick={() => setReviewId(a.id)}>Review PDF</button>
                            <button aria-expanded={openId === a.id} onClick={() => setOpenId(openId === a.id ? null : a.id)}>
                              {openId === a.id ? 'Hide' : 'View'}
                            </button>
                            <BusyButton
                              className="button-danger"
                              busy={busy === `delete ${a.id}`}
                              busyLabel="Deleting…"
                              disabled={!!busy}
                              onClick={() => remove(a)}
                            >
                              Delete
                            </BusyButton>
                          </div>
                        </td>
                      </tr>
                      {openId === a.id && (
                        <tr>
                          <td colSpan={5}>
                            <dl className="recruitment-facts">
                              <div><dt>Email</dt><dd><a href={`mailto:${a.email}`}>{a.email}</a></dd></div>
                              <div><dt>Phone</dt><dd>{a.phone}</dd></div>
                              <div><dt>Qualification</dt><dd>{a.qualification}, {a.branch}</dd></div>
                              <div><dt>Marks / CGPA</dt><dd>{a.marks}</dd></div>
                              <div><dt>Qualifying exam</dt><dd>{a.exam}: {a.examDetails}</dd></div>
                              <div>
                                <dt>Documents</dt>
                                <dd>
                                  <ul>
                                    {DOCUMENT_FIELDS.filter((f) => a.documents.includes(f.key)).map((f) => (
                                      <li key={f.key}>
                                        <a href={`${API}/${a.id}/files/${f.key}`} target="_blank" rel="noreferrer">
                                          {f.label}
                                        </a>
                                      </li>
                                    ))}
                                  </ul>
                                </dd>
                              </div>
                            </dl>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}

      {reviewed && (
        <ApplicationDocuments
          key={reviewed.id}
          title={`${reviewed.name} · ${reviewed.post} · ${reviewed.id}`}
          fileName={`${reviewed.id}.pdf`}
          documents={DOCUMENT_FIELDS.filter((f) => reviewed.documents.includes(f.key)).map((f) => ({
            label: f.label,
            url: `${API}/${reviewed.id}/files/${f.key}`
          }))}
          verified={reviewed.verifiedAt ? `${reviewed.verifiedBy}, ${formatTime(reviewed.verifiedAt)}` : null}
          onVerify={(verified) =>
            run(
              `verify ${reviewed.id}`,
              () => callApi(`${API}/${reviewed.id}`, 'PATCH', { verified }),
              verified ? 'Documents marked as verified' : 'Verification removed'
            )
          }
          onClose={() => setReviewId(null)}
        />
      )}
    </div>
  );
}
