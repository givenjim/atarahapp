import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { listingVerbs, marketplaceMessage, reasonProblem, statusTone } from '@/lib/marketplace';
import {
  ListingActions,
  ReportActions,
  ReviewActions,
  SellerActions,
} from './marketplace-actions-ui';

const nav = vi.hoisted(() => ({ refresh: vi.fn(), push: vi.fn(), back: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => nav }));

const actions = vi.hoisted(() => ({
  createCategoryAction: vi.fn(),
  directPublishAction: vi.fn(),
  featureListingAction: vi.fn(),
  listingDecisionAction: vi.fn(),
  resolveReportAction: vi.fn(),
  reviewModerationAction: vi.fn(),
  sellerStatusAction: vi.fn(),
  updateCategoryAction: vi.fn(),
}));
vi.mock('@/app/marketplace-actions', () => actions);
const auth = vi.hoisted(() => ({ reauthAction: vi.fn() }));
vi.mock('@/app/actions', () => auth);

vi.setConfig({ testTimeout: 30_000 });

beforeEach(() => {
  vi.clearAllMocks();
  for (const fn of Object.values(actions)) fn.mockResolvedValue({ ok: true });
  auth.reauthAction.mockResolvedValue({ ok: true });
});

describe('marketplace helpers', () => {
  it('offers the right actions for each listing status', () => {
    expect(listingVerbs('UNDER_REVIEW')).toEqual(['approve', 'reject', 'suspend']);
    expect(listingVerbs('PUBLISHED')).toEqual(['suspend']);
    expect(listingVerbs('SUSPENDED')).toEqual(['reinstate']);
    expect(listingVerbs('DRAFT')).toEqual([]);
  });

  it('needs a real reason and maps statuses to tones', () => {
    expect(reasonProblem('no')).not.toBeNull();
    expect(reasonProblem('Add a clearer cover picture')).toBeNull();
    expect(statusTone('PUBLISHED')).toBe('success');
    expect(statusTone('UNDER_REVIEW')).toBe('warning');
    expect(statusTone('HIDDEN')).toBe('danger');
    expect(marketplaceMessage(403, 'x')).toMatch(/permission/);
    expect(marketplaceMessage(409, 'Already decided')).toBe('Already decided');
  });
});

describe('listing review queue', () => {
  it('approves a listing waiting for review without asking for a reason', async () => {
    render(
      <ListingActions id="l1" title="Wedding photography" status="UNDER_REVIEW" featured={false} />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Approve Wedding photography' }));
    await userEvent.click(screen.getAllByRole('button', { name: 'Approve' }).at(-1)!);
    expect(actions.listingDecisionAction).toHaveBeenCalledWith('l1', 'approve', '');
  });

  it('rejects with the reason the seller will read', async () => {
    render(
      <ListingActions id="l1" title="Wedding photography" status="UNDER_REVIEW" featured={false} />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Reject Wedding photography' }));
    await userEvent.type(screen.getByRole('textbox'), 'Add a clearer cover picture.');
    await userEvent.click(screen.getAllByRole('button', { name: 'Reject' }).at(-1)!);
    expect(actions.listingDecisionAction).toHaveBeenCalledWith(
      'l1',
      'reject',
      'Add a clearer cover picture.',
    );
  });

  it('shows no decision buttons for a draft', () => {
    render(<ListingActions id="l1" title="Draft" status="DRAFT" featured={false} />);
    expect(screen.queryByRole('button', { name: /Approve|Reject|Suspend/ })).toBeNull();
  });
});

describe('sellers, reports and reviews', () => {
  it('suspends a seller with a reason', async () => {
    render(<SellerActions id="s1" name="Amina" status="ACTIVE" canPublishDirectly={false} />);
    await userEvent.click(screen.getByRole('button', { name: 'Suspend Amina' }));
    await userEvent.type(screen.getByRole('textbox'), 'Policy breach');
    await userEvent.click(screen.getAllByRole('button', { name: 'Suspend' }).at(-1)!);
    expect(actions.sellerStatusAction).toHaveBeenCalledWith('s1', 'suspend', 'Policy breach');
  });

  it('marks a seller as publishing directly', async () => {
    render(<SellerActions id="s1" name="Amina" status="ACTIVE" canPublishDirectly={false} />);
    await userEvent.click(screen.getByRole('button', { name: /Let publish directly: Amina/ }));
    expect(actions.directPublishAction).toHaveBeenCalledWith('s1', true);
  });

  it('takes a reported listing down', async () => {
    render(<ReportActions id="r1" title="Fake listing" />);
    await userEvent.click(screen.getByRole('button', { name: 'Take down Fake listing' }));
    await userEvent.type(screen.getByRole('textbox'), 'Confirmed scam.');
    await userEvent.click(screen.getAllByRole('button', { name: 'Take down' }).at(-1)!);
    expect(actions.resolveReportAction).toHaveBeenCalledWith(
      'r1',
      'SUSPEND_LISTING',
      'Confirmed scam.',
    );
  });

  it('hides a review with a reason', async () => {
    render(<ReviewActions id="v1" status="VISIBLE" />);
    await userEvent.click(screen.getByRole('button', { name: 'Hide review' }));
    await userEvent.type(screen.getByRole('textbox'), 'Contains a phone number');
    await userEvent.click(screen.getAllByRole('button', { name: 'Hide' }).at(-1)!);
    expect(actions.reviewModerationAction).toHaveBeenCalledWith(
      'v1',
      'hide',
      'Contains a phone number',
    );
  });
});
