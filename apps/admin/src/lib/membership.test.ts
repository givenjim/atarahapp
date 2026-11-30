import { describe, expect, it } from 'vitest';
import {
  formatMoney,
  parsePriceShillings,
  statusLabel,
  validateExtend,
  validateGrant,
  validatePrice,
  validateReason,
} from './membership';

describe('membership helpers', () => {
  it('formats money and labels', () => {
    expect(formatMoney(120_000)).toBe('KES 1,200');
    expect(formatMoney(150_050)).toBe('KES 1,500.50');
    expect(statusLabel('PAST_DUE')).toBe('Payment due');
    expect(statusLabel('UNKNOWN')).toBe('UNKNOWN');
  });

  it('accepts whole-shilling prices only, within bounds', () => {
    expect(parsePriceShillings('1,200')).toBe(120_000);
    expect(parsePriceShillings('1200.50')).toBeNull();
    expect(parsePriceShillings('50')).toBeNull();
    expect(parsePriceShillings('100001')).toBeNull();
    expect(parsePriceShillings('abc')).toBeNull();
  });

  it('requires a reason', () => {
    expect(validateReason('  ')).toMatch(/at least/);
    expect(validateReason('ok then')).toBeNull();
    expect(validateReason('x'.repeat(501))).toMatch(/too long/);
  });

  it('validates grant, extend and price forms', () => {
    const id = '11111111-1111-4111-8111-111111111111';
    expect(validateGrant({ userId: 'nope', months: '2', reason: 'pilot' })).toMatch(/member id/);
    expect(validateGrant({ userId: id, months: '0', reason: 'pilot' })).toMatch(/Months/);
    expect(validateGrant({ userId: id, months: '2', reason: 'pilot' })).toBeNull();
    expect(validateExtend({ days: '367', reason: 'pilot' })).toMatch(/Days/);
    expect(validateExtend({ days: '10', reason: 'pilot' })).toBeNull();
    expect(validatePrice({ price: '1500', reason: 'review' })).toBeNull();
    expect(validatePrice({ price: '15.5', reason: 'review' })).toMatch(/whole shillings/);
  });
});
