'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { setPriceAction } from '@/app/membership-actions';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { ReauthDialog } from '@/components/ui/reauth-dialog';
import { useReauth } from '@/components/ui/use-reauth';
import { formatMoney, parsePriceShillings, validatePrice } from '@/lib/membership';

/** Changes the Pro price. Confirms first, then asks for a fresh authenticator code through the API's answer. */
export function PriceForm({ currentMinor, currency }: { currentMinor: number; currency: string }) {
  const router = useRouter();
  const [price, setPrice] = useState(String(currentMinor / 100));
  const [reason, setReason] = useState('');
  const [confirm, setConfirm] = useState(false);
  const { attempt, pending, error, setError, reauth } = useReauth();

  const next = parsePriceShillings(price);

  const review = () => {
    const problem = validatePrice({ price, reason });
    if (problem) return setError(problem);
    setError(null);
    setConfirm(true);
  };

  return (
    <section className="card" aria-label="Change the price" style={{ padding: 20 }}>
      <h2>Change the price</h2>
      <label className="field">
        Monthly price in whole shillings
        <input
          className="input"
          inputMode="numeric"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        />
      </label>
      <label className="field">
        Reason (recorded with your name)
        <textarea
          className="textarea"
          value={reason}
          maxLength={500}
          onChange={(e) => setReason(e.target.value)}
        />
      </label>
      {error && !confirm ? (
        <p className="alert" role="alert">
          {error}
        </p>
      ) : null}
      <button type="button" className="button" disabled={pending} onClick={review}>
        Review change
      </button>

      <ConfirmDialog
        open={confirm}
        title="Change the Pro price?"
        confirmLabel="Change price"
        pending={pending}
        error={confirm ? error : null}
        onCancel={() => {
          setConfirm(false);
          setError(null);
        }}
        onConfirm={() =>
          attempt(
            () => setPriceAction({ price, reason }),
            () => {
              setConfirm(false);
              setReason('');
              router.refresh();
            },
          )
        }
      >
        <p className="muted" style={{ margin: 0 }}>
          New payments will be {next === null ? '' : formatMoney(next, currency)} a month instead of{' '}
          {formatMoney(currentMinor, currency)}. Months already paid keep their paid period.
        </p>
      </ConfirmDialog>
      <ReauthDialog {...reauth} />
    </section>
  );
}
