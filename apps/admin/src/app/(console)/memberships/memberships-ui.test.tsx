import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MembershipActions } from './[id]/membership-actions';
import { GrantMembership } from './grant-membership';
import { PriceForm } from './plan/price-form';
import { ScholarshipActions } from './scholarships/[id]/scholarship-actions';

const nav = vi.hoisted(() => ({ refresh: vi.fn(), push: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => nav }));

const actions = vi.hoisted(() => ({
  grantMembershipAction: vi.fn(),
  extendMembershipAction: vi.fn(),
  revokeMembershipAction: vi.fn(),
  setPriceAction: vi.fn(),
  approveScholarshipAction: vi.fn(),
  rejectScholarshipAction: vi.fn(),
  openEvidenceAction: vi.fn(),
}));
vi.mock('@/app/membership-actions', () => actions);
const auth = vi.hoisted(() => ({ reauthAction: vi.fn() }));
vi.mock('@/app/actions', () => auth);

const dlg = () => within(screen.getByRole('dialog'));
const lastButton = (name: string) => screen.getAllByRole('button', { name }).at(-1)!;
const ID = '11111111-1111-4111-8111-111111111111';

beforeEach(() => {
  vi.clearAllMocks();
  for (const fn of Object.values(actions)) fn.mockResolvedValue({ ok: true });
  auth.reauthAction.mockResolvedValue({ ok: true });
});

describe('GrantMembership', () => {
  it('needs a member id, months and a reason before it sends anything', async () => {
    const user = userEvent.setup();
    render(<GrantMembership />);
    await user.click(screen.getByRole('button', { name: 'Grant Pro to a member' }));
    await user.click(lastButton('Grant Pro'));
    expect(actions.grantMembershipAction).not.toHaveBeenCalled();
    expect(screen.getByText(/Paste the member id/)).toBeInTheDocument();
    await user.type(dlg().getByLabelText(/Member id/), ID);
    await user.type(dlg().getByLabelText(/Reason/), 'Partner pilot');
    await user.click(lastButton('Grant Pro'));
    expect(actions.grantMembershipAction).toHaveBeenCalledWith({
      userId: ID,
      months: '1',
      reason: 'Partner pilot',
    });
    expect(nav.refresh).toHaveBeenCalled();
  });
});

describe('MembershipActions', () => {
  it('explains an ended membership instead of offering actions', () => {
    render(<MembershipActions membershipId="m1" canChange={false} />);
    expect(screen.queryByRole('button', { name: 'Extend' })).toBeNull();
    expect(screen.getByText(/has ended/)).toBeInTheDocument();
  });

  it('extends with days and a reason', async () => {
    const user = userEvent.setup();
    render(<MembershipActions membershipId="m1" canChange />);
    await user.click(screen.getByRole('button', { name: 'Extend' }));
    await user.click(lastButton('Extend'));
    expect(actions.extendMembershipAction).not.toHaveBeenCalled();
    await user.type(dlg().getByLabelText(/Reason/), 'Programme extended');
    await user.click(lastButton('Extend'));
    expect(actions.extendMembershipAction).toHaveBeenCalledWith('m1', {
      days: '30',
      reason: 'Programme extended',
    });
  });

  it('ends Pro only with a reason and asks for the authenticator code when the API wants it', async () => {
    const user = userEvent.setup();
    actions.revokeMembershipAction.mockResolvedValueOnce({
      ok: false,
      reauth: true,
      error: 'Confirm with your authenticator',
    });
    render(<MembershipActions membershipId="m1" canChange />);
    await user.click(screen.getByRole('button', { name: 'End Pro now' }));
    await user.click(lastButton('End Pro'));
    expect(actions.revokeMembershipAction).not.toHaveBeenCalled();
    await user.type(dlg().getByLabelText(/Reason/), 'Granted by mistake');
    await user.click(lastButton('End Pro'));
    expect(await screen.findByLabelText(/code/i)).toBeInTheDocument();
    await user.type(screen.getByLabelText(/code/i), '123456');
    await user.click(lastButton('Confirm'));
    expect(auth.reauthAction).toHaveBeenCalledWith({ code: '123456' });
    expect(actions.revokeMembershipAction).toHaveBeenCalledTimes(2);
    expect(actions.revokeMembershipAction).toHaveBeenLastCalledWith('m1', 'Granted by mistake');
  });
});

describe('PriceForm', () => {
  it('refuses cents, shows what changes, then sends the new price with the reason', async () => {
    const user = userEvent.setup();
    render(<PriceForm currentMinor={120_000} currency="KES" />);
    const price = screen.getByLabelText(/Monthly price/);
    await user.clear(price);
    await user.type(price, '1500.50');
    await user.type(screen.getByLabelText(/Reason/), 'Annual review');
    await user.click(screen.getByRole('button', { name: 'Review change' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/whole shillings/);
    await user.clear(price);
    await user.type(price, '1500');
    await user.click(screen.getByRole('button', { name: 'Review change' }));
    expect(screen.getByText(/KES 1,500 a month instead of KES 1,200/)).toBeInTheDocument();
    await user.click(lastButton('Change price'));
    expect(actions.setPriceAction).toHaveBeenCalledWith({ price: '1500', reason: 'Annual review' });
  });
});

describe('ScholarshipActions', () => {
  it('approves with a note and an optional number of months', async () => {
    const user = userEvent.setup();
    render(<ScholarshipActions applicationId="s1" open hasEvidence />);
    await user.click(screen.getByRole('button', { name: 'Approve' }));
    await user.type(dlg().getByLabelText(/Months/), '3');
    await user.type(dlg().getByLabelText(/Note to the member/), 'Welcome aboard');
    await user.click(lastButton('Approve and grant Pro'));
    expect(actions.approveScholarshipAction).toHaveBeenCalledWith('s1', {
      note: 'Welcome aboard',
      months: '3',
    });
  });

  it('declines only with a note', async () => {
    const user = userEvent.setup();
    render(<ScholarshipActions applicationId="s1" open hasEvidence={false} />);
    expect(screen.queryByRole('button', { name: 'Open evidence' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Decline' }));
    await user.click(lastButton('Decline'));
    expect(actions.rejectScholarshipAction).not.toHaveBeenCalled();
    await user.type(dlg().getByLabelText(/Note to the member/), 'Please add proof of enrolment.');
    await user.click(lastButton('Decline'));
    expect(actions.rejectScholarshipAction).toHaveBeenCalledWith(
      's1',
      'Please add proof of enrolment.',
    );
  });

  it('offers no decision on an application that was already decided', () => {
    render(<ScholarshipActions applicationId="s1" open={false} hasEvidence />);
    expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Open evidence' })).toBeInTheDocument();
  });
});
