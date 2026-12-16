'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { saveOrganisationAction } from '@/app/creative-economy-actions';
import { FormDialog } from '@/components/ui/form-dialog';
import { emptyOrgForm, ORG_TYPES, TYPE_LABELS, validateOrgForm, type OrgForm } from '@/lib/economy';

/** Add an organisation (always saved as a draft), or edit one (`id` and `initial` set). */
export function OrgFormDialog({
  id,
  initial,
  counties,
}: {
  id?: string;
  initial?: OrgForm;
  counties: Array<{ id: string; name: string }>;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState<OrgForm>(initial ?? emptyOrgForm());
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const set = <K extends keyof OrgForm>(k: K, v: OrgForm[K]) => setF((p) => ({ ...p, [k]: v }));
  const creating = !id;

  const close = () => {
    setOpen(false);
    setError(null);
  };
  const submit = () => {
    const problem = validateOrgForm(f);
    if (problem) return setError(problem);
    start(async () => {
      const res = await saveOrganisationAction(id ?? null, f);
      if (res.ok) {
        close();
        if (creating) setF(emptyOrgForm());
        router.refresh();
      } else {
        setError(res.error);
      }
    });
  };

  return (
    <>
      <button
        type="button"
        className={`button ${creating ? '' : 'secondary small'}`.trim()}
        onClick={() => setOpen(true)}
      >
        {creating ? 'New organisation' : 'Edit'}
      </button>
      <FormDialog
        open={open}
        title={creating ? 'New organisation' : 'Edit organisation'}
        submitLabel={creating ? 'Add as draft' : 'Save changes'}
        pending={pending}
        error={error}
        onSubmit={submit}
        onCancel={close}
      >
        <label className="field">
          Name
          <input
            className="input"
            value={f.name}
            maxLength={140}
            onChange={(e) => set('name', e.target.value)}
          />
        </label>
        <label className="field">
          Type
          <select
            className="select"
            value={f.type}
            onChange={(e) => set('type', e.target.value as OrgForm['type'])}
          >
            {ORG_TYPES.map((t) => (
              <option key={t} value={t}>
                {TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          County
          <select
            className="select"
            value={f.countyId}
            onChange={(e) => set('countyId', e.target.value)}
          >
            <option value="">None yet</option>
            {counties.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <span className="muted">An organisation needs a county before it can be published.</span>
        </label>
        <label className="field">
          Town (optional)
          <input
            className="input"
            value={f.town}
            maxLength={80}
            onChange={(e) => set('town', e.target.value)}
          />
        </label>
        <label className="field">
          Description (optional)
          <textarea
            className="textarea"
            rows={3}
            value={f.description}
            maxLength={600}
            onChange={(e) => set('description', e.target.value)}
          />
        </label>
        <label className="field">
          Website
          <input
            className="input"
            type="url"
            value={f.website}
            placeholder="https://"
            onChange={(e) => set('website', e.target.value)}
          />
          <span className="muted">
            Members open it through the “Leaving Atarah” confirmation. https only.
          </span>
        </label>
        <label className="field" style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <input
            type="checkbox"
            checked={f.verified}
            onChange={(e) => set('verified', e.target.checked)}
          />
          Verified: I have checked this organisation and its website
        </label>
      </FormDialog>
    </>
  );
}
