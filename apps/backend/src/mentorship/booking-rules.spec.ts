import {
  buildIcs,
  canJoin,
  canReschedule,
  DEFAULT_RULES,
  dueReminders,
  fullRefund,
  menteeCancellationRefund,
  platformFee,
} from './booking-rules';

const t = (iso: string) => new Date(iso);
const start = t('2026-12-10T10:00:00Z');

describe('booking rules', () => {
  describe('refund amounts', () => {
    it('refunds 100% when the mentee cancels at least 24 hours ahead', () => {
      expect(
        menteeCancellationRefund(150_000, start, t('2026-12-09T10:00:00Z'), DEFAULT_RULES),
      ).toEqual({ percent: 100, amountMinor: 150_000 });
      expect(
        menteeCancellationRefund(150_000, start, t('2026-12-01T10:00:00Z'), DEFAULT_RULES).percent,
      ).toBe(100);
    });
    it('refunds 50% inside the 24 hour window, rounding down', () => {
      expect(
        menteeCancellationRefund(150_000, start, t('2026-12-09T10:00:01Z'), DEFAULT_RULES),
      ).toEqual({ percent: 50, amountMinor: 75_000 });
      expect(
        menteeCancellationRefund(10_001, start, t('2026-12-10T09:00:00Z'), DEFAULT_RULES)
          .amountMinor,
      ).toBe(5_000);
    });
    it('follows the platform setting values', () => {
      const r = { freeCancellationHours: 48, lateRefundPercent: 25 };
      expect(
        menteeCancellationRefund(100_000, start, t('2026-12-09T00:00:00Z'), r).amountMinor,
      ).toBe(25_000);
    });
    it('refunds everything for mentor cancel, decline and mentor no-show', () => {
      expect(fullRefund(150_000)).toEqual({ percent: 100, amountMinor: 150_000 });
    });
  });

  describe('reschedule and join windows', () => {
    it('allows rescheduling only 24 hours or more before the start', () => {
      expect(canReschedule(start, t('2026-12-09T10:00:00Z'))).toBe(true);
      expect(canReschedule(start, t('2026-12-09T10:00:01Z'))).toBe(false);
    });
    it('opens the join window 15 minutes before and closes it at the end', () => {
      const end = t('2026-12-10T10:45:00Z');
      expect(canJoin(start, end, t('2026-12-10T09:44:59Z'), DEFAULT_RULES)).toBe(false);
      expect(canJoin(start, end, t('2026-12-10T09:45:00Z'), DEFAULT_RULES)).toBe(true);
      expect(canJoin(start, end, t('2026-12-10T10:45:00Z'), DEFAULT_RULES)).toBe(false);
    });
  });

  describe('fees', () => {
    it('adds the service fee and the commission on the price', () => {
      expect(platformFee(150_000, 0, 0)).toBe(0);
      expect(platformFee(150_000, 5_000, 10)).toBe(20_000);
    });
  });

  describe('reminder scheduling', () => {
    const base = {
      startsAt: start,
      scheduledAt: t('2026-12-01T00:00:00Z'),
      reminder24SentAt: null,
      reminder1SentAt: null,
    };
    it('sends nothing before the 24 hour mark', () => {
      expect(dueReminders(base, t('2026-12-09T09:00:00Z'))).toEqual([]);
    });
    it('sends the 24 hour reminder inside 24 hours, once', () => {
      expect(dueReminders(base, t('2026-12-09T10:00:00Z'))).toEqual(['24h']);
      expect(
        dueReminders(
          { ...base, reminder24SentAt: t('2026-12-09T10:00:00Z') },
          t('2026-12-09T12:00:00Z'),
        ),
      ).toEqual([]);
    });
    it('sends the 1 hour reminder from one hour before', () => {
      expect(dueReminders(base, t('2026-12-10T09:00:00Z'))).toEqual(['1h']);
      expect(
        dueReminders(
          { ...base, reminder1SentAt: t('2026-12-10T09:00:00Z') },
          t('2026-12-10T09:30:00Z'),
        ),
      ).toEqual([]);
    });
    it('skips the 24 hour reminder for a session booked less than 24 hours ahead', () => {
      const late = { ...base, scheduledAt: t('2026-12-09T20:00:00Z') };
      expect(dueReminders(late, t('2026-12-09T21:00:00Z'))).toEqual([]);
      expect(dueReminders(late, t('2026-12-10T09:00:00Z'))).toEqual(['1h']);
    });
    it('sends nothing once the session has started', () => {
      expect(dueReminders(base, t('2026-12-10T10:00:00Z'))).toEqual([]);
    });
  });

  it('builds a valid calendar file', () => {
    const ics = buildIcs({
      uid: 'abc',
      startsAt: start,
      endsAt: t('2026-12-10T10:45:00Z'),
      title: 'Portfolio review, with Amina',
      description: 'Line1\nLine2',
      location: 'https://meet.example.com/x',
      now: t('2026-12-01T00:00:00Z'),
    });
    expect(ics).toContain('BEGIN:VCALENDAR\r\n');
    expect(ics).toContain('DTSTART:20261210T100000Z');
    expect(ics).toContain('DTEND:20261210T104500Z');
    expect(ics).toContain('SUMMARY:Portfolio review\\, with Amina');
    expect(ics).toContain('DESCRIPTION:Line1\\nLine2');
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
  });
});
