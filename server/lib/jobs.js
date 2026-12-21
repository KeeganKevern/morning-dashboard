// Turning the job tracker's rows into the Today panel's lists, including reading
// dates out of the free-text Notes column.
import { DAY } from './ukTime.js';

const RECENT_DAYS = 14;
// Statuses that mean the application was sent
const SENT = /^(applied|to chase|rejected|interview|offer)/i;

const MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };

// Notes lines start with "12 Nov 2026:" or "2026-11-20:"
export const lineDate = line => {
  const dmy = line.match(/^\s*(\d{1,2}) ([A-Za-z]{3})[a-z]* (\d{4})/);
  if (dmy && MONTHS[dmy[2].toLowerCase()] !== undefined) return Date.UTC(+dmy[3], MONTHS[dmy[2].toLowerCase()], +dmy[1]);
  const iso = line.match(/^\s*(\d{4})-(\d{2})-(\d{2})/);
  return iso ? Date.UTC(+iso[1], +iso[2] - 1, +iso[3]) : null;
};

const datedLines = notes => (notes || '').split('\n').map(l => ({ line: l, at: lineDate(l) })).filter(x => x.at);

// When it was applied for: the first dated "applied" note; failing that, the
// newest dated note (usually "CV built"); failing that, when the job was found
export const appliedDate = (notes, found) => {
  const lines = datedLines(notes);
  const applied = lines.filter(x => /:\s*applied\b/i.test(x.line)).map(x => x.at);
  if (applied.length) return Math.min(...applied);
  if (lines.length) return Math.max(...lines.map(x => x.at));
  const f = Date.parse(`${found}T00:00:00Z`);
  return Number.isNaN(f) ? null : f;
};

// Days since the newest dated note, or since the job was found
export const lastActivity = (notes, found) => {
  const lines = datedLines(notes);
  if (lines.length) return Math.max(...lines.map(x => x.at));
  const f = Date.parse(`${found}T00:00:00Z`);
  return Number.isNaN(f) ? null : f;
};

// Tab names from the Sheets metadata, leaving out hidden tabs
export const visibleTabs = sheets => (sheets ?? [])
  .filter(s => !s.properties.hidden)
  .map(s => s.properties.title);

// valueRanges is the Sheets batchGet answer, one per name in `tabs`, each with
// its header row first; todayDate is YYYY-MM-DD
export const summariseTracker = (valueRanges, tabs, todayDate) => {
  const today = Date.parse(`${todayDate}T00:00:00Z`);
  const daysSince = at => (at === null ? null : Math.round((today - at) / DAY));
  const review = [];
  const interviews = [];
  const applied = [];
  let appliedTotal = 0;
  let offers = 0;

  valueRanges.forEach((range, i) => {
    const [header, ...rows] = range.values || [];
    if (!header) return;
    const col = name => header.indexOf(name);
    const [cTitle, cEmployer, cFound, cStatus, cNotes] = ['Title', 'Employer', 'Date found', 'Status', 'Notes'].map(col);
    // Not a job list (a notes or summary tab): leave it out
    if (cTitle === -1 || cStatus === -1) return;

    for (const row of rows) {
      const status = (row[cStatus] || '').trim();
      const item = { title: row[cTitle] || '', employer: row[cEmployer] || '', tab: tabs[i] };
      if (SENT.test(status)) appliedTotal++;
      if (/^offer/i.test(status)) offers++;
      if (status === 'To review') {
        review.push({ ...item, days: daysSince(lastActivity(row[cNotes], row[cFound])) });
      } else if (status === 'Interview') {
        interviews.push({ ...item, days: daysSince(lastActivity(row[cNotes], row[cFound])) });
      } else if (status === 'Applied') {
        const days = daysSince(appliedDate(row[cNotes], row[cFound]));
        if (days !== null && days <= RECENT_DAYS) applied.push({ ...item, days });
      }
    }
  });

  // Oldest first for things waiting on Keegan; newest first for recent applications
  const oldestFirst = (a, b) => (b.days ?? -1) - (a.days ?? -1);
  review.sort(oldestFirst);
  interviews.sort(oldestFirst);
  applied.sort((a, b) => a.days - b.days);

  return { review, interviews, applied, appliedTotal, offers, recentDays: RECENT_DAYS };
};
