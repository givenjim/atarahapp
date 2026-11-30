import { errorOf } from '@/lib/api';
import { can, currentAdmin } from '@/lib/admin';
import { listBookings } from '@/lib/mentorship-api';
import { BookingsTable } from '../bookings-table';

export const metadata = { title: 'Mentorship cancellations' };

type SearchParams = Promise<{ page?: string }>;

export default async function CancellationsPage({ searchParams }: { searchParams: SearchParams }) {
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
  const { data, error, response } = await listBookings({ page, limit: 20, cancellations: true });

  return (
    <>
      <div className="page-head">
        <h1>Cancellations</h1>
        <p>Sessions cancelled, declined or marked as a no-show.</p>
      </div>
      <section className="card" aria-label="Cancellations">
        {!data ? (
          <p className="alert" role="alert" style={{ margin: 16 }}>
            {errorOf(error, response).message}
          </p>
        ) : (
          <BookingsTable
            rows={data.data}
            meta={data.meta}
            basePath="/mentorship/cancellations"
            query={{}}
            caption="Cancelled bookings"
            empty="No cancellations."
          />
        )}
      </section>
    </>
  );
}
