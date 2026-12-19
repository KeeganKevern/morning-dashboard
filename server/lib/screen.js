// Whether the dashboard page needs to be running. pi/screen-schedule.sh writes
// "on" or "off" to a state file as it switches the Pi's picture; the page asks
// /api/screen about every 10 s and, while the picture is off, stops its data
// refreshes, timers and animations. It starts again 2 minutes before a window
// opens (so the data is fresh when the picture comes on) and as soon as the
// state turns "on" (a window, or the dashboard picked on the TV).
import { ukTime } from './ukTime.js';

export const DEFAULT_TIMES = '04:55-05:30,05:55-06:30,07:55-08:30';
export const WARM_MINUTES = 2;

const toMinutes = hm => {
  const [h, m] = String(hm ?? '').split(':').map(Number);
  return h * 60 + m;
};

// "04:55-05:30,05:55-06:30" -> [{ start: 295, end: 330 }, ...] in minutes of the UK day
export const parseWindows = text =>
  String(text ?? '')
    .replace(/["'\s]/g, '')
    .split(',')
    .filter(Boolean)
    .map(w => { const [s, e] = w.split('-'); return { start: toMinutes(s), end: toMinutes(e) }; })
    .filter(w => Number.isFinite(w.start) && Number.isFinite(w.end));

// state: "on", "off", or anything else when the Pi hasn't written one (a dev PC,
// or the first minute after a boot): then the page runs, as it always has
export const screenStatus = ({ state, times = DEFAULT_TIMES, now = new Date() }) => {
  if (state === 'on') return { on: true, running: true, reason: 'on' };
  if (state !== 'off') return { on: true, running: true, reason: 'unknown' };

  const minute = toMinutes(ukTime(now));
  const windows = parseWindows(times);
  // The schedule script runs once a minute, so the state can lag a window's start
  if (windows.some(w => minute >= w.start && minute < w.end)) return { on: false, running: true, reason: 'window' };
  // Warm up: the minutes just before a window opens (across midnight too)
  if (windows.some(w => ((w.start - minute + 1440) % 1440) <= WARM_MINUTES)) {
    return { on: false, running: true, reason: 'warming' };
  }
  return { on: false, running: false, reason: 'off' };
};
