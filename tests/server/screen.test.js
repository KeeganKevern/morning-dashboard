import { describe, expect, it } from 'vitest';
import { DEFAULT_TIMES, parseWindows, screenStatus } from '../../server/lib/screen.js';

// 2026-12-18 is GMT, so UTC clock times are UK times
const at = hm => new Date(`2026-12-18T${hm}:00Z`);
const status = (state, hm, times = DEFAULT_TIMES) => screenStatus({ state, times, now: at(hm) });

describe('parseWindows', () => {
  it('reads each window in minutes of the day, ignoring quotes and spaces', () => {
    expect(parseWindows('"04:55-05:30, 05:55-06:30"')).toEqual([{ start: 295, end: 330 }, { start: 355, end: 390 }]);
  });

  it('skips anything that is not a window', () => {
    expect(parseWindows('nonsense,,04:55-05:30')).toEqual([{ start: 295, end: 330 }]);
    expect(parseWindows(undefined)).toEqual([]);
  });
});

describe('screenStatus', () => {
  it('runs while the picture is on', () => {
    expect(status('on', '03:00')).toMatchObject({ on: true, running: true, reason: 'on' });
  });

  it('runs when there is no state, as on a dev PC or just after a boot', () => {
    expect(status(null, '03:00')).toMatchObject({ running: true, reason: 'unknown' });
    expect(status('boot', '03:00')).toMatchObject({ running: true, reason: 'unknown' });
  });

  it('pauses while the picture is off and no window is near', () => {
    expect(status('off', '03:00')).toEqual({ on: false, running: false, reason: 'off' });
    expect(status('off', '05:40')).toMatchObject({ running: false });
    expect(status('off', '12:00')).toMatchObject({ running: false });
  });

  it('starts again 2 minutes before a window opens', () => {
    expect(status('off', '04:52')).toMatchObject({ running: false });
    expect(status('off', '04:53')).toMatchObject({ running: true, reason: 'warming' });
    expect(status('off', '04:54')).toMatchObject({ running: true, reason: 'warming' });
    expect(status('off', '07:53')).toMatchObject({ running: true, reason: 'warming' });
  });

  it('runs inside a window even if the state has not caught up', () => {
    expect(status('off', '04:55')).toMatchObject({ running: true, reason: 'window' });
    expect(status('off', '05:29')).toMatchObject({ running: true, reason: 'window' });
    expect(status('off', '05:30')).toMatchObject({ running: false });
  });

  it('warms up across midnight', () => {
    expect(status('off', '23:59', '00:01-00:30')).toMatchObject({ running: true, reason: 'warming' });
    expect(status('off', '23:57', '00:01-00:30')).toMatchObject({ running: false });
  });

  it('reads the windows in UK time in summer', () => {
    const summer = new Date('2026-07-01T03:54:00Z'); // 04:54 BST
    expect(screenStatus({ state: 'off', times: DEFAULT_TIMES, now: summer })).toMatchObject({ running: true, reason: 'warming' });
  });
});
