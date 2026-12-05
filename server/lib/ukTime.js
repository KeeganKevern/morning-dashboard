// UK dates and times, whatever the server's own timezone. Every server file takes
// them from here, so a date or clock-change bug has one place to be fixed.

export const TZ = 'Europe/London';
export const DAY = 24 * 60 * 60 * 1000;

// One formatter each: making a new one per call took ~10 s per request on a Pi 3
const YMD = new Intl.DateTimeFormat('en-CA', { timeZone: TZ });
const HM = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const WEEKDAY = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, weekday: 'long' });

// "2026-11-20"
export const ukDate = (d = new Date()) => YMD.format(d);

// "16:30"
export const ukTime = (d = new Date()) => HM.format(d);

// 0 to 23
export const ukHour = (d = new Date()) => Number(ukTime(d).slice(0, 2));

// "Sunday"
export const ukWeekday = (d = new Date()) => WEEKDAY.format(d);

// Days since 1970 by the UK calendar date, so it changes at UK midnight
export const ukDayNumber = (d = new Date()) => Math.floor(Date.parse(`${ukDate(d)}T00:00:00Z`) / DAY);
