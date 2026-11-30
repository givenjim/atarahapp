import Link from 'next/link';
import { DataTable, Pagination } from '@/components/ui/data-table';
import { errorOf } from '@/lib/api';
import { can, currentAdmin } from '@/lib/admin';
import { listFeedback } from '@/lib/mentorship-api';
import { titleCase, when } from '@/lib/mentorship';
import { FeedbackModeration } from '../booking-actions-ui';

export const metadata = { title: 'Mentorship reviews' };

type SearchParams = Promise<{ visibility?: string; page?: string }>;

const VISIBILITIES = ['VISIBLE', 'HIDDEN'] as const;

export default async function ReviewsPage({ searchParams }: { searchParams: SearchParams }) {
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
  const visibility = (VISIBILITIES as readonly string[]).includes(sp.visibility ?? '')
    ? sp.visibility
    : 'VISIBLE';
  const { data, error, response } = await listFeedback({ page, limit: 20, visibility });

  return (
    <>
      <div className="page-head">
        <h1>Reviews</h1>
        <p>
          Mentees&apos; ratings and comments. Hide one that breaks the rules; a hidden review no
          longer shows or counts. Every decision is audited.
        </p>
      </div>
      <section className="card" aria-label="Reviews">
        <div className="toolbar">
          <nav className="filters" aria-label="Review visibility">
            {VISIBILITIES.map((v) => (
              <Link
                key={v}
                className={`button small ${v === visibility ? '' : 'secondary'}`.trim()}
                href={`/mentorship/reviews?visibility=${v}`}
                aria-current={v === visibility ? 'page' : undefined}
              >
                {titleCase(v)}
              </Link>
            ))}
          </nav>
        </div>
        {!data ? (
          <p className="alert" role="alert" style={{ margin: 16 }}>
            {errorOf(error, response).message}
          </p>
        ) : (
          <>
            <DataTable
              caption="Mentor reviews"
              rows={data.data}
              rowKey={(f) => f.id}
              empty={`No ${titleCase(visibility ?? 'VISIBLE').toLowerCase()} reviews.`}
              columns={[
                {
                  key: 'review',
                  header: 'Review',
                  render: (f) => (
                    <>
                      <strong>{f.rating} / 5</strong>
                      <div>{f.comment ?? <span className="muted">No comment.</span>}</div>
                      {f.moderationNote ? (
                        <div className="muted">Moderation note: {f.moderationNote}</div>
                      ) : null}
                    </>
                  ),
                },
                {
                  key: 'people',
                  header: 'Mentee · Mentor',
                  render: (f) => (
                    <>
                      {f.menteeName}
                      <div className="muted">{f.mentorName}</div>
                    </>
                  ),
                },
                {
                  key: 'when',
                  header: 'Left',
                  render: (f) => (
                    <>
                      {when(f.createdAt)}
                      <div>
                        <Link href={`/mentorship/bookings/${f.bookingId}`}>Booking</Link>
                      </div>
                    </>
                  ),
                },
                {
                  key: 'actions',
                  header: 'Actions',
                  render: (f) => (
                    <FeedbackModeration
                      id={f.id}
                      mentorName={f.mentorName}
                      hidden={f.visibility === 'HIDDEN'}
                    />
                  ),
                },
              ]}
            />
            {data.meta ? (
              <Pagination
                meta={data.meta as { page: number; limit: number; total: number }}
                basePath="/mentorship/reviews"
                query={{ visibility }}
              />
            ) : null}
          </>
        )}
      </section>
    </>
  );
}
