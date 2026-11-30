import { can, currentAdmin } from '@/lib/admin';
import { NoAccess } from '../finance-ui';
import { ReconcileForm } from './reconcile-form';

export const metadata = { title: 'Reconciliation' };

export default async function ReconciliationPage() {
  const me = await currentAdmin();
  if (!can(me.permissions, 'finance.reconcile')) {
    return <NoAccess what="You do not have permission to reconcile statements." />;
  }
  return (
    <>
      <div className="page-head">
        <h1>Reconciliation</h1>
        <p>
          Compare a provider statement (for example the M-Pesa statement) with our payments. This
          report only compares. Nothing was changed: no payment, refund or ledger row is touched.
        </p>
      </div>
      <ReconcileForm />
    </>
  );
}
