import { describe, expect, it } from 'vitest';
import {
  aiMessage,
  capabilityLabel,
  limitsToForm,
  outcomeLabel,
  parseLimits,
  percent,
  providerSummary,
  type AiLimits,
  type AiProviderInfo,
} from './ai';

const limits: AiLimits = {
  userPerMinute: 5,
  globalPerMinute: 120,
  monthlyCapFree: 20,
  monthlyCapPro: 200,
  debugRetention: false,
  debugRetentionEffective: false,
};

describe('parseLimits', () => {
  it('accepts the current values unchanged', () => {
    const r = parseLimits(limitsToForm(limits));
    expect(r).toEqual({
      ok: true,
      value: {
        userPerMinute: 5,
        globalPerMinute: 120,
        monthlyCapFree: 20,
        monthlyCapPro: 200,
        debugRetention: false,
      },
    });
  });

  it('allows a cap of zero (AI off for that plan) but not a zero rate limit', () => {
    expect(parseLimits({ ...limitsToForm(limits), monthlyCapFree: '0' }).ok).toBe(true);
    const bad = parseLimits({ ...limitsToForm(limits), userPerMinute: '0' });
    expect(bad).toMatchObject({ ok: false });
  });

  it('rejects non-integers, negatives and out-of-range numbers with a named field', () => {
    for (const v of ['', '1.5', '-3', 'abc', '1e3', '100001']) {
      const r = parseLimits({ ...limitsToForm(limits), monthlyCapPro: v });
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.error).toContain('Monthly cap, Pro');
    }
  });
});

describe('labels', () => {
  it('names every capability and outcome, and falls back to the raw id', () => {
    expect(capabilityLabel('opp_ai')).toBe('Opportunity summary');
    expect(capabilityLabel('future_thing')).toBe('future_thing');
    expect(outcomeLabel('CAP_REACHED')).toBe('Monthly cap reached');
    expect(outcomeLabel('NEW')).toBe('NEW');
  });

  it('describes the provider honestly', () => {
    const base: AiProviderInfo = {
      active: 'anthropic',
      model: 'claude-sonnet-5-5',
      keyConfigured: true,
      reference: 'anthropic',
      testMode: false,
    };
    expect(providerSummary(base)).toContain('Live');
    expect(providerSummary({ ...base, active: 'fake', testMode: true })).toContain('Test mode');
    expect(providerSummary({ ...base, active: 'none', keyConfigured: false })).toContain(
      'unavailable',
    );
  });

  it('maps API statuses to plain messages', () => {
    expect(aiMessage(403, 'x')).toMatch(/permission/);
    expect(aiMessage(500, 'Server said no')).toBe('Server said no');
  });

  it('computes percentages without dividing by zero', () => {
    expect(percent(1, 4)).toBe('25%');
    expect(percent(0, 0)).toBe('0%');
  });
});
