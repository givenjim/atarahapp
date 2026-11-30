import Link from 'next/link';
import { notFound } from 'next/navigation';
import { can, currentAdmin } from '@/lib/admin';
import { getBooking } from '@/lib/mentorship-api';
import {
  bookingStatusLabel,
  bookingTone,
  canCancelBooking,
  canRecordNoShow,
  formatMoney,
  refundableOf,
  titleCase,
  when,
} from '@/lib/mentorship';
import { BookingActions } from '../../booking-actions-ui';

export const metadata = { title: 'Mentorship booking' };

export default async function BookingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await currentAdmin();
  if (!can(me.permissions, 'mentor.manage')) {
    return (
      <div className="card empty" role="alert">
        You do not have access to Mentorship.
      </div>
    );
  }
  const { data, response } = await getBooking(id);
  if (!data) {
    if (response.status === 404 || response.status === 400) notFound();
    throw new Error(`Could not load the booking (${response.status}).`);
  }
  const b = data.data;
  const money = (n: number) => formatMoney(n, b.currency);

  return (
    <>
      <div className="page-head">
        <p>
          <Link href="/mentorship/bookings">← All bookings</Link>
        </p>
        <h1>
          {b.sessionName} · {money(b.totalMinor)}
        </h1>
      </div>

      <section className="card" aria-label="Booking" style={{ padding: 20 }}>
        <dl className="facts">
          <dt>Status</dt>
          <dd>
            <span className={`pill ${bookingTone(b.status)}`.trim()}>
              {bookingStatusLabel(b.status)}
            </span>
          </dd>
          <dt>Mentee</dt>
          <dd>
            <Link href={`/users/${b.mentee.userId}`}>{b.mentee.name}</Link>
            {b.mentee.email ? <span className="muted"> · {b.mentee.email}</span> : null}
          </dd>
          <dt>Mentor</dt>
          <dd>
            <Link href={`/users/${b.mentor.userId}`}>{b.mentor.name}</Link>
            {b.mentor.email ? <span className="muted"> · {b.mentor.email}</span> : null}
          </dd>
          <dt>Starts</dt>
          <dd>{when(b.startsAt)}</dd>
          <dt>Ends</dt>
          <dd>{when(b.endsAt)}</dd>
          <dt>Booked</dt>
          <dd>{when(b.createdAt)}</dd>
          <dt>Accepted by mentor</dt>
          <dd>{b.accepted ? 'Yes' : 'No'}</dd>
          <dt>Rescheduled</dt>
          <dd>{b.rescheduleCount} time(s)</dd>
          <dt>Objective</dt>
          <dd>{b.objective ?? '—'}</dd>
          <dt>Meeting link</dt>
          <dd>
            {b.meetingLink ? (
              <a href={b.meetingLink} target="_blank" rel="noopener noreferrer">
                {b.meetingLink}
              </a>
            ) : (
              '—'
            )}
          </dd>
          {b.noShowParty ? (
            <>
              <dt>No-show</dt>
              <dd>{b.noShowParty === 'MENTOR' ? 'The mentor' : 'The mentee'}</dd>
            </>
          ) : null}
          {b.cancelReason ? (
            <>
              <dt>Cancel reason</dt>
              <dd>{b.cancelReason}</dd>
            </>
          ) : null}
          <dt>Refunded</dt>
          <dd>{money(b.refundMinor ?? 0)}</dd>
        </dl>
      </section>

      <BookingActions
        id={b.id}
        currency={b.currency}
        canCancel={canCancelBooking(b.status)}
        canNoShow={canRecordNoShow(b.status)}
        canRefund={can(me.permissions, 'payment.manage')}
        refundableMinor={refundableOf(b.payment)}
      />

      <section className="card" aria-label="Payment" style={{ padding: 20 }}>
        <h2>Payment</h2>
        {b.payment ? (
          <dl className="facts">
            <dt>Status</dt>
            <dd>{titleCase(b.payment.status)}</dd>
            <dt>Amount</dt>
            <dd>{money(b.payment.amountMinor)}</dd>
            <dt>Refunded</dt>
            <dd>{money(b.payment.refundedMinor)}</dd>
            <dt>Platform fee</dt>
            <dd>{money(b.payment.platformFeeMinor)}</dd>
            <dt>Receipt</dt>
            <dd>{b.payment.receiptNumber ?? '—'}</dd>
            {can(me.permissions, 'payment.view') ? (
              <>
                <dt>Payments console</dt>
                <dd>
                  <Link href={`/payments/${b.payment.id}`}>Open the payment</Link>
                </dd>
              </>
            ) : null}
          </dl>
        ) : (
          <p className="muted">No payment was made for this booking.</p>
        )}
      </section>

      <section className="card" aria-label="Refunds" style={{ padding: 20 }}>
        <h2>Refunds</h2>
        {b.refunds.length === 0 ? (
          <p className="muted">No refunds.</p>
        ) : (
          <div className="table-wrap">
            <table className="data">
              <caption className="sr-only-text">Refunds</caption>
              <thead>
                <tr>
                  <th scope="col">Requested</th>
                  <th scope="col">Amount</th>
                  <th scope="col">Status</th>
                  <th scope="col">Reason</th>
                </tr>
              </thead>
              <tbody>
                {b.refunds.map((r) => (
                  <tr key={r.id}>
                    <td>{when(r.createdAt)}</td>
                    <td>{money(r.amountMinor)}</td>
                    <td>{titleCase(r.status)}</td>
                    <td>{r.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card" aria-label="Ledger" style={{ padding: 20 }}>
        <h2>Ledger</h2>
        {b.ledger.length === 0 ? (
          <p className="muted">Nothing recorded: the payment has not succeeded.</p>
        ) : (
          <div className="table-wrap">
            <table className="data">
              <caption className="sr-only-text">Ledger entries</caption>
              <thead>
                <tr>
                  <th scope="col">When</th>
                  <th scope="col">Type</th>
                  <th scope="col">Gross</th>
                  <th scope="col">Platform fee</th>
                  <th scope="col">Net to mentor</th>
                </tr>
              </thead>
              <tbody>
                {b.ledger.map((l) => (
                  <tr key={l.id}>
                    <td>{when(l.createdAt)}</td>
                    <td>{l.type === 'PAYMENT' ? 'Payment' : 'Refund'}</td>
                    <td>{money(l.grossMinor)}</td>
                    <td>{money(l.platformFeeMinor)}</td>
                    <td>{money(l.netMinor)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card" aria-label="Feedback" style={{ padding: 20 }}>
        <h2>Feedback</h2>
        {b.feedback ? (
          <>
            <p>
              {b.feedback.rating} / 5{' '}
              <span className={`pill ${b.feedback.visibility === 'HIDDEN' ? 'danger' : ''}`.trim()}>
                {titleCase(b.feedback.visibility)}
              </span>
            </p>
            {b.feedback.comment ? <p>{b.feedback.comment}</p> : null}
            {b.feedback.moderationNote ? (
              <p className="muted">Moderation note: {b.feedback.moderationNote}</p>
            ) : null}
          </>
        ) : (
          <p className="muted">No feedback left.</p>
        )}
      </section>
    </>
  );
}
