'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { errorOf, needsReauth, sessionRedirectFor } from '@/lib/api';
import { can, currentAdmin } from '@/lib/admin';
import {
  addPick,
  commitOrgImport,
  createOrganisation,
  endPick,
  previewOrgImport,
  refreshStats,
  transitionOrganisation,
  updateOrganisation,
  type OrgImportReport,
  type OrgImportResult,
  type OrgTransition,
} from '@/lib/economy-api';
import {
  IMPORT_MAX_BYTES,
  toOrgPayload,
  validateOrgForm,
  validatePickReason,
  type OrgForm,
} from '@/lib/economy';
import type { ActionResult } from '@/app/actions';

const DENIED = 'You do not have permission to do that.';
const PERMISSION = 'creative-economy.manage';
const BASE = '/creative-economy';
const AUDIT = '/audit-logs';

async function allowed(): Promise<boolean> {
  const me = await currentAdmin();
  return can(me.permissions, PERMISSION);
}

const MESSAGES: Record<number, string> = {
  403: DENIED,
  404: 'That no longer exists. Reload the page.',
  409: 'That changed or already exists. Reload and try again.',
};

/** An API response as an action result: a stale authenticator check asks for the code again. */
function settle(error: unknown, response: Response, paths: string[]): ActionResult {
  if (response.ok) {
    for (const p of paths) revalidatePath(p, 'layout');
    return { ok: true };
  }
  const e = errorOf(error, response);
  if (needsReauth(e)) return { ok: false, reauth: true, error: e.message };
  const gone = sessionRedirectFor(e);
  if (gone) redirect(gone);
  return {
    ok: false,
    error: e.status === 400 ? e.message : (MESSAGES[e.status ?? 0] ?? e.message),
  };
}

export async function saveOrganisationAction(
  id: string | null,
  form: OrgForm,
): Promise<ActionResult> {
  if (!(await allowed())) return { ok: false, error: DENIED };
  const problem = validateOrgForm(form);
  if (problem) return { ok: false, error: problem };
  const body = toOrgPayload(form);
  const res = id ? await updateOrganisation(id, body) : await createOrganisation(body);
  return settle(res.error, res.response, [BASE, AUDIT]);
}

export async function transitionOrganisationAction(
  id: string,
  verb: OrgTransition,
): Promise<ActionResult> {
  if (!(await allowed())) return { ok: false, error: DENIED };
  const res = await transitionOrganisation(id, verb);
  return settle(res.error, res.response, [BASE, AUDIT]);
}

export type PreviewResult = { ok: true; report: OrgImportReport } | { ok: false; error: string };

export async function previewOrgImportAction(csv: string): Promise<PreviewResult> {
  if (!(await allowed())) return { ok: false, error: DENIED };
  if (csv.trim().length < 10) return { ok: false, error: 'Choose a CSV file or paste its rows.' };
  if (new Blob([csv]).size > IMPORT_MAX_BYTES)
    return { ok: false, error: 'That file is too large (1 MB at most).' };
  const { data, error, response } = await previewOrgImport(csv);
  if (data) return { ok: true, report: data.data };
  const out = settle(error, response, []);
  return { ok: false, error: out.ok ? 'Could not check the file.' : out.error };
}

export type CommitResult = { ok: true; result: OrgImportResult } | { ok: false; error: string };

/** Creates the valid rows as drafts. An import never publishes. */
export async function commitOrgImportAction(csv: string): Promise<CommitResult> {
  if (!(await allowed())) return { ok: false, error: DENIED };
  const { data, error, response } = await commitOrgImport(csv);
  if (data) {
    for (const p of [BASE, AUDIT]) revalidatePath(p, 'layout');
    return { ok: true, result: data.data };
  }
  const out = settle(error, response, []);
  return { ok: false, error: out.ok ? 'Could not import the file.' : out.error };
}

export async function addPickAction(handle: string, reason: string): Promise<ActionResult> {
  if (!(await allowed())) return { ok: false, error: DENIED };
  const problem = validatePickReason(handle, reason);
  if (problem) return { ok: false, error: problem };
  const res = await addPick(handle.trim().replace(/^@/, ''), reason.trim());
  return settle(res.error, res.response, [`${BASE}/rising-talent`, AUDIT]);
}

export async function endPickAction(id: string, reason: string): Promise<ActionResult> {
  if (!(await allowed())) return { ok: false, error: DENIED };
  if (reason.trim().length < 3) return { ok: false, error: 'Say why this pick is ending.' };
  const res = await endPick(id, reason.trim());
  return settle(res.error, res.response, [`${BASE}/rising-talent`, AUDIT]);
}

export async function refreshStatsAction(): Promise<ActionResult> {
  if (!(await allowed())) return { ok: false, error: DENIED };
  const res = await refreshStats();
  return settle(res.error, res.response, [`${BASE}/figures`, AUDIT]);
}
