import Link from 'next/link';
import { DataTable, Pagination } from '@/components/ui/data-table';
import { errorOf } from '@/lib/api';
import { can, currentAdmin } from '@/lib/admin';
import { getMembershipReport, listMemberships } from '@/lib/membership-api';
import {
  MEMBERSHIP_SOURCES,
  MEMBERSHIP_STATUSES,
  SOURCE_LABEL,
  formatMoney,
  statusLabel,
  statusTone,
} from '@/lib/membership';
import { GrantMembership } from './grant-membership';

export const metadata = { title: 'Memberships' };

type SearchParams = Promise<{ status?: string; source?: string; q?: string; page?: string }>;

const pick = (v: string | undefined, allowed: readonly string[]) =>
  v && allowed.includes(v) ? v : undefined;

const day = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString('en-KE') : '—';

export default async function MembershipsPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const me = await currentAdmin();
  if (!can(me.permissions, 'membership.manage')) {
    return (
      <div className="card empty" role="alert">
        You do not have access to Memberships.
      </div>
    );
  }
  const page = Math.max(1, Number.parseInt(sp.page ?? '1', 10) || 1);
  const status = pick(sp.status, MEMBERSHIP_STATUSES);
  const source = pick(sp.source, MEMBERSHIP_SOURCES);
  const q = sp.q?.trim() || undefined;
  const [list, rep] = await Promise.all([
    listMemberships({ page, limit: 20, status, source, q }),
    getMembershipReport(),
  ]);
  const { data, error, response } = list;
  const r = rep.data?.data;
  const filtered = Boolean(status || source || q);

  return (
    <>
      <div className="page-head">
        <h1>Memberships</h1>
        <p>
          Atarah Pro memberships, newest first. Grant, extend or end Pro with a reason; every change
          is in the audit log and the member&apos;s history. Paid subscriptions are created by the
          member&apos;s own M-Pesa payment, not here.
        </p>
        <p className="row-actions">
          <Link className="button secondary" href="/memberships/scholarships">
            Scholarship queue
          </Link>
          <Link className="button secondary" href="/memberships/plan">
            Plan price
          </Link>
        </p>
      </div>

      {r ? (
        <section aria-label="Pro at a glance" style={{ marginBottom: 16 }}>
          <ul className="tiles">
            <li className="card tile">
              <span className="label">Active Pro</span>
              <span className="value">{r.activePro}</span>
              <span className="muted">
                {r.pastDue} payment due, {r.cancelledStillActive} cancelled but running
              </span>
            </li>
            <li className="card tile">
              <span className="label">Monthly recurring</span>
              <span className="value">{formatMoney(r.monthlyRecurringMinor, r.currency)}</span>
              <span className="muted">Paid memberships that renew</span>
            </li>
            <li className="card tile">
              <span className="label">Started, last 30 days</span>
              <span className="value">{r.startedLast30Days}</span>
              <span className="muted">{r.renewedLast30Days} paid renewals</span>
            </li>
            <li className="card tile">
              <span className="label">Churn, last 30 days</span>
              <span className="value">
                {r.churnedLast30Days} ({Math.round(r.churnRate * 100)}%)
              </span>
              <span className="muted">Ended, revoked or refunded</span>
            </li>
            <li className="card tile">
              <span className="label">Scholarships</span>
              <span className="value">{r.scholarshipMembersActive} active</span>
              <span className="muted">
                {r.scholarshipsSubmitted} applied in 30 days, {r.scholarshipsApproved} approved,{' '}
                {r.scholarshipsRejected} not approved
              </span>
            </li>
          </ul>
        </section>
      ) : null}

      <GrantMembership />

      <section className="card" aria-label="Memberships">
        <form className="filters" role="search" method="get">
          <label className="field">
            Search
            <input
              className="input"
              type="search"
              name="q"
              defaultValue={q ?? ''}
              placeholder="Name, email or phone"
            />
          </label>
          <label className="field">
            Status
            <select className="select" name="status" defaultValue={status ?? ''}>
              <option value="">Any</option>
              {MEMBERSHIP_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {statusLabel(s)}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Source
            <select className="select" name="source" defaultValue={source ?? ''}>
              <option value="">Any</option>
              {MEMBERSHIP_SOURCES.map((s) => (
                <option key={s} value={s}>
                  {SOURCE_LABEL[s]}
                </option>
              ))}
            </select>
          </label>
          <button className="button" type="submit">
            Apply
          </button>
          {filtered ? (
            <Link className="button secondary" href="/memberships">
              Clear
            </Link>
          ) : null}
        </form>
        {!data ? (
          <p className="alert" role="alert" style={{ margin: 16 }}>
            {errorOf(error, response).message}
          </p>
        ) : (
          <>
            <DataTable
              caption="Memberships"
              rows={data.data}
              rowKey={(m) => m.id}
              empty={filtered ? 'No memberships match these filters.' : 'No memberships yet.'}
              columns={[
                {
                  key: 'member',
                  header: 'Member',
                  render: (m) => <Link href={`/memberships/${m.id}`}>{m.memberName}</Link>,
                },
                { key: 'email', header: 'Email', render: (m) => m.memberEmail ?? '—' },
                {
                  key: 'source',
                  header: 'Source',
                  render: (m) => SOURCE_LABEL[m.source] ?? m.source,
                },
                {
                  key: 'status',
                  header: 'Status',
                  render: (m) => (
                    <span className={`pill ${statusTone(m.status)}`.trim()}>
                      {statusLabel(m.status)}
                      {m.entitled ? '' : ' · no access'}
                    </span>
                  ),
                },
                { key: 'start', header: 'Started', render: (m) => day(m.startsAt) },
                { key: 'end', header: 'Period ends', render: (m) => day(m.currentPeriodEnd) },
              ]}
            />
            {data.meta ? (
              <Pagination
                meta={data.meta as { page: number; limit: number; total: number }}
                basePath="/memberships"
                query={{ status, source, q }}
              />
            ) : null}
          </>
        )}
      </section>
    </>
  );
}
