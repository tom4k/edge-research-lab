'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useToast } from '@/context/ToastContext';
import { ApplicationDocuments } from '@/components/ApplicationDocuments';
import { APPLICATION_STATUSES, DOCUMENT_FIELDS, POSTS, RecruitmentSettings } from '@/lib/recruitment';

interface Application {
  id: string;
  post: string;
  name: string;
  email: string;
  phone: string;
  qualification: string;
  branch: string;
  marks: string;
  exam: string;
  examDetails: string;
  status: string;
  createdAt: string;
  verifiedAt: string | null;
  verifiedBy: string | null;
  documents: string[];
}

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
  const [search, setSearch] = useState('');
  const [post, setPost] = useState('All');
  const [openId, setOpenId] = useState<string | null>(null);
  const [reviewId, setReviewId] = useState<string | null>(null);

  const load = useCallback(() => {
    callApi(API)
      .then(setLoaded)
      .catch((err: Error) => setProblem(err.message));
  }, []);
  useEffect(load, [load]);

  const run = async (action: () => Promise<unknown>, message: string) => {
    try {
      await action();
      toast(message);
      load();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Request failed');
    }
  };

  const saveSettings = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    run(
      () =>
        callApi('/api/recruitment/settings', 'PUT', {
          acceptingApplications: form.get('accepting') === 'yes',
          closesOn: form.get('closesOn'),
          notice: form.get('notice')
        }),
      'Recruitment settings saved'
    );
  };

  const remove = (application: Application) => {
    if (!confirm(`Permanently delete the application from ${application.name} and all its documents? This cannot be undone.`)) return;
    setOpenId(null);
    run(() => callApi(`${API}/${application.id}`, 'DELETE'), 'Application deleted');
  };

  const reviewed = loaded?.applications.find((a) => a.id === reviewId);

  const query = search.toLowerCase().trim();
  const visible = (loaded?.applications ?? []).filter(
    (a) =>
      (post === 'All' || a.post === post) &&
      (!query || `${a.id} ${a.name} ${a.email} ${a.branch} ${a.status}`.toLowerCase().includes(query))
  );

  return (
    <div>
      <div className="admin-topbar">
        <div>
          <span className="eyebrow">JRF / SRF</span>
          <h1>Recruitment</h1>
        </div>
        {!!loaded?.applications.length && (
          <a className="button button-outline" href={`${API}/export`}>
            Download as CSV
          </a>
        )}
      </div>

      {!loaded && <div className="empty-state" role="status">{problem || 'Loading applications…'}</div>}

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
            <div className="span-2">
              <button className="button" type="submit">Save</button>
            </div>
          </form>

          <div className="admin-table-wrapper">
            <div className="admin-filter-bar">
              <input
                className="input"
                type="search"
                aria-label="Search applications"
                placeholder="Search by name, email, ID or status..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ maxWidth: '320px' }}
              />
              <select
                className="select"
                aria-label="Filter by post"
                value={post}
                onChange={(e) => setPost(e.target.value)}
                style={{ width: 'auto' }}
              >
                <option>All</option>
                {POSTS.map((p) => <option key={p}>{p}</option>)}
              </select>
              <span>
                Showing {visible.length} of {loaded.applications.length} applications
              </span>
            </div>

            {visible.length === 0 ? (
              <div className="empty-state">No applications to show.</div>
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
                            onChange={(e) =>
                              run(() => callApi(`${API}/${a.id}`, 'PATCH', { status: e.target.value }), 'Status updated')
                            }
                          >
                            {APPLICATION_STATUSES.map((s) => <option key={s}>{s}</option>)}
                          </select>
                        </td>
                        <td>
                          <div className="row-actions">
                            <button onClick={() => setReviewId(a.id)}>Review PDF</button>
                            <button aria-expanded={openId === a.id} onClick={() => setOpenId(openId === a.id ? null : a.id)}>
                              {openId === a.id ? 'Hide' : 'View'}
                            </button>
                            <button className="button-danger" onClick={() => remove(a)}>Delete</button>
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
