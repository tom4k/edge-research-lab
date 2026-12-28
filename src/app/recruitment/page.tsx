import Link from 'next/link';
import { PageGuard } from '@/components/PageGuard';
import { PageHeading } from '@/components/PageHeading';
import { pageMetadata } from '@/lib/pageMetadata';
import { ADVERTISEMENT_PDF, APPLICATION_FORM_PDF, EXTENSION_NOTICE_PDF, formatClosingDate, isExtended } from '@/lib/recruitment';
import { getIntake } from '@/lib/recruitmentServer';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata(
  '/recruitment',
  'JRF / SRF Recruitment – ISRO RESPOND Project',
  'Applications are invited for one JRF and one SRF position in an ISRO RESPOND funded project at IIIT Kottayam.'
);

export default async function RecruitmentPage() {
  const { state, settings } = await getIntake();
  const closingDate = formatClosingDate(settings.closesOn);
  const extended = isExtended(settings.closesOn);

  return (
    <PageGuard pageKey="recruitment" title="Recruitment">
      <div className="recruitment">
        <PageHeading title="JRF / SRF positions">
          <p>ISRO RESPOND funded research project, sponsored by ISRO (Department of Space).</p>
          <p style={{ margin: '12px 0 20px', color: 'var(--text)', fontWeight: 600 }}>
            {state === 'closed' ? 'Applications are closed.' : extended ? `Last date extended: apply online by ${closingDate}` : `Apply online by ${closingDate}`}
          </p>
          <div className="hero-actions">
            {state === 'open' && <Link className="button" href="/recruitment/apply">Apply online</Link>}
            <a className="button button-secondary" href={ADVERTISEMENT_PDF} target="_blank">Advertisement (PDF)</a>
            {extended && <a className="button button-secondary" href={EXTENSION_NOTICE_PDF} target="_blank">Extension notice (PDF)</a>}
            <a className="button button-secondary" href={APPLICATION_FORM_PDF} target="_blank">Application form (PDF)</a>
          </div>
        </PageHeading>
        {settings.notice && <div className="recruitment-notice" role="note">{settings.notice}</div>}

        <section className="section">
          <div className="posts">
            <article className="post">
              <h2>Junior Research Fellow (JRF)</h2>
              <p className="pay">₹37,000</p>
              <p>a month, plus 10% HRA. One post, up to 16 months.</p>
            </article>
            <article className="post">
              <h2>Senior Research Fellow (SRF)</h2>
              <p className="pay">₹42,000</p>
              <p>a month, plus 10% HRA. One post, up to 15 months.</p>
            </article>
          </div>
        </section>

        <section className="section" id="advertisement">
          <div className="section-heading">
            <h2>Advertisement</h2>
            <p>No. IIITK/01/12/2026/3104 · Dated 14.12.2026</p>
          </div>
          <p>
            Applications are invited for the position of a <strong>Senior Research Fellow (SRF)</strong> and a{' '}
            <strong>Junior Research Fellow (JRF)</strong> on a purely time-bound research project undertaken in the
            Department of Computer Science and Engineering, Indian Institute of Information Technology Kottayam.
          </p>
          <dl className="recruitment-facts">
            <div><dt>Project</dt><dd>RES-VSSC-2025-010 – “AI-Powered Analytics Platform for Requalification of Avionics from Recovered Vehicle Stages”</dd></div>
            <div><dt>Research area</dt><dd>Artificial Intelligence and Data Analytics for the health assessment and requalification of avionics recovered from launch vehicle stages: large-scale telemetry data engineering (ETL pipelines), time-series anomaly detection and fault classification using Machine Learning and Deep Learning, computer vision–based inspection of hardware, Explainable AI with human-in-the-loop validation, and decision-support dashboards for requalification.</dd></div>
            <div><dt>Sponsoring agency</dt><dd>Indian Space Research Organisation (ISRO), Department of Space, under the RESPOND Programme (Sanction Order No. DS_2B-13012(2)/71/2026-Sec.2 dated 23.11.2026)</dd></div>
            <div><dt>Duration</dt><dd>SRF: up to 15 months; JRF: up to 16 months (co-terminus with the duration of the project), subject to satisfactory performance of the candidate in each semester.</dd></div>
            <div><dt>Last date to apply</dt><dd>{closingDate}</dd></div>
            <div><dt>Interview</dt><dd>In person or online. Shortlisted candidates will be informed by email.</dd></div>
          </dl>
        </section>

        <section className="section" id="eligibility">
          <div className="section-heading"><h2>Eligibility</h2></div>
          <div className="grid grid-2">
            <div className="card">
              <h3>Junior Research Fellow (JRF)</h3>
              <ul>
                <li>PG Degree in Basic Science, <strong>or</strong> Graduate/Post-Graduate Degree in a Professional Course (B.E./B.Tech/M.E./M.Tech/MCA) in CSE/IT/ECE or related disciplines, with a minimum of <strong>65% marks or 7.0 CGPA</strong> (out of 10).</li>
                <li>Qualification in the National Eligibility Tests – <strong>CSIR-UGC NET</strong> (including Lectureship / Assistant Professorship) or <strong>GATE</strong> is <strong>mandatory</strong>.</li>
              </ul>
              <h3>Senior Research Fellow (SRF)</h3>
              <ul>
                <li>Two years of working experience as JRF.</li>
              </ul>
            </div>
            <div className="card">
              <h3>Domain of expertise</h3>
              <ul>
                <li>Strong expertise in Machine Learning and Deep Learning, particularly Time-Series Analysis, Anomaly Detection and Fault Classification</li>
                <li>Proficiency in Python and Data Engineering (ETL pipelines, Apache Spark/Airflow, SQL/NoSQL databases)</li>
                <li>Proficiency in MATLAB and experience in On-Board Computers (OBC)</li>
                <li>Experience in Signal Processing of sensor/telemetry data; familiarity with Avionics or Embedded Systems is desirable</li>
                <li>Knowledge of Computer Vision and Explainable AI; experience with MLOps and deployment (MLflow, Docker, Kubernetes) and dashboards</li>
                <li>Familiarity with Project Management, Technical Documentation and Reporting</li>
              </ul>
            </div>
          </div>
        </section>

        <section className="section" id="how-to-apply">
          <div className="section-heading"><h2>How to apply</h2></div>
          <ol>
            <li>Download the <a href={APPLICATION_FORM_PDF} target="_blank">application form</a>, fill it in completely and sign it.</li>
            <li>Keep scanned copies (PDF) of your CV, certificates, GATE/NET score card (for JRF) or JRF experience certificate (for SRF), and other supporting documents (age proof, awards) ready.</li>
            <li>Choose <strong>Apply online</strong>, verify your email ID with the code we send you, and fill in the form. You can save it and continue later with the same email ID.</li>
            <li>Submit your application <strong>online only</strong>, <strong>on or before {closingDate}</strong>, clearly stating the post applied for (SRF or JRF). After you submit, the application cannot be changed. Applications sent by email or post will not be considered.</li>
          </ol>
          <h3>General information</h3>
          <ul>
            <li>Candidates will be shortlisted for interviews based on merit and will be informed via email only.</li>
            <li>Shortlisted candidates shall appear in person or online for the interview with original mark sheets and degree certificates, valid CSIR-UGC NET/GATE score card, experience certificates (for SRF), date of birth proof, identity proof, any other relevant information, and one set of self-attested copies of all testimonials.</li>
            <li>No travelling or any other allowances are admissible for attending the interview.</li>
            <li>Mere fulfilment of the minimum educational qualification does not entitle applicants to be called for an interview.</li>
            <li>The positions are available immediately, and selected candidates are expected to join immediately.</li>
            <li>The Institute reserves the right to call only the requisite number of candidates based on qualification and suitability.</li>
            <li>This appointment shall not confer any right or preference for appointment against any regular position at the Institute that may arise in future.</li>
          </ul>
          <h3>Contact</h3>
          <p>For any queries, write to <a href="mailto:pulselab@iiitkottayam.ac.in">pulselab@iiitkottayam.ac.in</a>.</p>
          <div className="grid grid-2">
            <div className="card">
              <span className="eyebrow">Principal Investigator</span>
              <h3>Dr. John Paul Martin</h3>
              <p>Assistant Professor, Department of CSE, IIIT Kottayam<br />Landline: 04822 202202<br />Mobile: +91 98950 66584<br />Email: <a href="mailto:johnpaul@iiitkottayam.ac.in">johnpaul@iiitkottayam.ac.in</a></p>
            </div>
            <div className="card">
              <span className="eyebrow">Co-Principal Investigator</span>
              <h3>Dr. Christina Terese Joseph</h3>
              <p>Assistant Professor, Department of CSE, IIIT Kottayam<br />Landline: 04822 202190<br />Email: <a href="mailto:christina@iiitkottayam.ac.in">christina@iiitkottayam.ac.in</a></p>
            </div>
          </div>
        </section>

        <section className="section section-raised" id="apply">
          <div className="section-heading"><h2>Online application</h2></div>
          {state === 'open' && (
            <>
              <p>Verify your email ID to start a new application or continue a saved one.</p>
              <Link className="button" href="/recruitment/apply">Apply online</Link>
            </>
          )}
          {state === 'closed' && <div className="empty-state">Applications for these positions are closed.</div>}
          {state === 'unavailable' && (
            <div className="empty-state">Online applications are not available right now. Please check back soon.</div>
          )}
        </section>
      </div>
    </PageGuard>
  );
}
