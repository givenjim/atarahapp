'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { endPickAction } from '@/app/creative-economy-actions';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';

/** End a pick. The reason is required and kept in the audit log. */
export function EndPick({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const close = () => {
    setOpen(false);
    setError(null);
  };
  return (
    <>
      <button
        type="button"
        className="button secondary small"
        aria-label={`End the pick of ${name}`}
        onClick={() => setOpen(true)}
      >
        End pick
      </button>
      <ConfirmDialog
        open={open}
        title={`End the pick of ${name}`}
        confirmLabel="End pick"
        tone="danger"
        reasonLabel="Reason (kept in the audit log)"
        minReasonLength={3}
        pending={pending}
        error={error}
        onConfirm={(reason) =>
          start(async () => {
            const res = await endPickAction(id, reason);
            if (res.ok) {
              close();
              router.refresh();
            } else setError(res.error);
          })
        }
        onCancel={close}
      >
        <p>They stop appearing under Rising talent straight away.</p>
      </ConfirmDialog>
    </>
  );
}
