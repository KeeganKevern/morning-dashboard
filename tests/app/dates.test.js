import { describe, expect, it } from 'vitest';
import { dayMonth, weekdayDayMonth, weekdayName } from '../../app/utils/dates.js';

describe('day labels', () => {
  it('formats a date-only string as a day and month', () => {
    expect(dayMonth('2026-12-14')).toBe('14 Dec');
    expect(dayMonth('2026-01-02')).toBe('2 Jan');
  });

  it('reads a full ISO time as its UTC day, as Yahoo close times are', () => {
    expect(dayMonth('2026-11-13T21:00:00.000Z')).toBe('13 Nov');
    expect(dayMonth('2026-11-13T23:59:00.000Z')).toBe('13 Nov');
  });

  it('names the weekday', () => {
    expect(weekdayName('2026-12-14')).toBe('Monday');
  });

  it('gives the weekday with day and month, without a comma', () => {
    expect(weekdayDayMonth('2026-12-05')).toBe('Sat 5 Dec');
  });
});
