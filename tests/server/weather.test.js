import { describe as suite, expect, it } from 'vitest';
import { describe, londonNow, shapeForecast, summarise } from '../../server/lib/weather.js';

const DAYS = ['2026-12-04', '2026-12-05'];
const pad = n => String(n).padStart(2, '0');

// An Open-Meteo answer for two days. `hour(day, h)` overrides one hour's values
// (day is 0 or 1); returning null leaves that hour out altogether.
const forecast = (hour = () => ({})) => {
  const rows = DAYS.flatMap((date, day) => Array.from({ length: 24 }, (_, h) => {
    const over = hour(day, h);
    return over && { time: `${date}T${pad(h)}:00`, temp: h + day * 100, pop: 0, code: 0, isDay: 1, ...over };
  })).filter(Boolean);
  return {
    current: { temperature_2m: 5.4, apparent_temperature: 2.1, relative_humidity_2m: 90, wind_speed_10m: 7, weather_code: 3, is_day: 0 },
    hourly: {
      time: rows.map(r => r.time),
      temperature_2m: rows.map(r => r.temp),
      precipitation_probability: rows.map(r => r.pop),
      weather_code: rows.map(r => r.code),
      is_day: rows.map(r => r.isDay)
    },
    daily: {
      time: DAYS,
      sunrise: ['2026-12-04T08:05', '2026-12-05T08:07'],
      sunset: ['2026-12-04T15:44', '2026-12-05T15:43']
    }
  };
};

const at = hour => ({ date: DAYS[0], hour });
const rainAt = (rainDay, rainHour, pop = 60) => forecast((day, h) => (day === rainDay && h === rainHour ? { pop } : {}));

suite('which day is shown', () => {
  it('shows today before 18:00, flagging the hours gone by', () => {
    const out = shapeForecast(forecast(), at(10));
    expect(out.day).toBe('Today');
    expect(out.date).toBe(DAYS[0]);
    expect(out.hourly.map(h => h.time)).toEqual(Array.from({ length: 13 }, (_, i) => `${pad(i + 6)}:00`));
    expect(out.hourly.filter(h => h.past).map(h => h.time)).toEqual(['06:00', '07:00', '08:00', '09:00']);
    expect(out.periods.map(p => p.past)).toEqual([true, false, false]);
    expect([out.low, out.high]).toEqual([6, 18]);
    expect([out.current.sunrise, out.current.sunset]).toEqual(['08:05', '15:44']);
  });

  it('still shows today at 17:00', () => {
    expect(shapeForecast(forecast(), at(17)).day).toBe('Today');
  });

  it('shows tomorrow from 18:00, with nothing flagged as past', () => {
    const out = shapeForecast(forecast(), at(18));
    expect(out.day).toBe('Tomorrow');
    expect(out.date).toBe(DAYS[1]);
    expect(out.hourly.some(h => h.past)).toBe(false);
    expect([out.low, out.high]).toEqual([106, 118]);
    expect([out.current.sunrise, out.current.sunset]).toEqual(['08:07', '15:43']);
  });
});

suite('the rain summary', () => {
  it('says dry for the rest of today, ignoring rain already gone', () => {
    const out = shapeForecast(rainAt(0, 7), at(10));
    expect(out.summary).toBe('Dry for the rest of the day');
    expect(out.rainLikely).toBe(false);
  });

  it('says rain is likely now, with the chance', () => {
    expect(shapeForecast(rainAt(0, 10, 75), at(10)).summary).toBe('Rain likely now, 75%');
  });

  it('says when today\'s rain starts', () => {
    const out = shapeForecast(rainAt(0, 14), at(10));
    expect(out.summary).toBe('Dry until 14:00, then rain likely');
    expect(out.rainLikely).toBe(true);
  });

  it('says dry all day, or when rain starts, for tomorrow', () => {
    expect(shapeForecast(forecast(), at(19)).summary).toBe('Dry all day');
    expect(shapeForecast(rainAt(1, 6), at(19)).summary).toBe('Rain likely from 06:00');
  });

  it('counts a 50% chance as likely, and 49% as not', () => {
    expect(shapeForecast(rainAt(0, 14, 50), at(10)).rainLikely).toBe(true);
    expect(shapeForecast(rainAt(0, 14, 49), at(10)).rainLikely).toBe(false);
  });

  it('words each case from its inputs', () => {
    const rain = { time: '12:00', pop: 80 };
    expect(summarise(undefined, undefined, false)).toBe('Dry for the rest of the day');
    expect(summarise(rain, rain, false)).toBe('Rain likely now, 80%');
    expect(summarise(rain, rain, true)).toBe('Rain likely from 12:00');
  });
});

suite('the three periods', () => {
  it('gives each its worst weather, temperature range and highest chance of rain', () => {
    const data = forecast((day, h) => (day === 0 && h === 11 ? { code: 63, pop: 40, temp: 11.6 } : {}));
    expect(shapeForecast(data, at(5)).periods[1]).toEqual({
      name: 'Midday', from: '10', to: '13', description: 'Rain', icon: '🌧️', min: 10, max: 13, pop: 40, past: false
    });
  });

  it('works from the hours it has when one is missing', () => {
    const data = forecast((day, h) => (day === 0 && h === 9 ? null : {}));
    const out = shapeForecast(data, at(5));
    expect(out.hourly).toHaveLength(12);
    expect(out.periods[0]).toMatchObject({ name: 'Morning', min: 6, max: 8 });
  });

  it('leaves out a period with no hours at all', () => {
    const data = forecast((day, h) => (day === 0 && h >= 6 && h <= 9 ? null : {}));
    expect(shapeForecast(data, at(5)).periods.map(p => p.name)).toEqual(['Midday', 'Afternoon']);
  });

  it('copes with no hours for the day', () => {
    const out = shapeForecast(forecast(day => (day === 0 ? null : {})), at(10));
    expect(out).toMatchObject({ high: null, low: null, periods: [], hourly: [], rainLikely: false });
  });

  it('treats a missing chance of rain as 0', () => {
    const data = forecast(() => ({ pop: null }));
    expect(shapeForecast(data, at(10)).hourly.every(h => h.pop === 0)).toBe(true);
  });
});

suite('weather codes and the UK clock', () => {
  it('describes a code with its day or night icon, and copes with an unknown one', () => {
    expect(describe(0, 1)).toEqual({ description: 'Clear', icon: '☀️' });
    expect(describe(0, 0)).toEqual({ description: 'Clear', icon: '🌙' });
    expect(describe(1234, 1)).toEqual({ description: 'Unknown', icon: '🌡️' });
  });

  it.each([
    ['2026-12-04T23:30:00Z', '2026-12-04', 23],
    ['2026-07-15T23:30:00Z', '2026-07-16', 0],
    ['2026-03-29T00:30:00Z', '2026-03-29', 0],
    ['2026-03-29T01:30:00Z', '2026-03-29', 2],
    ['2026-10-25T00:30:00Z', '2026-10-25', 1],
    ['2026-10-25T01:30:00Z', '2026-10-25', 1]
  ])('reads %s as %s, hour %i in London', (instant, date, hour) => {
    expect(londonNow(new Date(instant))).toEqual({ date, hour });
  });
});
