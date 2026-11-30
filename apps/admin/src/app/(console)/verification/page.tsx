import Link from 'next/link';
import { DataTable, Pagination } from '@/components/ui/data-table';
import { errorOf } from '@/lib/api';
import { can, currentAdmin } from '@/lib/admin';
import { caseSummary, listCases, slaReport } from '@/lib/verification-api';
import {
  ageLabel,
  CASE_STATUSES,
  statusTone,
  SUBJECT_LABELS,
  SUBJECT_TYPES,
  titleCase,
  type SubjectType,
} from '@/lib/verification';
import { SlaPanel } from './sla-panel';

export const metadata = { title: 'Verification' };

type SearchParams = Promise<{
  type?: string;
  status?: string;
  assigned?: string;
  overdue?: string;
  page?: string;
}>;

export default async function VerificationQueuePage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  const me = await currentAdmin();
  if (!can(me.permissions, 'verification.review')) {
    return (
      <div className="card empty" role="alert">
        You do not have access to Verification.
      </div>
    );
  }
  const page = Math.max(1, Number.parseInt(sp.page ?? '1', 10) || 1);
  const type = (SUBJECT_TYPES as readonly string[]).includes(sp.type ?? '') ? sp.type : undefined;
  const status = (CASE_STATUSES as readonly string[]).includes(sp.status ?? '')
    ? sp.status
    : undefined;
  const assigned = ['mine', 'unassigned'].includes(sp.assigned ?? '') ? sp.assigned : undefined;
  const overdue = sp.overdue === '1';
  const [summary, list, sla] = await Promise.all([
    caseSummary(),
    listCases({ page, limit: 20, type, status, assigned, overdue: overdue || undefined }),
    slaReport(),
  ]);
  const { data, error, response } = list;

  return (
    <>
      <div className="page-head">
        <h1>Verification</h1>
        <p>
          Cases wait oldest first. Claim a case to open its evidence; nobody can review their own
          application.{' '}
          {summary.data ? `Service level: ${summary.data.data.slaWorkingDays} working days.` : ''}
        </p>
      </div>
      {summary.data ? (
        <section className="stats" aria-label="Queue by type">
          {summary.data.data.byType.map((t) => (
            <Link
              key={t.subjectType}
              className="card stat"
              href={`/verification?type=${t.subjectType}`}
              aria-label={`${SUBJECT_LABELS[t.subjectType as SubjectType]}: ${t.waiting} waiting`}
            >
              <strong>{t.waiting}</strong>
              <span>{SUBJECT_LABELS[t.subjectType as SubjectType]} waiting</span>
              <span className="muted">
                {t.underReview} in review · {t.overdue} overdue
                {t.oldestHours !== null && t.oldestHours !== undefined
                  ? ` · oldest ${ageLabel(t.oldestHours)}`
                  : ''}
              </span>
            </Link>
          ))}
        </section>
      ) : null}
      {sla.data ? (
        <SlaPanel sla={sla.data.data} />
      ) : (
        <p className="alert" role="alert">
          {errorOf(sla.error, sla.response).message}
        </p>
      )}
      <section className="card" aria-label="Verification cases">
        <div className="toolbar">
          <form className="filters" role="search" method="get">
            <label className="field">
              Type
              <select className="input" name="type" defaultValue={type ?? ''}>
                <option value="">All</option>
                {SUBJECT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {SUBJECT_LABELS[t]}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              Status
              <select className="input" name="status" defaultValue={status ?? ''}>
                <option value="">Waiting and in review</option>
                {CASE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {titleCase(s)}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              Assigned
              <select className="input" name="assigned" defaultValue={assigned ?? ''}>
                <option value="">Anyone</option>
                <option value="mine">Mine</option>
                <option value="unassigned">Unassigned</option>
              </select>
            </label>
            <label className="field">
              <span>
                <input type="checkbox" name="overdue" value="1" defaultChecked={overdue} /> Overdue
                only
              </span>
            </label>
            <button className="button" type="submit">
              Apply
            </button>
            {type || status || assigned || overdue ? (
              <Link className="button secondary" href="/verification">
                Clear
              </Link>
            ) : null}
          </form>
        </div>
        {!data ? (
          <p className="alert" role="alert" style={{ margin: 16 }}>
            {errorOf(error, response).message}
          </p>
        ) : (
          <>
            <DataTable
              caption="Verification cases"
              rows={data.data}
              rowKey={(c) => c.id}
              empty="No cases match."
              columns={[
                {
                  key: 'applicant',
                  header: 'Applicant',
                  render: (c) => (
                    <>
                      <strong>{c.applicantName}</strong>
                      {c.applicantHandle ? <div className="muted">@{c.applicantHandle}</div> : null}
                    </>
                  ),
                },
                {
                  key: 'type',
                  header: 'Type',
                  render: (c) => (
                    <>
                      {SUBJECT_LABELS[c.subjectType as SubjectType]}
                      {c.subjectLabel ? <div className="muted">{c.subjectLabel}</div> : null}
                    </>
                  ),
                },
                {
                  key: 'age',
                  header: 'Waiting',
                  render: (c) => (
                    <>
                      {c.submittedAt ? ageLabel(c.ageHours) : 'Draft'}
                      {c.overdue ? <span className="pill danger">Overdue</span> : null}
                    </>
                  ),
                },
                {
                  key: 'status',
                  header: 'Status',
                  render: (c) => (
                    <>
                      <span className={`pill ${statusTone(c.status)}`.trim()}>
                        {titleCase(c.status)}
                      </span>
                      {c.reviewerName ? <div className="muted">{c.reviewerName}</div> : null}
                    </>
                  ),
                },
                {
                  key: 'open',
                  header: '',
                  render: (c) => <Link href={`/verification/${c.id}`}>Open</Link>,
                },
              ]}
            />
            {data.meta ? (
              <Pagination
                meta={data.meta as { page: number; limit: number; total: number }}
                basePath="/verification"
                query={{ type, status, assigned, overdue: overdue ? '1' : undefined }}
              />
            ) : null}
          </>
        )}
      </section>
    </>
  );
}
