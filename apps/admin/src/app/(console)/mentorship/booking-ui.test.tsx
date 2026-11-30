import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  bookingStatusLabel,
  bookingTone,
  canCancelBooking,
  canRecordNoShow,
  dateParam,
  refundableOf,
} from '@/lib/mentorship';
import { BookingActions, FeedbackModeration } from './booking-actions-ui';

const nav = vi.hoisted(() => ({ refresh: vi.fn(), push: vi.fn(), back: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => nav }));

const actions = vi.hoisted(() => ({
  cancelBookingAction: vi.fn(),
  noShowAction: vi.fn(),
  refundBookingAction: vi.fn(),
  feedbackModerationAction: vi.fn(),
}));
vi.mock('@/app/mentorship-actions', () => actions);
const auth = vi.hoisted(() => ({ reauthAction: vi.fn() }));
vi.mock('@/app/actions', () => auth);

vi.setConfig({ testTimeout: 30_000 });

const dlg = (name: string) => within(screen.getByRole('dialog', { name }));

const props = {
  id: 'b1',
  currency: 'KES',
  canCancel: true,
  canNoShow: true,
  canRefund: true,
  refundableMinor: 150_000,
};

beforeEach(() => {
  vi.clearAllMocks();
  for (const fn of Object.values(actions)) fn.mockResolvedValue({ ok: true });
  auth.reauthAction.mockResolvedValue({ ok: true });
});

describe('booking helpers', () => {
  it('labels and tones statuses', () => {
    expect(bookingStatusLabel('CANCELLED_BY_MENTEE')).toBe('Cancelled by mentee');
    expect(bookingStatusLabel('DECLINED_BY_MENTOR')).toBe('Declined by mentor');
    expect(bookingTone('CONFIRMED')).toBe('success');
    expect(bookingTone('NO_SHOW')).toBe('danger');
    expect(bookingTone('PENDING_PAYMENT')).toBe('warning');
  });

  it('knows which actions a status allows', () => {
    expect(canCancelBooking('CONFIRMED')).toBe(true);
    expect(canCancelBooking('COMPLETED')).toBe(false);
    expect(canRecordNoShow('CONFIRMED')).toBe(true);
    expect(canRecordNoShow('PENDING_PAYMENT')).toBe(false);
  });

  it('accepts only real calendar dates', () => {
    expect(dateParam('2026-11-19')).toBe('2026-11-19');
    expect(dateParam('2026-13-40')).toBeUndefined();
    expect(dateParam('yesterday')).toBeUndefined();
    expect(dateParam(undefined)).toBeUndefined();
  });

  it('works out what is still refundable', () => {
    expect(refundableOf({ amountMinor: 200_000, refundedMinor: 50_000 })).toBe(150_000);
    expect(refundableOf({ amountMinor: 100, refundedMinor: 500 })).toBe(0);
    expect(refundableOf(null)).toBe(0);
  });
});

describe('BookingActions', () => {
  it('cancels with a reason', async () => {
    render(<BookingActions {...props} />);
    await userEvent.click(screen.getByRole('button', { name: 'Cancel booking' }));
    await userEvent.click(
      dlg('Cancel this booking').getByRole('button', { name: 'Cancel booking' }),
    );
    expect(actions.cancelBookingAction).not.toHaveBeenCalled();
    await userEvent.type(dlg('Cancel this booking').getByLabelText(/Reason/), 'Mentor unwell');
    await userEvent.click(
      dlg('Cancel this booking').getByRole('button', { name: 'Cancel booking' }),
    );
    expect(actions.cancelBookingAction).toHaveBeenCalledWith('b1', 'Mentor unwell');
    expect(nav.refresh).toHaveBeenCalled();
  });

  it('records a no-show with the party and a reason', async () => {
    render(<BookingActions {...props} />);
    await userEvent.click(screen.getByRole('button', { name: 'Record no-show' }));
    const d = dlg('Record a no-show');
    await userEvent.selectOptions(d.getByLabelText('Who did not show up'), 'MENTEE');
    await userEvent.type(d.getByLabelText('Reason'), 'Did not join');
    await userEvent.click(d.getByRole('button', { name: 'Record no-show' }));
    expect(actions.noShowAction).toHaveBeenCalledWith('b1', 'MENTEE', 'Did not join');
  });

  it('refunds only when permitted and something is left', () => {
    const { rerender } = render(<BookingActions {...props} />);
    expect(screen.getByRole('button', { name: 'Refund' })).toBeTruthy();
    rerender(<BookingActions {...props} canRefund={false} />);
    expect(screen.queryByRole('button', { name: 'Refund' })).toBeNull();
    expect(screen.getByText(/payment management permission/)).toBeTruthy();
    rerender(<BookingActions {...props} refundableMinor={0} />);
    expect(screen.queryByRole('button', { name: 'Refund' })).toBeNull();
  });

  it('rejects an over-limit refund, then refunds and asks for the code when needed', async () => {
    actions.refundBookingAction.mockResolvedValueOnce({
      ok: false,
      reauth: true,
      error: 'Confirm your authenticator code to continue.',
    });
    render(<BookingActions {...props} />);
    await userEvent.click(screen.getByRole('button', { name: 'Refund' }));
    const d = dlg('Refund this booking');
    await userEvent.type(d.getByLabelText(/Amount in shillings/), '2000');
    await userEvent.type(d.getByLabelText('Reason'), 'Goodwill');
    await userEvent.click(d.getByRole('button', { name: 'Refund' }));
    expect(actions.refundBookingAction).not.toHaveBeenCalled();
    expect(screen.getByText(/at most KES 1,500/)).toBeTruthy();

    await userEvent.clear(d.getByLabelText(/Amount in shillings/));
    await userEvent.type(d.getByLabelText(/Amount in shillings/), '500');
    await userEvent.click(d.getByRole('button', { name: 'Refund' }));
    expect(actions.refundBookingAction).toHaveBeenCalledWith('b1', {
      amount: '500',
      reason: 'Goodwill',
    });
    expect(await screen.findByLabelText(/code/i)).toBeTruthy();
  });
});

describe('FeedbackModeration', () => {
  it('hides a review with a reason', async () => {
    render(<FeedbackModeration id="f1" mentorName="Wanjiru" hidden={false} />);
    await userEvent.click(screen.getByRole('button', { name: 'Hide review of Wanjiru' }));
    await userEvent.type(dlg('Hide this review').getByLabelText(/Reason/), 'Abusive language');
    await userEvent.click(dlg('Hide this review').getByRole('button', { name: 'Hide' }));
    expect(actions.feedbackModerationAction).toHaveBeenCalledWith('f1', 'hide', 'Abusive language');
  });

  it('restores a hidden review', async () => {
    render(<FeedbackModeration id="f1" mentorName="Wanjiru" hidden />);
    await userEvent.click(screen.getByRole('button', { name: 'Restore review of Wanjiru' }));
    await userEvent.type(dlg('Restore this review').getByLabelText(/Reason/), 'Reviewed, fine');
    await userEvent.click(dlg('Restore this review').getByRole('button', { name: 'Restore' }));
    expect(actions.feedbackModerationAction).toHaveBeenCalledWith(
      'f1',
      'restore',
      'Reviewed, fine',
    );
  });
});
