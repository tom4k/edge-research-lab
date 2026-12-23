'use client';

import React, { useEffect, useRef, useState } from 'react';
import { uploadPresigned } from '@vercel/blob/client';
import { BusyButton, ProgressBar } from '@/components/Loading';
import { ApiError, callApplicantApi } from '@/lib/applicantApi';
import {
  APPLICATION_FORM_PDF,
  ApplicantView,
  EXAMS,
  POSTS,
  QUALIFICATIONS,
  SavedFile,
  checkFile,
  contentTypesFor,
  documentsFor,
  findTooLong,
  formatHint,
  isExamRequired,
  readDetails,
  validateDetails
} from '@/lib/recruitment';

type Errors = Record<string, string | undefined>;

/** Stores one document and returns its path. `direct` sends it to this server instead of Vercel Blob. */
async function uploadDocument(
  uploadId: string,
  key: string,
  file: File,
  direct: boolean,
  onSent: (bytes: number) => void
): Promise<string> {
  if (!direct) {
    const blob = await uploadPresigned(`recruitment/${uploadId}/${key}`, file, {
      access: 'private',
      contentType: file.type,
      handleUploadUrl: '/api/recruitment/upload',
      onUploadProgress: ({ loaded }) => onSent(loaded)
    });
    return blob.pathname;
  }
  // fetch cannot say how much of a file has been sent, so this uses the older request object.
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('PUT', `/api/recruitment/upload?uploadId=${uploadId}&field=${key}`);
    request.setRequestHeader('Content-Type', file.type);
    request.responseType = 'json';
    request.upload.onprogress = (e) => onSent(e.loaded);
    request.onload = () => {
      const stored = request.response ?? {};
      if (request.status >= 200 && request.status < 300 && stored.pathname) resolve(stored.pathname);
      else reject(new Error(stored.error || 'Upload failed'));
    };
    request.onerror = request.onabort = () => reject(new Error('Upload failed'));
    request.send(file);
  });
}

const formatSize = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

interface Props {
  draft: Extract<ApplicantView, { state: 'draft' }>;
  directUpload: boolean;
  onSignInNeeded: () => void;
  onSubmitted: (view: ApplicantView) => void;
}

export function RecruitmentForm({ draft, directUpload, onSignInNeeded, onSubmitted }: Props) {
  const formRef = useRef<HTMLFormElement>(null);
  const version = useRef(draft.version);
  // Uploaded documents are remembered, so trying again does not send them twice.
  const uploaded = useRef(new Map<string, { file: File; pathname: string }>());

  const [saved, setSaved] = useState<Record<string, SavedFile>>(draft.files);
  const [post, setPost] = useState(draft.details.post);
  const [exam, setExam] = useState(draft.details.exam);
  const [errors, setErrors] = useState<Errors>({});
  const [progress, setProgress] = useState('');
  const [sent, setSent] = useState<number | null>(null); // the share of the documents' bytes sent so far
  const [failure, setFailure] = useState('');
  const [notice, setNotice] = useState(draft.saved ? 'Your saved application has been loaded.' : '');
  const [isDirty, setIsDirty] = useState(false);

  useEffect(() => {
    if (!isDirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isDirty]);

  const markChanged = () => {
    setIsDirty(true);
    setNotice('');
  };

  const readForm = (form: HTMLFormElement) => {
    const data = new FormData(form);
    const details = readDetails({ ...Object.fromEntries(data), email: draft.email });
    const files = documentsFor(details.post).map((field) => {
      const value = data.get(field.key);
      return { field, file: value instanceof File && value.size > 0 ? value : null };
    });
    const found: Errors = { ...validateDetails(details) };
    // What stops a save: only text that is too long and documents that cannot be accepted.
    const blocking: Errors = { ...findTooLong(details) };
    for (const { field, file } of files) {
      const problem = file || !saved[field.key] ? checkFile(field, file) : null;
      found[field.key] = problem ?? undefined;
      if (file) blocking[field.key] = problem ?? undefined;
    }
    if (!data.get('declaration')) found.declaration = 'Please accept the declaration.';
    return { details, files, found, blocking };
  };

  const handleChange = (e: React.ChangeEvent<HTMLFormElement>) => {
    const name = (e.target as unknown as HTMLInputElement).name;
    const { found } = readForm(e.currentTarget);
    setErrors((prev) => {
      const next = { ...prev, [name]: found[name] };
      // Another post asks for other fields, so problems that no longer apply are cleared.
      if (name === 'post') for (const key of Object.keys(next)) if (!found[key]) delete next[key];
      return next;
    });
    markChanged();
  };

  /** Shows the problems and moves to the first one. Returns true when there are any. */
  const showProblems = (found: Errors) => {
    setErrors(found);
    const firstInvalid = Array.from(formRef.current!.elements).find((el) => found[(el as HTMLInputElement).name]);
    if (!firstInvalid) return false;
    setFailure('Please correct the highlighted fields.');
    (firstInvalid as HTMLElement).focus();
    return true;
  };

  const store = async ({ details, files }: ReturnType<typeof readForm>) => {
    const put = async (documents: Record<string, { pathname: string; name: string }>) => {
      const result = await callApplicantApi<{ version: number; files: Record<string, SavedFile> }>('draft', 'PUT', {
        version: version.current,
        details,
        files: documents
      });
      version.current = result.version;
      setSaved(result.files);
    };

    setProgress('Saving your application…');
    const selected = files.filter((item): item is typeof item & { file: File } => !!item.file);
    // What was typed is stored first, so a failed upload never costs the applicant their text.
    await put(saved);
    if (!selected.length) return;

    const documents: Record<string, { pathname: string; name: string }> = { ...saved };
    const totalBytes = selected.reduce((sum, { file }) => sum + file.size, 0);
    let finishedBytes = 0;
    for (const [i, { field, file }] of selected.entries()) {
      setProgress(`Uploading document ${i + 1} of ${selected.length}…`);
      setSent(finishedBytes / totalBytes);
      const previous = uploaded.current.get(field.key);
      let pathname = previous?.file === file ? previous.pathname : null;
      if (!pathname) {
        try {
          pathname = await uploadDocument(draft.uploadId, field.key, file, directUpload, (bytes) =>
            setSent((finishedBytes + Math.min(bytes, file.size)) / totalBytes)
          );
        } catch {
          throw new Error(`${field.label} could not be uploaded. Check your connection and try again.`);
        }
        uploaded.current.set(field.key, { file, pathname });
      }
      documents[field.key] = { pathname, name: file.name };
      finishedBytes += file.size;
    }
    setSent(null);
    setProgress('Saving your documents…');
    try {
      await put(documents);
    } catch (err) {
      // The server may have refused a stored document, so send all of them again next time.
      if (err instanceof ApiError && err.status === 400) uploaded.current.clear();
      throw err;
    }
    uploaded.current.clear();
    for (const { field } of selected) (formRef.current!.elements.namedItem(field.key) as HTMLInputElement).value = '';
  };

  const run = async (action: () => Promise<void>) => {
    setFailure('');
    setNotice('');
    try {
      await action();
    } catch (err) {
      setFailure(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
      if (err instanceof ApiError && err.status === 401) onSignInNeeded();
    } finally {
      setProgress('');
      setSent(null);
    }
  };

  const handleSave = () => {
    const values = readForm(formRef.current!);
    setFailure('');
    if (showProblems(values.blocking)) return;
    run(async () => {
      await store(values);
      setIsDirty(false);
      setNotice('Saved. You can close this page and continue later with the same email ID. It is not submitted yet.');
    });
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const values = readForm(e.currentTarget);
    setFailure('');
    if (showProblems(values.found)) return;
    if (!confirm('Submit your application? You cannot change it after this.')) return;
    run(async () => {
      await store(values);
      setProgress('Submitting your application…');
      const view = await callApplicantApi<ApplicantView>('applications', 'POST', {
        version: version.current,
        declaration: true
      });
      setIsDirty(false);
      onSubmitted(view);
    });
  };

  const removeSaved = (key: string) => {
    setSaved(({ [key]: _removed, ...rest }) => rest);
    markChanged();
  };

  const examRequired = isExamRequired(post);
  const control = (name: string, required = true) => ({
    id: `apply-${name}`,
    name,
    'aria-required': required,
    'aria-invalid': !!errors[name],
    'aria-describedby': errors[name] ? `apply-${name}-error` : undefined
  });
  const text = (name: keyof typeof draft.details, required = true) => ({ ...control(name, required), defaultValue: draft.details[name] });
  const error = (name: string) =>
    errors[name] && (
      <span className="field-error" id={`apply-${name}-error`}>
        {errors[name]}
      </span>
    );
  const label = (name: string, text: string, required = true) => (
    <label htmlFor={`apply-${name}`}>
      {text} {required ? <span className="field-required">*</span> : '(optional)'}
    </label>
  );

  return (
    <form className="recruitment-form" ref={formRef} noValidate onSubmit={handleSubmit} onChange={handleChange}>
      <p>
        Fields marked <span className="field-required">*</span> are mandatory before you submit. You can save at any time.
      </p>

      <fieldset disabled={!!progress}>
        <legend>1. Personal details</legend>
        <div className="admin-form">
          <div className="field span-2">
            {label('name', 'Full name')}
            <input className="input" autoComplete="name" placeholder="As in certificates" {...text('name')} />
            {error('name')}
          </div>
          <div className="field">
            <label htmlFor="apply-email">Email ID</label>
            <input className="input" id="apply-email" type="email" value={draft.email} readOnly />
            <small>Verified. This cannot be changed.</small>
          </div>
          <div className="field">
            {label('phone', 'Phone number')}
            <input className="input" type="tel" autoComplete="tel" placeholder="10-digit mobile number" {...text('phone')} />
            {error('phone')}
          </div>
          <div className="field">
            {label('post', 'Post applied for')}
            <select className="select" {...control('post')} value={post} onChange={(e) => setPost(e.target.value)}>
              <option value="">Select</option>
              {POSTS.map((name) => <option key={name}>{name}</option>)}
            </select>
            {error('post')}
          </div>
        </div>
      </fieldset>

      <fieldset disabled={!!progress}>
        <legend>2. Academic details</legend>
        <div className="admin-form">
          <div className="field">
            {label('qualification', 'Highest educational qualification')}
            <select className="select" {...text('qualification')}>
              <option value="">Select</option>
              {QUALIFICATIONS.map((q) => <option key={q}>{q}</option>)}
            </select>
            {error('qualification')}
          </div>
          <div className="field">
            {label('branch', 'Branch / discipline')}
            <input className="input" placeholder="e.g. Computer Science and Engineering" {...text('branch')} />
            {error('branch')}
          </div>
          <div className="field">
            {label('marks', '% of marks / CGPA (out of 10)')}
            <input className="input" placeholder="e.g. 78% or 8.2 CGPA" {...text('marks')} />
            <small>Minimum 65% or 7.0 CGPA in the qualifying degree</small>
            {error('marks')}
          </div>
          <div className="field">
            {label('exam', 'GATE / NET / other qualifying exam', examRequired)}
            <select className="select" {...control('exam', examRequired)} value={exam} onChange={(e) => setExam(e.target.value)}>
              <option value="">Select</option>
              {EXAMS.map((name) => <option key={name}>{name}</option>)}
            </select>
            {error('exam')}
          </div>
          {exam === 'Other' && (
            <div className="field">
              {label('examOther', 'Name of the other exam')}
              <input className="input" placeholder="e.g. DRDO / ISRO / IIT national-level exam" {...text('examOther')} />
              {error('examOther')}
            </div>
          )}
          <div className="field">
            {label('examDetails', 'Exam year, score / rank', examRequired)}
            <input className="input" placeholder="e.g. GATE 2026, Score 612, AIR 1450" {...text('examDetails', examRequired)} />
            {error('examDetails')}
          </div>
        </div>
      </fieldset>

      <fieldset disabled={!!progress}>
        <legend>3. Documents</legend>
        <div className="admin-form">
          {documentsFor(post).map((field) => (
            <div className="field" key={field.key}>
              {label(field.key, field.label, field.required)}
              {saved[field.key] && (
                <span className="saved-document">
                  <span>✓ {saved[field.key].name} ({formatSize(saved[field.key].size)})</span>
                  <a className="link" href={`/api/recruitment/draft/files/${field.key}`} target="_blank">Open</a>
                  {!field.required && (
                    <button className="text-button" type="button" onClick={() => removeSaved(field.key)}>Remove</button>
                  )}
                </span>
              )}
              <input
                className="input"
                type="file"
                accept={contentTypesFor(field).join(',')}
                {...control(field.key, field.required)}
              />
              <small>
                {saved[field.key] && 'Choose a file only to replace it · '}
                {formatHint(field)}
                {field.key === 'application_form' && (
                  <>
                    {' · '}
                    <a href={APPLICATION_FORM_PDF} target="_blank">Download the form</a>
                  </>
                )}
              </small>
              {error(field.key)}
            </div>
          ))}
        </div>
      </fieldset>

      <fieldset disabled={!!progress}>
        <legend>4. Declaration</legend>
        <label className="recruitment-declaration">
          <input type="checkbox" {...control('declaration')} />
          <span>
            I hereby declare that all the information furnished above is true to the best of my knowledge and belief. I
            understand that my candidature is liable to be cancelled if any information is found to be incorrect.
          </span>
        </label>
        {error('declaration')}
        <p>
          <small>
            Your details and documents are stored privately, can be opened only by the lab’s administrators, and are used
            only for this recruitment.
          </small>
        </p>
      </fieldset>

      <div className="hero-actions">
        <button className="button button-secondary" type="button" disabled={!!progress} onClick={handleSave}>
          Save and continue later
        </button>
        <BusyButton type="submit" busy={!!progress} busyLabel="Please wait…">
          Submit application
        </BusyButton>
        <span role="status">{progress || notice}</span>
        {sent !== null && <ProgressBar value={sent} label="Documents uploaded" />}
        {progress && <small>Keep this page open until this finishes.</small>}
        {failure && <span className="field-error" role="alert">{failure}</span>}
      </div>
    </form>
  );
}
