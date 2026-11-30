'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { errorOf, needsReauth, sessionRedirectFor } from '@/lib/api';
import { can, currentAdmin } from '@/lib/admin';
import {
  approveScholarship,
  extendMembership,
  grantMembership,
  rejectScholarship,
  revokeMembership,
  scholarshipEvidence,
  setPlanPrice,
} from '@/lib/membership-api';
import {
  membershipMessage,
  parsePriceShillings,
  validateExtend,
  validateGrant,
  validatePrice,
  validateReason,
} from '@/lib/membership';
import type { ActionResult } from '@/app/actions';

const DENIED = 'You do not have permission to manage memberships.';

/** The backend enforces `membership.manage` on every call; checking here only gives a clearer answer sooner. */
async function mayManage(): Promise<boolean> {
  const me = await currentAdmin();
  return can(me.permissions, 'membership.manage');
}

/** Turns an API response into an action result: a stale authenticator check asks for the code again. */
function settle(error: unknown, response: Response): ActionResult {
  if (response.ok) {
    revalidatePath('/memberships', 'layout');
    revalidatePath('/audit-logs');
    return { ok: true };
  }
  const e = errorOf(error, response);
  if (needsReauth(e)) return { ok: false, reauth: true, error: e.message };
  const gone = sessionRedirectFor(e);
  if (gone) redirect(gone);
  return { ok: false, error: membershipMessage(e.status, e.message) };
}

export async function grantMembershipAction(input: {
  userId: string;
  months: string;
  reason: string;
}): Promise<ActionResult> {
  if (!(await mayManage())) return { ok: false, error: DENIED };
  const problem = validateGrant(input);
  if (problem) return { ok: false, error: problem };
  const { error, response } = await grantMembership({
    userId: input.userId.trim(),
    months: Number(input.months),
    reason: input.reason.trim(),
  });
  return settle(error, response);
}

export async function extendMembershipAction(
  id: string,
  input: { days: string; reason: string },
): Promise<ActionResult> {
  if (!(await mayManage())) return { ok: false, error: DENIED };
  const problem = validateExtend(input);
  if (problem) return { ok: false, error: problem };
  const { error, response } = await extendMembership(id, {
    days: Number(input.days),
    reason: input.reason.trim(),
  });
  return settle(error, response);
}

/** Ends Pro now. Needs a fresh authenticator code. */
export async function revokeMembershipAction(id: string, reason: string): Promise<ActionResult> {
  if (!(await mayManage())) return { ok: false, error: DENIED };
  const problem = validateReason(reason);
  if (problem) return { ok: false, error: problem };
  const { error, response } = await revokeMembership(id, { reason: reason.trim() });
  return settle(error, response);
}

/** The Pro price for new payments. Needs a fresh authenticator code. */
export async function setPriceAction(input: {
  price: string;
  reason: string;
}): Promise<ActionResult> {
  if (!(await mayManage())) return { ok: false, error: DENIED };
  const problem = validatePrice(input);
  if (problem) return { ok: false, error: problem };
  const { error, response } = await setPlanPrice({
    priceMinor: parsePriceShillings(input.price)!,
    reason: input.reason.trim(),
  });
  return settle(error, response);
}

export async function approveScholarshipAction(
  id: string,
  input: { note: string; months: string },
): Promise<ActionResult> {
  if (!(await mayManage())) return { ok: false, error: DENIED };
  const problem = validateReason(input.note);
  if (problem) return { ok: false, error: problem };
  const months = input.months.trim() ? Number(input.months) : undefined;
  if (months !== undefined && (!Number.isInteger(months) || months < 1 || months > 24)) {
    return { ok: false, error: 'Months must be a whole number from 1 to 24.' };
  }
  const { error, response } = await approveScholarship(id, {
    note: input.note.trim(),
    ...(months ? { months } : {}),
  });
  return settle(error, response);
}

export async function rejectScholarshipAction(id: string, note: string): Promise<ActionResult> {
  if (!(await mayManage())) return { ok: false, error: DENIED };
  const problem = validateReason(note);
  if (problem) return { ok: false, error: problem };
  const { error, response } = await rejectScholarship(id, { note: note.trim() });
  return settle(error, response);
}

/** A short-lived address for the evidence file; opening it is audited by the API. */
export async function openEvidenceAction(
  id: string,
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  if (!(await mayManage())) return { ok: false, error: DENIED };
  const { data, error, response } = await scholarshipEvidence(id);
  if (!data) {
    const e = errorOf(error, response);
    return { ok: false, error: membershipMessage(e.status, e.message) };
  }
  return { ok: true, url: data.data.url };
}
