import React from 'react';
import Link from 'next/link';

/** The open posts, scrolling across the top of the home page. The whole bar links to the openings page. */
export function RecruitmentBar({ closingDate, extended }: { closingDate: string; extended: boolean }) {
  const message = (
    <>
      <strong>Now recruiting: JRF and SRF</strong>
      <span>ISRO RESPOND funded research project at IIIT Kottayam</span>
      <span>JRF ₹37,000 and SRF ₹42,000 a month, plus 10% HRA</span>
      <strong>{extended ? `Last date extended: apply online by ${closingDate}` : `Apply online by ${closingDate}`}</strong>
    </>
  );
  return (
    <Link className="recruitment-bar" href="/recruitment">
      <span className="recruitment-bar-track">
        <span className="recruitment-bar-copy">{message}</span>
        {/* Repeated so that the loop has no gap, on wide screens too. */}
        <span className="recruitment-bar-copy" aria-hidden="true">{message}</span>
        <span className="recruitment-bar-copy" aria-hidden="true">{message}</span>
        <span className="recruitment-bar-copy" aria-hidden="true">{message}</span>
      </span>
    </Link>
  );
}
