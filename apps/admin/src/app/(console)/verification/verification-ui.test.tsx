import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ageLabel,
  expiryProblem,
  feedbackProblem,
  statusTone,
  verificationMessage,
} from '@/lib/verification';
import { CaseActions, EvidenceViewer } from './verification-ui';

const nav = vi.hoisted(() => ({ refresh: vi.fn(), push: vi.fn(), back: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => nav }));

const actions = vi.hoisted(() => ({
  claimCaseAction: vi.fn(),
  releaseCaseAction: vi.fn(),
  decideCaseAction: vi.fn(),
  openEvidenceAction: vi.fn(),
}));
vi.mock('@/app/verification-actions', () => actions);
const auth = vi.hoisted(() => ({ reauthAction: vi.fn() }));
vi.mock('@/app/actions', () => auth);

vi.setConfig({ testTimeout: 30_000 });

beforeEach(() => {
  vi.clearAllMocks();
  actions.claimCaseAction.mockResolvedValue({ ok: true });
  actions.releaseCaseAction.mockResolvedValue({ ok: true });
  actions.decideCaseAction.mockResolvedValue({ ok: true });
  actions.openEvidenceAction.mockResolvedValue({
    ok: true,
    access: {
      url: 'https://signed.test/e.jpg',
      watermark: 'Reviewer abcd1234 · case 99999999 · 2026-11-19 08:30 UTC',
      mimeType: 'image/jpeg',
      expiresAt: new Date(Date.now() + 120_000).toISOString(),
    },
  });
});

describe('verification helpers', () => {
  it('labels ages', () => {
    expect(ageLabel(0)).toBe('under 1 h');
    expect(ageLabel(5)).toBe('5 h');
    expect(ageLabel(52)).toBe('2 d 4 h');
    expect(ageLabel(48)).toBe('2 d');
  });

  it('needs real feedback and a sensible expiry', () => {
    expect(feedbackProblem('too short')).not.toBeNull();
    expect(feedbackProblem('Please add a clearer photo of the ID.')).toBeNull();
    expect(expiryProblem('')).toBeNull();
    expect(expiryProblem('2020-01-01')).not.toBeNull();
    expect(expiryProblem('2099-01-01')).not.toBeNull();
    const soon = new Date(Date.now() + 90 * 86_400_000).toISOString().slice(0, 10);
    expect(expiryProblem(soon)).toBeNull();
  });

  it('maps statuses and errors', () => {
    expect(statusTone('VERIFIED')).toBe('success');
    expect(statusTone('REVOKED')).toBe('danger');
    expect(verificationMessage(404, 'x')).toMatch(/no longer exists/);
    expect(verificationMessage(409, 'Another reviewer just took this case.')).toMatch(
      /Another reviewer/,
    );
  });
});

describe('CaseActions', () => {
  const base = {
    id: 'c1',
    status: 'SUBMITTED',
    isOwnCase: false,
    assignedToMe: false,
    unassigned: true,
    canDecide: false,
  };

  it('offers no review actions on your own application', () => {
    render(<CaseActions {...base} isOwnCase />);
    expect(screen.getByText(/cannot review it/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /claim/i })).toBeNull();
  });

  it('claims an unassigned case', async () => {
    const user = userEvent.setup();
    render(<CaseActions {...base} />);
    await user.click(screen.getByRole('button', { name: 'Claim this case' }));
    expect(actions.claimCaseAction).toHaveBeenCalledWith('c1');
    expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull();
  });

  it('shows decisions only when the API says the caller may decide', async () => {
    render(
      <CaseActions {...base} status="UNDER_REVIEW" assignedToMe unassigned={false} canDecide />,
    );
    expect(screen.getByRole('button', { name: 'Approve' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reject' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ask for more' })).toBeInTheDocument();
  });

  it('offers revoke on a verified case', () => {
    render(<CaseActions {...base} status="VERIFIED" unassigned={false} />);
    expect(screen.getByRole('button', { name: 'Revoke' })).toBeInTheDocument();
  });
});

describe('EvidenceViewer', () => {
  it('is disabled until the case is claimed', () => {
    render(<EvidenceViewer caseId="c1" evidenceId="e1" label="ID" enabled={false} />);
    expect(screen.getByRole('button', { name: 'Open ID' })).toBeDisabled();
  });

  it('opens the file with the reviewer watermark and can be closed', async () => {
    const user = userEvent.setup();
    render(<EvidenceViewer caseId="c1" evidenceId="e1" label="ID" enabled />);
    await user.click(screen.getByRole('button', { name: 'Open ID' }));
    expect(actions.openEvidenceAction).toHaveBeenCalledWith('c1', 'e1');
    expect(await screen.findByRole('img', { name: 'ID' })).toHaveAttribute(
      'src',
      'https://signed.test/e.jpg',
    );
    expect(screen.getAllByText(/Reviewer abcd1234/).length).toBeGreaterThan(0);
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('img', { name: 'ID' })).toBeNull();
  });

  it('shows the refusal when the API says no', async () => {
    actions.openEvidenceAction.mockResolvedValue({
      ok: false,
      error: 'Claim this case to open its evidence.',
    });
    const user = userEvent.setup();
    render(<EvidenceViewer caseId="c1" evidenceId="e1" label="ID" enabled />);
    await user.click(screen.getByRole('button', { name: 'Open ID' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Claim this case');
  });
});
