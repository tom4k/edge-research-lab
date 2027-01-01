'use client';

import React from 'react';
import { DESIGNATIONS, GROUP_ORDER } from '@/lib/people';
import { GalleryItem, Patent, Person, Project } from '@/lib/types';
import { GalleryImageUploadField } from '@/components/GalleryImageUploadField';

// The form fields shared by the admin console and the Lab Member pages.

/** Turns a submitted form into an item. */
export function readItemForm(form: HTMLFormElement, collection: string): any {
  const values: any = {};
  new FormData(form).forEach((val, key) => {
    if (key === 'tags') {
      values[key] = String(val)
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
    } else if (key === 'isLabRelevant') {
      values[key] = val === 'true';
    } else {
      values[key] = String(val).trim();
    }
  });
  if (collection === 'gallery' && !values.title) {
    values.title = values.caption || 'Gallery Photo';
  }
  return values;
}

export function DesignationFields({ item }: { item?: Partial<Person> }) {
  return (
    <>
      <div className="field">
        <label htmlFor="person-role">Role / Designation</label>
        <select className="select" id="person-role" name="role" defaultValue={item?.role || 'Research Scholar'} required>
          {DESIGNATIONS.map((designation) => <option key={designation}>{designation}</option>)}
        </select>
      </div>
      <div className="field">
        <label htmlFor="person-group">Group Affiliation</label>
        <select className="select" id="person-group" name="group" defaultValue={item?.group || 'Researchers'} required>
          {GROUP_ORDER.map((group) => <option key={group}>{group}</option>)}
        </select>
      </div>
    </>
  );
}

export function PatentFields({ item }: { item?: Partial<Patent> }) {
  return (
    <>
      <label className="field span-2"><span>Patent Title</span><input className="input" name="title" defaultValue={item?.title || ''} required /></label>
      <label className="field span-2"><span>Inventors (comma-separated)</span><input className="input" name="inventors" defaultValue={item?.inventors || ''} required /></label>
      <label className="field"><span>Patent Number</span><input className="input" name="patentNumber" defaultValue={item?.patentNumber || ''} placeholder="e.g. US 11,842,109 B2" required /></label>
      <label className="field">
        <span>Patent Status</span>
        <select className="select" name="status" defaultValue={item?.status || 'Granted'} required>
          <option value="Granted">Granted</option>
          <option value="Published">Published</option>
          <option value="Filed">Filed</option>
          <option value="Pending">Pending</option>
        </select>
      </label>
      <label className="field">
        <span>Jurisdiction / Patent Office</span>
        <select className="select" name="jurisdiction" defaultValue={item?.jurisdiction || 'United States Patent and Trademark Office (USPTO)'} required>
          <option value="United States Patent and Trademark Office (USPTO)">United States Patent and Trademark Office (USPTO)</option>
          <option value="Indian Patent Office (IPO)">Indian Patent Office (IPO)</option>
          <option value="European Patent Office (EPO)">European Patent Office (EPO)</option>
          <option value="World Intellectual Property Organization (WIPO / PCT)">World Intellectual Property Organization (WIPO / PCT)</option>
          <option value="Japan Patent Office (JPO)">Japan Patent Office (JPO)</option>
          <option value="China National Intellectual Property Administration (CNIPA)">China National Intellectual Property Administration (CNIPA)</option>
          <option value="International / Other">International / Other</option>
        </select>
      </label>
      <label className="field">
        <span>Filing / Grant Year</span>
        <select className="select" name="year" defaultValue={item?.year || '2026'} required>
          {Array.from({ length: 15 }, (_, i) => String(2027 - i)).map((yr) => (
            <option key={yr} value={yr}>{yr}</option>
          ))}
        </select>
      </label>
      <label className="field span-2"><span>Summary / Abstract</span><textarea className="textarea" name="summary" defaultValue={item?.summary || ''} /></label>
      <label className="field span-2"><span>Patent Official URL (Optional)</span><input className="input" name="url" type="url" defaultValue={item?.url || ''} placeholder="https://patents.google.com/patent/..." /></label>
    </>
  );
}

export function GalleryFields({ item, onUploadingChange }: { item?: Partial<GalleryItem>; onUploadingChange: (uploading: boolean) => void }) {
  return (
    <>
      <GalleryImageUploadField
        onUploadingChange={onUploadingChange}
        initialUrl={item?.imageUrl || ''}
        name="imageUrl"
      />
      <label className="field span-2">
        <span>Caption / Description (Optional)</span>
        <textarea
          className="textarea"
          name="caption"
          defaultValue={item?.caption || ''}
          placeholder="Caption or description for this photo..."
          rows={3}
        />
      </label>
      <label className="field span-2">
        <span>Date (Optional)</span>
        <input
          className="input"
          name="date"
          type="text"
          defaultValue={item?.date || ''}
          placeholder="e.g. 2026-10-09 or October 2026"
        />
      </label>
    </>
  );
}

export function ProjectFields({ item, people }: { item?: Partial<Project>; people: Person[] }) {
  return (
    <>
      <label className="field span-2"><span>Project Title</span><input className="input" name="title" defaultValue={item?.title || ''} required /></label>
      <label className="field span-2"><span>Summary (Optional)</span><textarea className="textarea" name="summary" defaultValue={item?.summary || ''} /></label>
      <label className="field">
        <span>Project Status</span>
        <select className="select" name="status" defaultValue={item?.status || 'Ongoing'} required>
          <option value="Ongoing">Ongoing</option>
          <option value="Completed">Completed</option>
          <option value="Planned">Planned</option>
        </select>
      </label>
      <label className="field">
        <span>Lead Investigator</span>
        {people && people.length > 0 ? (
          <select
            className="select"
            name="lead"
            defaultValue={
              item?.lead ||
              people.find((p) => p.role?.toLowerCase().includes('principal investigator') || p.role?.toLowerCase().includes('director'))?.name ||
              people[0]?.name ||
              ''
            }
            required
          >
            <option value="" disabled>-- Select Lead Investigator --</option>
            {item?.lead && !people.some((p) => p.name === item.lead) && (
              <option value={item.lead}>
                {item.lead} (External / Previous)
              </option>
            )}
            {people.map((person) => (
              <option key={person.id} value={person.name}>
                {person.name}{person.role ? ` (${person.role})` : ''}
              </option>
            ))}
          </select>
        ) : (
          <input
            className="input"
            name="lead"
            defaultValue={item?.lead || ''}
            placeholder="Lead Investigator name"
            required
          />
        )}
      </label>
      <label className="field"><span>Funding Body / Grant</span><input className="input" name="funding" defaultValue={item?.funding || ''} /></label>
      <label className="field"><span>Funding Amount (Optional)</span><input className="input" name="fundingAmount" defaultValue={item?.fundingAmount || ''} placeholder="e.g. ₹25,00,000" maxLength={100} /></label>
      <label className="field">
        <span>Start Year</span>
        <select className="select" name="start" defaultValue={item?.start || '2025'} required>
          {Array.from({ length: 15 }, (_, i) => String(2027 - i)).map((yr) => (
            <option key={yr} value={yr}>{yr}</option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>End Year (or Expected)</span>
        <select className="select" name="end" defaultValue={item?.end || '2027'} required>
          {Array.from({ length: 15 }, (_, i) => String(2030 - i)).map((yr) => (
            <option key={yr} value={yr}>{yr}</option>
          ))}
        </select>
      </label>
      <label className="field span-2"><span>Tags (comma-separated)</span><input className="input" name="tags" defaultValue={(item?.tags || []).join(', ')} /></label>
    </>
  );
}
