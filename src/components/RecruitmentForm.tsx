'use client';

import React, { useRef, useState } from 'react';
import { uploadPresigned } from '@vercel/blob/client';
import { BusyButton, ProgressBar } from '@/components/Loading';
import {
  APPLICATION_FORM_PDF,
  DOCUMENT_FIELDS,
  EXAMS,
  POSTS,
  QUALIFICATIONS,
  checkFile,
  contentTypesFor,
  formatHint,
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

export function RecruitmentForm({ directUpload }: { directUpload: boolean }) {
  // Uploaded documents are remembered, so trying again does not send them twice.
  const uploadId = useRef<string | null>(null);
  const uploaded = useRef(new Map<string, { file: File; pathname: string }>());

  const [exam, setExam] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [progress, setProgress] = useState('');
  const [sent, setSent] = useState(0); // the share of the documents' bytes sent so far
  const [failure, setFailure] = useState('');
  const [receipt, setReceipt] = useState<{ id: string; name: string; post: string } | null>(null);

  const readForm = (form: HTMLFormElement) => {
    const data = new FormData(form);
    const details = readDetails(Object.fromEntries(data));
    const files = DOCUMENT_FIELDS.map((field) => {
      const value = data.get(field.key);
      return { field, file: value instanceof File && value.size > 0 ? value : null };
    });
    const found: Errors = { ...validateDetails(details) };
    for (const { field, file } of files) found[field.key] = checkFile(field, file) ?? undefined;
    if (!data.get('declaration')) found.declaration = 'Please accept the declaration.';
    return { details, files, found };
  };

  const handleChange = (e: React.ChangeEvent<HTMLFormElement>) => {
    const name = (e.target as unknown as HTMLInputElement).name;
    const { found } = readForm(e.currentTarget);
    setErrors((prev) => ({ ...prev, [name]: found[name] }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const { details, files, found } = readForm(form);
    setErrors(found);
    setFailure('');

    const firstInvalid = Array.from(form.elements).find((el) => found[(el as HTMLInputElement).name]);
    if (firstInvalid) {
      setFailure('Please correct the highlighted fields.');
      (firstInvalid as HTMLElement).focus();
      return;
    }

    try {
      uploadId.current ??= crypto.randomUUID();
      const selected = files.filter((item): item is typeof item & { file: File } => !!item.file);
      const pathnames: Record<string, string> = {};
      const totalBytes = selected.reduce((sum, { file }) => sum + file.size, 0);
      let finishedBytes = 0;
      setSent(0);
      for (const [i, { field, file }] of selected.entries()) {
        setProgress(`Uploading document ${i + 1} of ${selected.length}…`);
        const previous = uploaded.current.get(field.key);
        if (previous?.file === file) {
          pathnames[field.key] = previous.pathname;
          finishedBytes += file.size;
          setSent(finishedBytes / totalBytes);
          continue;
        }
        const pathname = await uploadDocument(uploadId.current, field.key, file, directUpload, (bytes) =>
          setSent((finishedBytes + Math.min(bytes, file.size)) / totalBytes)
        );
        finishedBytes += file.size;
        setSent(finishedBytes / totalBytes);
        uploaded.current.set(field.key, { file, pathname });
        pathnames[field.key] = pathname;
      }

      setProgress('Submitting your application…');
      const res = await fetch('/api/recruitment/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...details, uploadId: uploadId.current, files: pathnames, declaration: true })
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) {
        // The server may have refused a stored document, so send all of them again next time.
        uploaded.current.clear();
        setFailure(result.error || 'Your application could not be submitted. Please try again.');
        return;
      }
      setReceipt({ id: result.id, name: details.name, post: details.post });
    } catch {
      setFailure('A document could not be uploaded. Check your connection and try again.');
    } finally {
      setProgress('');
    }
  };

  if (receipt) {
    return (
      <div className="admin-panel" role="status" tabIndex={-1} ref={(el) => el?.focus()}>
        <h3>Application submitted</h3>
        <p>
          Thank you, {receipt.name}. Your application for the post of {receipt.post} has been received.
        </p>
        <p>
          Application ID: <strong>{receipt.id}</strong>
        </p>
        <p>Please keep this ID for future reference. Shortlisted candidates will be contacted by email.</p>
      </div>
    );
  }

  const control = (name: string, required = true) => ({
    id: `apply-${name}`,
    name,
    'aria-required': required,
    'aria-invalid': !!errors[name],
    'aria-describedby': errors[name] ? `apply-${name}-error` : undefined
  });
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
    <form className="recruitment-form" noValidate onSubmit={handleSubmit} onChange={handleChange}>
      <p>
        Fields marked <span className="field-required">*</span> are mandatory.
      </p>

      <fieldset disabled={!!progress}>
        <legend>1. Personal details</legend>
        <div className="admin-form">
          <div className="field span-2">
            {label('name', 'Full name')}
            <input className="input" autoComplete="name" placeholder="As in certificates" {...control('name')} />
            {error('name')}
          </div>
          <div className="field">
            {label('email', 'Email ID')}
            <input className="input" type="email" autoComplete="email" {...control('email')} />
            {error('email')}
          </div>
          <div className="field">
            {label('phone', 'Phone number')}
            <input className="input" type="tel" autoComplete="tel" placeholder="10-digit mobile number" {...control('phone')} />
            {error('phone')}
          </div>
          <div className="field">
            {label('post', 'Post applied for')}
            <select className="select" defaultValue="" {...control('post')}>
              <option value="">Select</option>
              {POSTS.map((post) => <option key={post}>{post}</option>)}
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
            <select className="select" defaultValue="" {...control('qualification')}>
              <option value="">Select</option>
              {QUALIFICATIONS.map((q) => <option key={q}>{q}</option>)}
            </select>
            {error('qualification')}
          </div>
          <div className="field">
            {label('branch', 'Branch / discipline')}
            <input className="input" placeholder="e.g. Computer Science and Engineering" {...control('branch')} />
            {error('branch')}
          </div>
          <div className="field">
            {label('marks', '% of marks / CGPA (out of 10)')}
            <input className="input" placeholder="e.g. 78% or 8.2 CGPA" {...control('marks')} />
            <small>Minimum 65% or 7.0 CGPA in the qualifying degree</small>
            {error('marks')}
          </div>
          <div className="field">
            {label('exam', 'GATE / NET / other qualifying exam')}
            <select className="select" {...control('exam')} value={exam} onChange={(e) => setExam(e.target.value)}>
              <option value="">Select</option>
              {EXAMS.map((name) => <option key={name}>{name}</option>)}
            </select>
            {error('exam')}
          </div>
          {exam === 'Other' && (
            <div className="field">
              {label('examOther', 'Name of the other exam')}
              <input className="input" placeholder="e.g. DRDO / ISRO / IIT national-level exam" {...control('examOther')} />
              {error('examOther')}
            </div>
          )}
          <div className="field">
            {label('examDetails', 'Exam year, score / rank')}
            <input className="input" placeholder="e.g. GATE 2026, Score 612, AIR 1450" {...control('examDetails')} />
            {error('examDetails')}
          </div>
        </div>
      </fieldset>

      <fieldset disabled={!!progress}>
        <legend>3. Documents</legend>
        <div className="admin-form">
          {DOCUMENT_FIELDS.map((field) => (
            <div className="field" key={field.key}>
              {label(field.key, field.label, field.required)}
              <input
                className="input"
                type="file"
                accept={contentTypesFor(field).join(',')}
                {...control(field.key, field.required)}
              />
              <small>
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
        <BusyButton type="submit" busy={!!progress} busyLabel="Please wait…">
          Submit application
        </BusyButton>
        <span role="status">{progress}</span>
        {progress && <ProgressBar value={sent} label="Documents uploaded" />}
        {progress && <small>Keep this page open until you see your application ID.</small>}
        {failure && <span className="field-error" role="alert">{failure}</span>}
      </div>
    </form>
  );
}
