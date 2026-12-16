'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { transitionOrganisationAction } from '@/app/creative-economy-actions';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import type { OrgTransition } from '@/lib/economy-api';

const COPY: Record<
  OrgTransition,
  { button: string; title: string; effect: string; danger: boolean }
> = {
  publish: {
    button: 'Publish',
    title: 'Publish this organisation',
    effect:
      'Members see it on its county page. Check the name, county and website first: a published organisation is public to every member.',
    danger: false,
  },
  archive: {
    button: 'Archive',
    title: 'Archive this organisation',
    effect: 'It disappears from county pages. You can publish it again later.',
    danger: true,
  },
};

/** Publish or archive. Publishing is always a separate, deliberate step: imports and new entries start as drafts. */
export function OrgActions({
  id,
  name,
  status,
}: {
  id: string;
  name: string;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
}) {
  const router = useRouter();
  const [verb, setVerb] = useState<OrgTransition | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const offered: OrgTransition[] =
    status === 'DRAFT'
      ? ['publish', 'archive']
      : status === 'PUBLISHED'
        ? ['archive']
        : ['publish'];
  const copy = verb ? COPY[verb] : null;
  const close = () => {
    setVerb(null);
    setError(null);
  };

  return (
    <>
      {offered.map((v) => (
        <button
          key={v}
          type="button"
          className="button secondary small"
          aria-label={`${COPY[v].button} ${name}`}
          onClick={() => setVerb(v)}
        >
          {COPY[v].button}
        </button>
      ))}
      <ConfirmDialog
        open={verb !== null}
        title={copy ? `${copy.title}: ${name}` : ''}
        confirmLabel={copy?.button ?? ''}
        tone={copy?.danger ? 'danger' : 'primary'}
        pending={pending}
        error={error}
        onConfirm={() =>
          verb &&
          start(async () => {
            const res = await transitionOrganisationAction(id, verb);
            if (res.ok) {
              close();
              router.refresh();
            } else setError(res.error);
          })
        }
        onCancel={close}
      >
        <p>{copy?.effect}</p>
      </ConfirmDialog>
    </>
  );
}
