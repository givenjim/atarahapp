'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { errorOf, needsReauth, sessionRedirectFor } from '@/lib/api';
import { can, currentAdmin } from '@/lib/admin';
import { AI_PERMISSION, aiMessage, parseLimits, type LimitsForm } from '@/lib/ai';
import { setAiFlag, setAiLimits } from '@/lib/ai-api';
import type { ActionResult } from '@/app/actions';

const DENIED = 'You do not have permission to change AI settings.';

async function allowed(): Promise<boolean> {
  const me = await currentAdmin();
  return can(me.permissions, AI_PERMISSION);
}

function settle(error: unknown, response: Response): ActionResult {
  if (response.ok) {
    revalidatePath('/ai', 'layout');
    revalidatePath('/audit-logs', 'layout');
    return { ok: true };
  }
  const e = errorOf(error, response);
  if (needsReauth(e)) return { ok: false, reauth: true, error: e.message };
  const gone = sessionRedirectFor(e);
  if (gone) redirect(gone);
  return { ok: false, error: aiMessage(e.status, e.message) };
}

/** The per-capability kill switch (and the master switch). Needs a fresh authenticator code; audited by the API. */
export async function setAiFlagAction(key: string, enabled: boolean): Promise<ActionResult> {
  if (!(await allowed())) return { ok: false, error: DENIED };
  const { error, response } = await setAiFlag(key, enabled);
  return settle(error, response);
}

export async function setAiLimitsAction(form: LimitsForm): Promise<ActionResult> {
  if (!(await allowed())) return { ok: false, error: DENIED };
  const parsed = parseLimits(form);
  if (!parsed.ok) return { ok: false, error: parsed.error };
  const { error, response } = await setAiLimits(parsed.value);
  return settle(error, response);
}
