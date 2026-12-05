import { describe, expect, it } from 'vitest';
import { DAY, TZ, ukDate, ukDayNumber, ukHour, ukTime, ukWeekday } from '../../server/lib/ukTime.js';

describe('constants', () => {
  it('names the UK zone and the length of a day', () => {
    expect(TZ).toBe('Europe/London');
    expect(DAY).toBe(86_400_000);
  });
});

describe('UK date and time', () => {
  it.each([
    // winter: UK time is UTC
    ['2026-12-04T23:30:00Z', '2026-12-04', '23:30', 23],
    ['2026-12-05T00:00:00Z', '2026-12-05', '00:00', 0],
    // 23:30 UTC on a summer evening is already the next UK day
    ['2026-07-15T23:30:00Z', '2026-07-16', '00:30', 0],
    // clocks go forward at 01:00 UTC on 29/03/2026
    ['2026-03-29T00:59:00Z', '2026-03-29', '00:59', 0],
    ['2026-03-29T01:00:00Z', '2026-03-29', '02:00', 2],
    ['2026-03-29T23:30:00Z', '2026-03-30', '00:30', 0],
    // clocks go back at 01:00 UTC on 25/10/2026, so 01:30 happens twice
    ['2026-10-24T23:30:00Z', '2026-10-25', '00:30', 0],
    ['2026-10-25T00:30:00Z', '2026-10-25', '01:30', 1],
    ['2026-10-25T01:30:00Z', '2026-10-25', '01:30', 1],
    ['2026-10-25T23:30:00Z', '2026-10-25', '23:30', 23]
  ])('reads %s as %s %s', (instant, date, time, hour) => {
    const d = new Date(instant);
    expect(ukDate(d)).toBe(date);
    expect(ukTime(d)).toBe(time);
    expect(ukHour(d)).toBe(hour);
  });

  it('names the weekday of the UK date', () => {
    expect(ukWeekday(new Date('2026-07-15T22:30:00Z'))).toBe('Wednesday');
    expect(ukWeekday(new Date('2026-07-15T23:30:00Z'))).toBe('Thursday');
  });
});

describe('ukDayNumber', () => {
  const number = instant => ukDayNumber(new Date(instant));

  it('counts days since 1970 by the UK date', () => {
    expect(number('1970-01-01T12:00:00Z')).toBe(0);
    expect(number('2026-12-05T12:00:00Z')).toBe(Date.UTC(2026, 11, 5) / DAY);
  });

  it('changes at UK midnight, summer and winter', () => {
    expect(number('2026-07-15T23:00:00Z') - number('2026-07-15T22:59:00Z')).toBe(1);
    expect(number('2026-12-05T00:00:00Z') - number('2026-12-04T23:59:00Z')).toBe(1);
  });

  it.each(['2026-03-29', '2026-10-25'])('moves on by one across the clock change on %s', date => {
    const noon = Date.parse(`${date}T12:00:00Z`);
    expect(ukDayNumber(new Date(noon)) - ukDayNumber(new Date(noon - DAY))).toBe(1);
    expect(ukDayNumber(new Date(noon + DAY)) - ukDayNumber(new Date(noon))).toBe(1);
  });
});
