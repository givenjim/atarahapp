import Link from 'next/link';
import { notFound } from 'next/navigation';
import { errorOf } from '@/lib/api';
import { can, currentAdmin } from '@/lib/admin';
import { getCase } from '@/lib/verification-api';
import {
  ageLabel,
  statusTone,
  SUBJECT_LABELS,
  titleCase,
  type SubjectType,
} from '@/lib/verification';
import { CaseActions, EvidenceViewer } from '../verification-ui';

export const metadata = { title: 'Verification case' };

const when = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString('en-KE', { dateStyle: 'medium', timeStyle: 'short' }) : '—';

export default async function CasePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await currentAdmin();
  if (!can(me.permissions, 'verification.review')) {
    return (
      <div className="card empty" role="alert">
        You do not have access to Verification.
      </div>
    );
  }
  const { data, error, response } = await getCase(id);
  if (response.status === 404) notFound();
  if (!data) {
    return (
      <p className="alert" role="alert">
        {errorOf(error, response).message}
      </p>
    );
  }
  const c = data.data;
  const decide = can(me.permissions, 'verification.decide');
  return (
    <>
      <div className="page-head">
        <p>
          <Link href="/verification">Back to the queue</Link>
        </p>
        <h1>
          {SUBJECT_LABELS[c.subjectType as SubjectType]}
          {c.subjectLabel ? `: ${c.subjectLabel}` : ''}
        </h1>
        <p>
          <span className={`pill ${statusTone(c.status)}`.trim()}>{titleCase(c.status)}</span>{' '}
          {c.overdue ? <span className="pill danger">Overdue</span> : null}
          {c.submittedAt ? ` Waiting ${ageLabel(c.ageHours)}. Due ${when(c.slaDueAt)}.` : ' Draft.'}
        </p>
      </div>

      <section className="card" aria-label="Decision">
        <CaseActions
          id={c.id}
          status={c.status}
          isOwnCase={c.isOwnCase}
          assignedToMe={c.assignedToMe}
          unassigned={c.reviewerId === null}
          canDecide={decide && c.canDecide}
        />
        {c.status === 'VERIFIED' && !decide ? (
          <p className="muted">Revoking needs the verification decision permission.</p>
        ) : null}
        {c.moreInfoNote ? (
          <p className="muted">Waiting for the applicant. You asked: {c.moreInfoNote}</p>
        ) : null}
        {c.feedback ? <p className="muted">Feedback sent: {c.feedback}</p> : null}
        {c.decisionNotes ? <p className="muted">Notes: {c.decisionNotes}</p> : null}
        {c.expiresAt ? <p className="muted">Badge valid until {when(c.expiresAt)}.</p> : null}
      </section>

      <section className="card" aria-label="Applicant">
        <h2>Applicant</h2>
        <p>
          <strong>{c.applicantName}</strong>
          {c.applicantHandle ? ` · @${c.applicantHandle}` : ''}
          {c.applicantHeadline ? <span className="muted"> · {c.applicantHeadline}</span> : null}
        </p>
        <p className="muted">Member since {c.applicantMemberSince ?? '—'}</p>
        {c.reviewerName ? <p className="muted">Reviewer: {c.reviewerName}</p> : null}
      </section>

      <section className="card" aria-label="Requirements">
        <h2>Requirements</h2>
        <ul>
          {c.requirements.map((r) => (
            <li key={r.key}>
              {r.met ? 'Met' : 'Missing'}: {r.label} ({r.count}/{r.minCount})
            </li>
          ))}
        </ul>
      </section>

      <section className="card" aria-label="Evidence">
        <h2>Evidence</h2>
        {!c.canViewEvidence ? (
          <p className="muted">
            Files open only for the assigned reviewer while the case is under review. Each opening
            is logged with your name.
          </p>
        ) : null}
        <ul>
          {c.evidence.map((e) => (
            <li key={e.id}>
              <strong>{titleCase(e.type)}</strong>
              {e.label ? `: ${e.label}` : ''}
              {e.projectTitle
                ? ` · ${e.projectTitle}${e.projectRole ? ` (role: ${e.projectRole})` : ''}`
                : ''}
              {e.url ? (
                <>
                  {' '}
                  <a href={e.url} target="_blank" rel="noopener noreferrer nofollow">
                    {e.url}
                  </a>
                </>
              ) : null}
              {e.purged ? (
                <span className="muted"> · file deleted under the retention rule</span>
              ) : null}
              {e.isFile && !e.purged ? (
                <>
                  {' '}
                  <EvidenceViewer
                    caseId={c.id}
                    evidenceId={e.id}
                    label={`${titleCase(e.type)} ${e.label ?? ''}`.trim()}
                    enabled={c.canViewEvidence}
                  />
                  {e.purgeAfter ? (
                    <span className="muted"> · deleted on {when(e.purgeAfter)}</span>
                  ) : null}
                </>
              ) : null}
            </li>
          ))}
          {c.evidence.length === 0 ? <li className="muted">Nothing attached.</li> : null}
        </ul>
      </section>

      <section className="card" aria-label="References">
        <h2>References</h2>
        <ul>
          {c.references.map((r) => (
            <li key={r.id}>
              <strong>{r.name}</strong> ({r.relationship}, {r.emailMasked}):{' '}
              <span className={`pill ${r.status === 'CONFIRMED' ? 'success' : ''}`.trim()}>
                {titleCase(r.status)}
              </span>
              {r.comment ? <div className="muted">&ldquo;{r.comment}&rdquo;</div> : null}
            </li>
          ))}
          {c.references.length === 0 ? <li className="muted">No reference named.</li> : null}
        </ul>
        {c.subjectType === 'CREATIVE_IDENTITY' && !c.hasConfirmedReference ? (
          <p className="muted">Approval needs at least one confirmed reference.</p>
        ) : null}
      </section>

      <section className="card" aria-label="History">
        <h2>History</h2>
        <ul>
          {c.events.map((e, i) => (
            <li key={`${e.createdAt}-${i}`}>
              {when(e.createdAt)}: {titleCase(e.action)}
              {e.actorName ? ` by ${e.actorName}` : ''}
              {e.note ? ` (${e.note})` : ''}
            </li>
          ))}
        </ul>
        {c.previousDecisions.length > 0 ? (
          <>
            <h3>Earlier decisions for this applicant</h3>
            <ul>
              {c.previousDecisions.map((p) => (
                <li key={p.id}>
                  <Link href={`/verification/${p.id}`}>
                    {SUBJECT_LABELS[p.subjectType as SubjectType]}: {titleCase(p.status)}
                  </Link>{' '}
                  {when(p.decidedAt)}
                  {p.feedback ? ` · ${p.feedback}` : ''}
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </section>
    </>
  );
}
