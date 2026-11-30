import Link from 'next/link';
import { notFound } from 'next/navigation';
import { can, currentAdmin } from '@/lib/admin';
import { getMembership } from '@/lib/membership-api';
import { EVENT_LABEL, SOURCE_LABEL, statusLabel, statusTone } from '@/lib/membership';
import { MembershipActions } from './membership-actions';

export const metadata = { title: 'Membership' };

const when = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString('en-KE') : '—';

export default async function MembershipPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await currentAdmin();
  if (!can(me.permissions, 'membership.manage')) {
    return (
      <div className="card empty" role="alert">
        You do not have access to Memberships.
      </div>
    );
  }
  const { data, response } = await getMembership(id);
  if (!data) {
    if (response.status === 404 || response.status === 400) notFound();
    throw new Error(`Could not load the membership (${response.status}).`);
  }
  const m = data.data;
  const live = m.status !== 'EXPIRED' && m.entitled;

  return (
    <>
      <div className="page-head">
        <p>
          <Link href="/memberships">All memberships</Link>
        </p>
        <h1>{m.memberName}</h1>
        <p>
          <span className={`pill ${statusTone(m.status)}`.trim()}>{statusLabel(m.status)}</span>{' '}
          {SOURCE_LABEL[m.source] ?? m.source}
          {m.entitled ? '' : ' · Pro is closed for this member'}
        </p>
      </div>

      <section className="card" aria-label="Details" style={{ padding: 20 }}>
        <dl className="detail-list">
          <dt>Member</dt>
          <dd>
            <Link href={`/users/${m.userId}`}>{m.memberName}</Link>
            {m.memberEmail ? <span className="muted"> · {m.memberEmail}</span> : null}
          </dd>
          <dt>Started</dt>
          <dd>{when(m.startsAt)}</dd>
          <dt>Period ends</dt>
          <dd>{when(m.currentPeriodEnd)}</dd>
          <dt>Cancelled</dt>
          <dd>{when(m.cancelledAt)}</dd>
        </dl>
      </section>

      <MembershipActions membershipId={m.id} canChange={live} />

      <section className="card" aria-label="History" style={{ padding: 20 }}>
        <h2>History</h2>
        {m.history.length === 0 ? (
          <p className="muted">No history yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <caption className="sr-only">Membership history, newest first</caption>
              <thead>
                <tr>
                  <th scope="col">When</th>
                  <th scope="col">What happened</th>
                  <th scope="col">Period end</th>
                  <th scope="col">Reason</th>
                </tr>
              </thead>
              <tbody>
                {m.history.map((h) => (
                  <tr key={h.id}>
                    <td>{when(h.createdAt)}</td>
                    <td>{EVENT_LABEL[h.type] ?? h.type}</td>
                    <td>{when(h.periodEnd)}</td>
                    <td>{h.reason ?? (h.paymentId ? 'Payment received' : '—')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
