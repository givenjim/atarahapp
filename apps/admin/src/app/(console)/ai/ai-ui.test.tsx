import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AiFlag, AiLimits, AiUsage } from '@/lib/ai';
import { AiFlagSwitch, LimitsForm } from './ai-controls';
import { ProviderCard, UsageView } from './ai-ui';

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
const actions = vi.hoisted(() => ({ setAiFlagAction: vi.fn(), setAiLimitsAction: vi.fn() }));
vi.mock('@/app/ai-actions', () => actions);
const auth = vi.hoisted(() => ({ reauthAction: vi.fn() }));
vi.mock('@/app/actions', () => auth);

vi.setConfig({ testTimeout: 30_000 });

const usage: AiUsage = {
  from: '2026-11-01T00:00:00Z',
  to: '2026-12-01T00:00:00Z',
  total: 10,
  uniqueMembers: 4,
  testModeCalls: 10,
  byCapability: [
    {
      capability: 'ai_bio',
      total: 10,
      ok: 8,
      blocked: 1,
      failed: 0,
      limited: 1,
      inputTokens: 1200,
      outputTokens: 300,
      avgLatencyMs: 420,
    },
  ],
  byOutcome: { OK: 8, MODERATED_OUTPUT: 1, CAP_REACHED: 1 },
  byDay: [{ date: '2026-11-03', count: 10 }],
};

describe('UsageView', () => {
  it('shows aggregates with readable labels', () => {
    render(<UsageView usage={usage} />);
    expect(screen.getByText('Improve my bio')).toBeInTheDocument();
    expect(screen.getByText('80%')).toBeInTheDocument();
    expect(screen.getByText('Monthly cap reached')).toBeInTheDocument();
    expect(screen.getByText('2026-11-03')).toBeInTheDocument();
  });

  it('says so when there was no usage', () => {
    render(
      <UsageView usage={{ ...usage, total: 0, byCapability: [], byOutcome: {}, byDay: [] }} />,
    );
    expect(screen.getByText('No AI requests in this period.')).toBeInTheDocument();
  });

  it('never renders anything that looks like a member prompt or output field', () => {
    const { container } = render(<UsageView usage={usage} />);
    expect(container.textContent).not.toMatch(/prompt|userId/i);
  });
});

describe('ProviderCard', () => {
  it('names test mode and never shows a key', () => {
    render(
      <ProviderCard
        provider={{
          active: 'fake',
          model: 'fake-1',
          keyConfigured: false,
          reference: 'anthropic',
          testMode: true,
        }}
      />,
    );
    expect(screen.getByText(/Test mode/)).toBeInTheDocument();
    expect(screen.getByText('Not configured')).toBeInTheDocument();
  });
});

describe('AiFlagSwitch', () => {
  beforeEach(() => vi.clearAllMocks());
  const flag: AiFlag = {
    key: 'ai-bio',
    description: 'AI bio help',
    enabled: true,
    capabilities: ['ai_bio', 'ai_onboarding_bio'],
  };

  it('turns a capability off through the action', async () => {
    actions.setAiFlagAction.mockResolvedValue({ ok: true });
    render(<AiFlagSwitch flag={flag} />);
    expect(screen.getByText(/Improve my bio, Onboarding bio/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Turn off' }));
    await waitFor(() => expect(actions.setAiFlagAction).toHaveBeenCalledWith('ai-bio', false));
  });

  it('asks for the authenticator code when the API wants a fresh one', async () => {
    actions.setAiFlagAction.mockResolvedValue({ ok: false, reauth: true, error: 'Code needed' });
    render(<AiFlagSwitch flag={{ ...flag, enabled: false }} />);
    await userEvent.click(screen.getByRole('button', { name: 'Turn on' }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
  });
});

describe('LimitsForm', () => {
  const limits: AiLimits = {
    userPerMinute: 5,
    globalPerMinute: 120,
    monthlyCapFree: 20,
    monthlyCapPro: 200,
    debugRetention: false,
    debugRetentionEffective: false,
  };

  it('submits the edited numbers', async () => {
    actions.setAiLimitsAction.mockResolvedValue({ ok: true });
    render(<LimitsForm limits={limits} />);
    const free = screen.getByLabelText('Monthly cap, Free');
    await userEvent.clear(free);
    await userEvent.type(free, '30');
    await userEvent.click(screen.getByRole('button', { name: 'Save limits' }));
    await waitFor(() =>
      expect(actions.setAiLimitsAction).toHaveBeenCalledWith(
        expect.objectContaining({ monthlyCapFree: '30', monthlyCapPro: '200' }),
      ),
    );
    expect(await screen.findByText('Saved.')).toBeInTheDocument();
  });

  it('shows the server message when saving fails', async () => {
    actions.setAiLimitsAction.mockResolvedValue({
      ok: false,
      error: 'Monthly cap, Free must be between 0 and 100000.',
    });
    render(<LimitsForm limits={limits} />);
    await userEvent.click(screen.getByRole('button', { name: 'Save limits' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('must be between');
  });
});
