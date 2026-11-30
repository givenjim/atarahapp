'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { errorOf, needsReauth, sessionRedirectFor } from '@/lib/api';
import { can, currentAdmin } from '@/lib/admin';
import {
  approveCase,
  claimCase,
  evidenceAccess,
  rejectCase,
  releaseCase,
  requestInfo,
  revokeCase,
  type EvidenceAccess,
} from '@/lib/verification-api';
import {
  expiryProblem,
  feedbackProblem,
  verificationMessage,
  type ActionKind,
} from '@/lib/verification';
import type { ActionResult } from '@/app/actions';

const DENIED = 'You do not have permission to do that.';

async function allowed(permission: 'verification.review' | 'verification.decide') {
  const me = await currentAdmin();
  return can(me.permissions, permission);
}

function settle(error: unknown, response: Response): ActionResult {
  if (response.ok) {
    revalidatePath('/verification', 'layout');
    revalidatePath('/audit-logs', 'layout');
    return { ok: true };
  }
  const e = errorOf(error, response);
  if (needsReauth(e)) return { ok: false, reauth: true, error: e.message };
  const gone = sessionRedirectFor(e);
  if (gone) redirect(gone);
  return { ok: false, error: verificationMessage(e.status, e.message) };
}

export async function claimCaseAction(id: string): Promise<ActionResult> {
  if (!(await allowed('verification.review'))) return { ok: false, error: DENIED };
  const { error, response } = await claimCase(id);
  return settle(error, response);
}

export async function releaseCaseAction(id: string): Promise<ActionResult> {
  if (!(await allowed('verification.review'))) return { ok: false, error: DENIED };
  const { error, response } = await releaseCase(id);
  return settle(error, response);
}

/** One decision. `text` is the note (approve), the feedback (reject), the request (request-info) or the reason (revoke). */
export async function decideCaseAction(
  id: string,
  kind: ActionKind,
  text: string,
  expiresAt?: string,
): Promise<ActionResult> {
  if (!(await allowed('verification.decide'))) return { ok: false, error: DENIED };
  if (kind !== 'approve') {
    const problem = feedbackProblem(text);
    if (problem) return { ok: false, error: problem };
  } else {
    const problem = expiryProblem(expiresAt ?? '');
    if (problem) return { ok: false, error: problem };
  }
  const trimmed = text.trim();
  const { error, response } =
    kind === 'approve'
      ? await approveCase(id, trimmed || undefined, expiresAt || undefined)
      : kind === 'reject'
        ? await rejectCase(id, trimmed)
        : kind === 'request-info'
          ? await requestInfo(id, trimmed)
          : await revokeCase(id, trimmed);
  return settle(error, response);
}

export type EvidenceResult = { ok: true; access: EvidenceAccess } | { ok: false; error: string };

/** Asks for a short-lived address to one file. The API refuses anyone who is not the assigned reviewer. */
export async function openEvidenceAction(id: string, evidenceId: string): Promise<EvidenceResult> {
  if (!(await allowed('verification.review'))) return { ok: false, error: DENIED };
  const { data, error, response } = await evidenceAccess(id, evidenceId);
  if (!response.ok || !data) {
    const e = errorOf(error, response);
    const gone = sessionRedirectFor(e);
    if (gone) redirect(gone);
    return { ok: false, error: verificationMessage(e.status, e.message) };
  }
  return { ok: true, access: data.data };
}
