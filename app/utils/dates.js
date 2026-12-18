// Day labels for the panels, from "2026-12-14" or a full ISO time. The formatters
// are made once here: building one per call is slow on a Pi 3 (see
// server/lib/timetree.js). Everything reads in UTC, since these are calendar
// days and trading days, not instants, so a day never shifts with the time zone.
const make = options => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...options });

const DAY_MONTH = make({ day: 'numeric', month: 'short' });
const WEEKDAY = make({ weekday: 'long' });
const SHORT_DATE = make({ weekday: 'short', day: 'numeric', month: 'short' });

// "14 Dec"
export const dayMonth = iso => DAY_MONTH.format(new Date(iso));

// "Monday"
export const weekdayName = iso => WEEKDAY.format(new Date(iso));

// "Mon 14 Dec"
export const weekdayDayMonth = iso => SHORT_DATE.format(new Date(iso)).replace(',', '');
