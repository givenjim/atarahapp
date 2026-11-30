import { addMonths, isEntitled, lifecycleStep, priceLabel } from './membership.rules';

const d = (s: string) => new Date(s);
const OPTS = { graceDays: 3, reminderDays: 3 };

describe('membership rules', () => {
  it('adds calendar months and clamps short months', () => {
    expect(addMonths(d('2026-01-31T10:00:00Z'), 1).toISOString()).toBe('2026-02-28T10:00:00.000Z');
    expect(addMonths(d('2028-01-31T10:00:00Z'), 1).toISOString()).toBe('2028-02-29T10:00:00.000Z');
    expect(addMonths(d('2026-12-15T00:00:00Z'), 1).toISOString()).toBe('2027-01-15T00:00:00.000Z');
    expect(addMonths(d('2026-03-10T00:00:00Z'), 6).toISOString()).toBe('2026-09-10T00:00:00.000Z');
  });

  it('formats the price from the setting', () => {
    expect(priceLabel(120_000, 'KES')).toBe('KES 1,200/month');
    expect(priceLabel(150_050, 'KES')).toBe('KES 1,500.50/month');
  });

  it('entitles ACTIVE until the end, CANCELLED until the end, PAST_DUE through the grace period', () => {
    const end = d('2026-12-01T00:00:00Z');
    expect(
      isEntitled({ status: 'ACTIVE', currentPeriodEnd: end }, d('2026-11-30T00:00:00Z'), 3),
    ).toBe(true);
    expect(
      isEntitled({ status: 'ACTIVE', currentPeriodEnd: end }, d('2026-12-01T00:00:01Z'), 3),
    ).toBe(false);
    expect(
      isEntitled({ status: 'CANCELLED', currentPeriodEnd: end }, d('2026-11-30T00:00:00Z'), 3),
    ).toBe(true);
    expect(
      isEntitled({ status: 'CANCELLED', currentPeriodEnd: end }, d('2026-12-02T00:00:00Z'), 3),
    ).toBe(false);
    expect(
      isEntitled({ status: 'PAST_DUE', currentPeriodEnd: end }, d('2026-12-03T23:00:00Z'), 3),
    ).toBe(true);
    expect(
      isEntitled({ status: 'PAST_DUE', currentPeriodEnd: end }, d('2026-12-04T00:00:01Z'), 3),
    ).toBe(false);
    expect(
      isEntitled({ status: 'EXPIRED', currentPeriodEnd: end }, d('2026-11-01T00:00:00Z'), 3),
    ).toBe(false);
  });

  it('steps through reminder, past due and expiry', () => {
    const end = d('2026-12-01T00:00:00Z');
    const paid = { source: 'PAID' as const, renewalReminderSentAt: null, currentPeriodEnd: end };
    expect(lifecycleStep({ ...paid, status: 'ACTIVE' }, d('2026-11-20T00:00:00Z'), OPTS)).toBe(
      'NONE',
    );
    expect(lifecycleStep({ ...paid, status: 'ACTIVE' }, d('2026-11-28T00:00:00Z'), OPTS)).toBe(
      'REMIND',
    );
    expect(
      lifecycleStep(
        { ...paid, status: 'ACTIVE', renewalReminderSentAt: d('2026-11-28T00:00:00Z') },
        d('2026-11-29T00:00:00Z'),
        OPTS,
      ),
    ).toBe('NONE');
    expect(lifecycleStep({ ...paid, status: 'ACTIVE' }, d('2026-12-01T00:00:01Z'), OPTS)).toBe(
      'PAST_DUE',
    );
    expect(lifecycleStep({ ...paid, status: 'PAST_DUE' }, d('2026-12-03T00:00:00Z'), OPTS)).toBe(
      'NONE',
    );
    expect(lifecycleStep({ ...paid, status: 'PAST_DUE' }, d('2026-12-04T00:00:01Z'), OPTS)).toBe(
      'EXPIRE',
    );
    expect(lifecycleStep({ ...paid, status: 'CANCELLED' }, d('2026-12-01T00:00:01Z'), OPTS)).toBe(
      'EXPIRE',
    );
    expect(
      lifecycleStep(
        { ...paid, source: 'SCHOLARSHIP', status: 'ACTIVE' },
        d('2026-12-01T00:00:01Z'),
        OPTS,
      ),
    ).toBe('EXPIRE');
  });
});
