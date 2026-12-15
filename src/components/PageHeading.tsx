import React from 'react';

export function PageHeading({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <section className="page-heading">
      <h1>{title}</h1>
      {children && <div className="page-heading-aside">{children}</div>}
    </section>
  );
}
