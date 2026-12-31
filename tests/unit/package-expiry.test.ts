import { describe, expect, it } from 'vitest';
import { daysUntilPackageEnd, isPackageExpired, packageExpiryCutoff } from '@/lib/package-expiry';
import { getPackageState } from '@/lib/billing-cycle';

// Stored the way the admin form saves it: a date-only string, so midnight UTC.
const END = new Date('2026-12-31');
const ist = (s: string) => new Date(`${s}+05:30`);

describe('package expiry (inclusive end date, IST)', () => {
  it.each([
    ['2026-12-30T23:59:59', false, 1],
    ['2026-12-31T00:00:00', false, 0],
    ['2026-12-31T05:31:00', false, 0], // expired here before ADR-058
    ['2026-12-31T23:59:59', false, 0],
    ['2027-01-01T00:00:00', true, -1],
    ['2027-01-01T05:31:00', true, -1],
  ])('at %s IST: expired=%s, days left=%i', (at, expired, days) => {
    expect(isPackageExpired(END, ist(at))).toBe(expired);
    expect(END < packageExpiryCutoff(ist(at))).toBe(expired);
    expect(daysUntilPackageEnd(END, ist(at))).toBe(days);
  });

  it('treats an end date stored as IST midnight the same way', () => {
    const end = ist('2026-12-31T00:00:00');
    expect(isPackageExpired(end, ist('2026-12-31T23:59:59'))).toBe(false);
    expect(isPackageExpired(end, ist('2027-01-01T00:00:00'))).toBe(true);
  });

  it('never expires an open-ended package', () => {
    expect(isPackageExpired(null)).toBe(false);
  });

  it('keeps the billing state open through the last day', () => {
    const cfg = { startDate: new Date('2026-12-01'), durationDays: 30, hardEndDate: END };
    const counts = { used: 3, totalSessions: 12 };
    expect(getPackageState(cfg, ist('2026-12-31T20:00:00'), counts)).not.toBe('CLOSED');
    expect(getPackageState(cfg, ist('2027-01-01T00:00:00'), counts)).toBe('CLOSED');
  });
});
