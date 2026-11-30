'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { errorOf, needsReauth, sessionRedirectFor } from '@/lib/api';
import { can, currentAdmin } from '@/lib/admin';
import { reconcileStatement, type ReconcileReport } from '@/lib/finance-api';
import { clampTolerance, financeMessage, MAX_STATEMENT_BYTES } from '@/lib/finance';

export type ReconcileResult =
  | { ok: true; report: ReconcileReport }
  | { ok: false; reauth: true; error: string }
  | { ok: false; reauth?: false; error: string };

/**
 * Compares a provider statement with our payments. It only reports: the API never changes a payment. Needs
 * `finance.reconcile` and a fresh authenticator code (the API answers REAUTH_REQUIRED and the dialog asks).
 */
export async function reconcileAction(input: {
  csv: string;
  toleranceDays: string;
}): Promise<ReconcileResult> {
  const me = await currentAdmin();
  if (!can(me.permissions, 'finance.reconcile')) {
    return { ok: false, error: 'You do not have permission to reconcile statements.' };
  }
  if (!input.csv.trim()) return { ok: false, error: 'The statement is empty.' };
  if (new TextEncoder().encode(input.csv).length > MAX_STATEMENT_BYTES) {
    return { ok: false, error: 'The statement is larger than 1 MB. Split it by month.' };
  }
  const { data, error, response } = await reconcileStatement(
    input.csv,
    clampTolerance(input.toleranceDays),
  );
  if (data) {
    revalidatePath('/audit-logs');
    return { ok: true, report: data.data };
  }
  const e = errorOf(error, response);
  if (needsReauth(e)) return { ok: false, reauth: true, error: e.message };
  const gone = sessionRedirectFor(e);
  if (gone) redirect(gone);
  return { ok: false, error: financeMessage(e.status, e.message) };
}
