import Link from 'next/link';
import { can, currentAdmin } from '@/lib/admin';
import { getPlan } from '@/lib/membership-api';
import { formatMoney } from '@/lib/membership';
import { PriceForm } from './price-form';

export const metadata = { title: 'Plan price' };

export default async function PlanPage() {
  const me = await currentAdmin();
  if (!can(me.permissions, 'membership.manage')) {
    return (
      <div className="card empty" role="alert">
        You do not have access to Memberships.
      </div>
    );
  }
  const { data, response } = await getPlan();
  if (!data) throw new Error(`Could not load the plan (${response.status}).`);
  const p = data.data;

  return (
    <>
      <div className="page-head">
        <p>
          <Link href="/memberships">All memberships</Link>
        </p>
        <h1>Pro plan price</h1>
        <p>
          The monthly price members see and pay. A change applies to new payments and renewals; a
          month already paid is not affected. It needs a reason and a fresh authenticator code and
          is kept in the audit log.
        </p>
      </div>
      <section className="card" aria-label="Plan" style={{ padding: 20 }}>
        <dl className="detail-list">
          <dt>Price now</dt>
          <dd>
            {p.priceLabel} ({formatMoney(p.priceMinor, p.currency)})
          </dd>
          <dt>Grace period</dt>
          <dd>{p.graceDays} days after the period ends</dd>
          <dt>Renewal reminder</dt>
          <dd>{p.reminderDays} days before it ends</dd>
          <dt>Scholarship length</dt>
          <dd>{p.scholarshipMonths} months by default</dd>
        </dl>
        <p className="muted">
          The grace period, reminder and scholarship length are platform settings (Settings).
        </p>
      </section>
      <PriceForm currentMinor={p.priceMinor} currency={p.currency} />
    </>
  );
}
