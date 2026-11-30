import Link from 'next/link';
import { DataTable, Pagination } from '@/components/ui/data-table';
import type { AdminBooking } from '@/lib/mentorship-api';
import { bookingStatusLabel, bookingTone, formatMoney, when } from '@/lib/mentorship';

/** The shared bookings table (all bookings and cancellations). */
export function BookingsTable({
  rows,
  meta,
  basePath,
  query,
  caption,
  empty,
}: {
  rows: AdminBooking[];
  meta: unknown;
  basePath: string;
  query: Record<string, string | undefined>;
  caption: string;
  empty: string;
}) {
  return (
    <>
      <DataTable
        caption={caption}
        rows={rows}
        rowKey={(b) => b.id}
        empty={empty}
        columns={[
          {
            key: 'session',
            header: 'Session',
            render: (b) => (
              <>
                <Link href={`/mentorship/bookings/${b.id}`}>
                  <strong>{b.sessionName}</strong>
                </Link>
                <div className="muted">{when(b.startsAt)}</div>
              </>
            ),
          },
          {
            key: 'people',
            header: 'Mentee · Mentor',
            render: (b) => (
              <>
                {b.mentee.name}
                <div className="muted">{b.mentor.name}</div>
              </>
            ),
          },
          {
            key: 'status',
            header: 'Status',
            render: (b) => (
              <span className={`pill ${bookingTone(b.status)}`.trim()}>
                {bookingStatusLabel(b.status)}
              </span>
            ),
          },
          {
            key: 'total',
            header: 'Total',
            render: (b) => (
              <>
                {formatMoney(b.totalMinor, b.currency)}
                {b.refundMinor ? (
                  <div className="muted">Refunded {formatMoney(b.refundMinor, b.currency)}</div>
                ) : null}
              </>
            ),
          },
        ]}
      />
      {meta ? (
        <Pagination
          meta={meta as { page: number; limit: number; total: number }}
          basePath={basePath}
          query={query}
        />
      ) : null}
    </>
  );
}
