// When each widget changes what's on the screen, so no two change in the same
// second and a change's fade has finished before the next one starts. Every
// change is pinned to a second of the wall-clock minute (`at`), repeating every
// `every` ms, and the seconds below are spread at least 2 s apart:
//
//   :00 clock    :03 stocks     :05 projects   :08 calendar   :11 football cards
//   :13 stocks   :15 table      :18 calendar   :20 projects   :23 stocks
//   :26 cards    :28 calendar   :30 photo      :33 stocks     :35 projects
//   :38 calendar :41 cards      :43 stocks     :45 table      :48 calendar
//   :50 projects :53 stocks     :56 cards      :58 calendar
//
// The clock's digits change on the minute (:00) and are not scheduled here; its
// second is only reserved. Change a slot and tests/app/schedule.test.js checks
// that the minute still has no clash.
const SECOND = 1000;

export const SLOTS = {
  stocks: { every: 10 * SECOND, at: 3 * SECOND },
  projects: { every: 15 * SECOND, at: 5 * SECOND },
  calendar: { every: 10 * SECOND, at: 8 * SECOND },
  cards: { every: 15 * SECOND, at: 11 * SECOND },
  table: { every: 30 * SECOND, at: 15 * SECOND },
  photo: { every: 60 * SECOND, at: 30 * SECOND }
};

// The photo is downloaded and decoded this long before it is shown, so the
// swap itself is instant at its slot
export const PHOTO_PRELOAD_LEAD_MS = 10 * SECOND;

// The clock changes at the start of every minute
export const CLOCK_AT_MS = 0;

// Data refreshes: after its first load, each source waits this many extra
// seconds on its first repeat, so the refreshes (and the redraws they cause)
// land 2 s apart instead of together every 15, 30 and 60 minutes
export const REFRESH_SPACING_MS = 2 * SECOND;
export const REFRESH_SLOTS = {
  '/api/weather': 0,
  '/api/tasks': 1,
  '/api/timetree': 2,
  '/api/jobs': 3,
  '/api/warnings': 4,
  '/api/news': 5,
  '/api/stocks': 6,
  '/api/football': 7,
  '/api/photos': 8,
  '/api/projects': 9
};

export const refreshSkew = url => (REFRESH_SLOTS[url] ?? 0) * REFRESH_SPACING_MS;

// The next time after `now` (ms since the epoch) that falls on a beat: a
// multiple of `every` plus `at`. The epoch starts on a minute, so a beat that
// repeats every 10 s with at = 3 s lands on :03, :13, :23 and so on.
export const nextBeat = (now, every, at) => {
  const next = Math.floor((now - at) / every) * every + at + every;
  return next;
};
