import type { ReactNode } from 'react';
import { can, currentAdmin } from '@/lib/admin';
import { FinanceTabs, type FinanceTab } from './finance-tabs';

export default async function FinanceLayout({ children }: { children: ReactNode }) {
  const me = await currentAdmin();
  const tabs: FinanceTab[] = [];
  if (can(me.permissions, 'finance.view')) {
    tabs.push(
      { href: '/finance', label: 'Overview', exact: true },
      { href: '/finance/membership', label: 'Membership revenue' },
      { href: '/finance/mentorship', label: 'Mentorship earnings' },
      { href: '/finance/failed', label: 'Failed payments' },
    );
  }
  if (can(me.permissions, 'finance.export')) {
    tabs.push({ href: '/finance/exports', label: 'Exports' });
  }
  if (can(me.permissions, 'finance.reconcile')) {
    tabs.push({ href: '/finance/reconciliation', label: 'Reconciliation' });
  }
  return (
    <>
      <FinanceTabs tabs={tabs} />
      {children}
    </>
  );
}
