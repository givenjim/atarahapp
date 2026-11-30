import Link from 'next/link';
import { errorOf } from '@/lib/api';
import { can, currentAdmin } from '@/lib/admin';
import { listBookings } from '@/lib/mentorship-api';
import { BOOKING_STATUSES, bookingStatusLabel } from '@/lib/mentorship';
import { BookingsTable } from '../bookings-table';

export const metadata = { title: 'Mentorship bookings' };

type SearchParams = Promise<{ status?: string; page?: string }>;

export default async function BookingsPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const me = await currentAdmin();
  if (!can(me.permissions, 'mentor.manage')) {
    return (
      <div className="card empty" role="alert">
        You do not have access to Mentorship.
      </div>
    );
  }
  const page = Math.max(1, Number.parseInt(sp.page ?? '1', 10) || 1);
  const status = (BOOKING_STATUSES as readonly string[]).includes(sp.status ?? '')
    ? sp.status
    : undefined;
  const { data, error, response } = await listBookings({ page, limit: 20, status });

  return (
    <>
      <div className="page-head">
        <h1>Bookings</h1>
        <p>Every mentorship session. Open one to cancel it, record a no-show or refund it.</p>
      </div>
      <section className="card" aria-label="Bookings">
        <div className="toolbar">
          <nav className="filters" aria-label="Booking status">
            <Link
              className={`button small ${status ? 'secondary' : ''}`.trim()}
              href="/mentorship/bookings"
            >
              All
            </Link>
            {BOOKING_STATUSES.map((s) => (
              <Link
                key={s}
                className={`button small ${s === status ? '' : 'secondary'}`.trim()}
                href={`/mentorship/bookings?status=${s}`}
                aria-current={s === status ? 'page' : undefined}
              >
                {bookingStatusLabel(s)}
              </Link>
            ))}
          </nav>
        </div>
        {!data ? (
          <p className="alert" role="alert" style={{ margin: 16 }}>
            {errorOf(error, response).message}
          </p>
        ) : (
          <BookingsTable
            rows={data.data}
            meta={data.meta}
            basePath="/mentorship/bookings"
            query={{ status }}
            caption="Bookings"
            empty="No bookings."
          />
        )}
      </section>
    </>
  );
}
