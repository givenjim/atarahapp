import Link from 'next/link';
import { notFound } from 'next/navigation';
import { can, currentAdmin } from '@/lib/admin';
import { getScholarship } from '@/lib/membership-api';
import { SCHOLARSHIP_CATEGORY_LABEL, SCHOLARSHIP_STATUS_LABEL } from '@/lib/membership';
import { ScholarshipActions } from './scholarship-actions';

export const metadata = { title: 'Scholarship application' };

const when = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString('en-KE') : '—';

export default async function ScholarshipPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await currentAdmin();
  if (!can(me.permissions, 'membership.manage')) {
    return (
      <div className="card empty" role="alert">
        You do not have access to Memberships.
      </div>
    );
  }
  const { data, response } = await getScholarship(id);
  if (!data) {
    if (response.status === 404 || response.status === 400) notFound();
    throw new Error(`Could not load the application (${response.status}).`);
  }
  const a = data.data;

  return (
    <>
      <div className="page-head">
        <p>
          <Link href="/memberships/scholarships">Scholarship queue</Link>
        </p>
        <h1>{a.applicantName}</h1>
        <p>{SCHOLARSHIP_STATUS_LABEL[a.status] ?? a.status}</p>
      </div>

      <section className="card" aria-label="Application" style={{ padding: 20 }}>
        <dl className="detail-list">
          <dt>Applicant</dt>
          <dd>
            <Link href={`/users/${a.applicantId}`}>{a.applicantName}</Link>
            {a.applicantEmail ? <span className="muted"> · {a.applicantEmail}</span> : null}
          </dd>
          <dt>Category</dt>
          <dd>{SCHOLARSHIP_CATEGORY_LABEL[a.category] ?? a.category}</dd>
          <dt>Institution or programme</dt>
          <dd>{a.institution}</dd>
          <dt>Applied</dt>
          <dd>{when(a.createdAt)}</dd>
          <dt>Statement</dt>
          <dd style={{ whiteSpace: 'pre-wrap' }}>{a.statement}</dd>
          {a.status !== 'SUBMITTED' ? (
            <>
              <dt>Decided</dt>
              <dd>{when(a.decidedAt)}</dd>
              <dt>Note to the member</dt>
              <dd>{a.decisionNote ?? '—'}</dd>
              {a.grantedMonths ? (
                <>
                  <dt>Pro granted</dt>
                  <dd>{a.grantedMonths} months</dd>
                </>
              ) : null}
            </>
          ) : null}
        </dl>
        {a.alreadyEntitled && a.status === 'SUBMITTED' ? (
          <p className="alert" role="alert">
            This member already has Pro, so approval is refused. Extend their membership instead, or
            decline with a note.
          </p>
        ) : null}
      </section>

      <ScholarshipActions
        applicationId={a.id}
        open={a.status === 'SUBMITTED'}
        hasEvidence={a.hasEvidence}
      />
    </>
  );
}
