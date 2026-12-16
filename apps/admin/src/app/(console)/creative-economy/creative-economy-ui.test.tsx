import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { emptyOrgForm, toOrgPayload, validateOrgForm, validatePickReason } from '@/lib/economy';
import { OrgImportForm } from './import/import-form';
import { OrgActions } from './org-actions';
import { PickForm } from './rising-talent/pick-form';

const nav = vi.hoisted(() => ({ refresh: vi.fn(), push: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => nav }));

const actions = vi.hoisted(() => ({
  saveOrganisationAction: vi.fn(),
  transitionOrganisationAction: vi.fn(),
  previewOrgImportAction: vi.fn(),
  commitOrgImportAction: vi.fn(),
  addPickAction: vi.fn(),
  endPickAction: vi.fn(),
  refreshStatsAction: vi.fn(),
}));
vi.mock('@/app/creative-economy-actions', () => actions);

vi.setConfig({ testTimeout: 30_000 });

beforeEach(() => {
  vi.clearAllMocks();
  for (const fn of Object.values(actions)) fn.mockResolvedValue({ ok: true });
});

describe('organisation form rules', () => {
  const ok = { ...emptyOrgForm(), name: 'Nairobi Arts Centre' };

  it('accepts a plain organisation and sends nulls for blanks', () => {
    expect(validateOrgForm(ok)).toBeNull();
    expect(toOrgPayload(ok)).toMatchObject({
      name: 'Nairobi Arts Centre',
      countyId: null,
      website: null,
      verified: false,
    });
  });

  it('refuses short names and non-https websites', () => {
    expect(validateOrgForm({ ...ok, name: 'A' })).toMatch(/Name/);
    expect(validateOrgForm({ ...ok, website: 'http://plain.example.org' })).toMatch(/https/);
    expect(validateOrgForm({ ...ok, website: 'https://user:pw@x.example.org' })).toMatch(/https/);
    expect(validateOrgForm({ ...ok, website: 'https://good.example.org' })).toBeNull();
  });
});

describe('rising talent reason', () => {
  it('needs a handle and a reason in words', () => {
    expect(validatePickReason('', 'Won a regional film residency.')).toMatch(/handle/);
    expect(validatePickReason('@nia', 'short')).toMatch(/at least 10/);
    expect(validatePickReason('@nia', 'Won a regional film residency.')).toBeNull();
  });
});

describe('PickForm', () => {
  it('does not send a pick without a reason', async () => {
    const user = userEvent.setup();
    render(<PickForm />);
    await user.type(screen.getByLabelText('Member handle'), '@nia');
    await user.click(screen.getByRole('button', { name: 'Add to rising talent' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/at least 10/);
    expect(actions.addPickAction).not.toHaveBeenCalled();
  });

  it('sends the handle and the stated reason', async () => {
    const user = userEvent.setup();
    render(<PickForm />);
    await user.type(screen.getByLabelText('Member handle'), '@nia');
    await user.type(
      screen.getByLabelText(/Why they are featured/),
      'Three public mural commissions.',
    );
    await user.click(screen.getByRole('button', { name: 'Add to rising talent' }));
    expect(actions.addPickAction).toHaveBeenCalledWith('@nia', 'Three public mural commissions.');
    expect(nav.refresh).toHaveBeenCalled();
  });
});

describe('OrgActions', () => {
  it('offers Publish and Archive on a draft, and only Archive once published', () => {
    const { rerender } = render(<OrgActions id="o1" name="Sanaa Hub" status="DRAFT" />);
    expect(screen.getByRole('button', { name: 'Publish Sanaa Hub' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Archive Sanaa Hub' })).toBeInTheDocument();
    rerender(<OrgActions id="o1" name="Sanaa Hub" status="PUBLISHED" />);
    expect(screen.queryByRole('button', { name: 'Publish Sanaa Hub' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Archive Sanaa Hub' })).toBeInTheDocument();
  });
});

describe('OrgImportForm', () => {
  it('checks first, then imports only on request, and says rows are drafts', async () => {
    const user = userEvent.setup();
    actions.previewOrgImportAction.mockResolvedValue({
      ok: true,
      report: {
        totalCount: 2,
        validCount: 1,
        issues: [
          { line: 3, column: 'county', message: '"Atlantis" is not a county Atarah knows.' },
        ],
        preview: [
          { line: 2, name: 'Sanaa Hub', type: 'STUDIO', county: 'Kisumu', alreadyExists: false },
        ],
      },
    });
    actions.commitOrgImportAction.mockResolvedValue({
      ok: true,
      result: { created: 1, skipped: 0, issues: [] },
    });
    render(<OrgImportForm />);
    expect(screen.getByText(/always saved as/)).toHaveTextContent(/drafts/);
    await user.type(screen.getByLabelText('Or paste the rows'), 'name,type\nSanaa Hub,studio');
    await user.click(screen.getByRole('button', { name: 'Check file' }));
    expect(await screen.findByText(/Atlantis/)).toBeInTheDocument();
    expect(actions.commitOrgImportAction).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: /Import 1 valid row as drafts/ }));
    expect(actions.commitOrgImportAction).toHaveBeenCalled();
    expect(await screen.findByRole('status')).toHaveTextContent('Imported 1 draft');
  });
});
