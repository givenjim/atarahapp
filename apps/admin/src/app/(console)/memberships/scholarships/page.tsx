import Link from 'next/link';
import { DataTable, Pagination } from '@/components/ui/data-table';
import { errorOf } from '@/lib/api';
import { can, currentAdmin } from '@/lib/admin';
import { listScholarships } from '@/lib/membership-api';
import {
  SCHOLARSHIP_CATEGORY_LABEL,
  SCHOLARSHIP_STATUSES,
  SCHOLARSHIP_STATUS_LABEL,
} from '@/lib/membership';

export const metadata = { title: 'Scholarship queue' };

type SearchParams = Promise<{ status?: string; page?: string }>;

const when = (iso: string) => new Date(iso).toLocaleString('en-KE');

export default async function ScholarshipsPage({ searchParams }: { searchParams: SearchParams }) {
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
  const status = SCHOLARSHIP_STATUSES.find((s) => s === sp.status) ?? 'SUBMITTED';
  const { data, error, response } = await listScholarships({ page, limit: 20, status });

  return (
    <>
      <div className="page-head">
        <p>
          <Link href="/memberships">All memberships</Link>
        </p>
        <h1>Scholarship queue</h1>
        <p>
          Applications for free Pro. Open one to read the statement and evidence, then approve (Pro
          for the set period) or decline with a note the member will read. Waiting applications are
          shown oldest first.
        </p>
      </div>
      <section className="card" aria-label="Scholarship applications">
        <form className="filters" role="search" method="get">
          <label className="field">
            Status
            <select className="select" name="status" defaultValue={status}>
              {SCHOLARSHIP_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {SCHOLARSHIP_STATUS_LABEL[s]}
                </option>
              ))}
            </select>
          </label>
          <button className="button" type="submit">
            Apply
          </button>
        </form>
        {!data ? (
          <p className="alert" role="alert" style={{ margin: 16 }}>
            {errorOf(error, response).message}
          </p>
        ) : (
          <>
            <DataTable
              caption="Scholarship applications"
              rows={data.data}
              rowKey={(a) => a.id}
              empty="Nothing here."
              columns={[
                {
                  key: 'who',
                  header: 'Applicant',
                  render: (a) => (
                    <Link href={`/memberships/scholarships/${a.id}`}>{a.applicantName}</Link>
                  ),
                },
                {
                  key: 'cat',
                  header: 'Category',
                  render: (a) => SCHOLARSHIP_CATEGORY_LABEL[a.category] ?? a.category,
                },
                { key: 'inst', header: 'Institution or programme', render: (a) => a.institution },
                { key: 'ev', header: 'Evidence', render: (a) => (a.hasEvidence ? 'Yes' : 'No') },
                { key: 'when', header: 'Applied', render: (a) => when(a.createdAt) },
                {
                  key: 'status',
                  header: 'Status',
                  render: (a) => SCHOLARSHIP_STATUS_LABEL[a.status] ?? a.status,
                },
              ]}
            />
            {data.meta ? (
              <Pagination
                meta={data.meta as { page: number; limit: number; total: number }}
                basePath="/memberships/scholarships"
                query={{ status }}
              />
            ) : null}
          </>
        )}
      </section>
    </>
  );
}
