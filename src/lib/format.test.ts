import { describe, expect, it } from 'vitest';
import {
  addDays,
  formatDate,
  formatDayKey,
  formatRand,
  monthWeeks,
  randToCents,
  todayKey,
} from './format';

describe('money in cents', () => {
  it('formats integer cents as Rand', () => {
    expect(formatRand(125000)).toBe('R 1 250.00');
    expect(formatRand(18500)).toBe('R 185.00');
    expect(formatRand(0)).toBe('R 0.00');
    expect(formatRand(123456789)).toBe('R 1 234 567.89');
  });

  it('parses Rand input into cents', () => {
    expect(randToCents('1250.50')).toBe(125050);
    expect(randToCents('R 2 450,00'.replace(',', '.'))).toBe(245000);
    expect(randToCents('')).toBe(0);
  });
});

describe('dates', () => {
  it('formats a date like 9 Dec 2026', () => {
    expect(formatDate('2026-12-09T12:00:00+02:00')).toBe('9 Dec 2026');
    expect(formatDayKey('2026-12-09')).toBe('9 Dec 2026');
  });

  it('adds days across month and year edges', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('builds six full weeks for a month', () => {
    const weeks = monthWeeks(2026, 11);
    expect(weeks).toHaveLength(6);
    expect(weeks.every((week) => week.length === 7)).toBe(true);
    expect(weeks.flat()).toContain('2026-12-25');
  });

  it('returns today as a day key', () => {
    expect(todayKey()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
