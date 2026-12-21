// Job applications for the Today panel, from the job tracker Google Sheet.
// Every visible tab of the sheet is read (hidden tabs are archives; a new or
// newly hidden tab is picked up within the hour), and a tab without Title and
// Status columns is skipped. Three lists, nothing else:
//   - To review: rows with Status "To review"
//   - Interviews: rows with Status "Interview"
//   - Applied:   rows with Status "Applied" that were applied for in the last 14 days
// plus appliedTotal: every application ever sent (Applied, To chase, Rejected,
// Interview or Offer), however long ago, and offers: rows with Status "Offer".
import { summariseTracker, visibleTabs } from '../lib/jobs.js';
import { ukDate } from '../lib/ukTime.js';

const SHEETS_BASE = 'https://sheets.googleapis.com/v4/spreadsheets';
const TABS_TTL_MS = 60 * 60 * 1000;

let tabsCache = null; // { names, at }

// The sheet's visible tab names, re-read hourly; the last list is kept if a re-read fails
const tabNames = async sheetId => {
  if (tabsCache && Date.now() - tabsCache.at < TABS_TTL_MS) return tabsCache.names;
  try {
    const res = await googleGet(`${SHEETS_BASE}/${sheetId}`, { fields: 'sheets.properties(title,hidden)' });
    tabsCache = { names: visibleTabs(res.sheets), at: Date.now() };
  } catch (err) {
    if (!tabsCache) throw err;
    console.error('Job tracker tab list error:', err?.data?.error?.message ?? err.message);
  }
  return tabsCache.names;
};

export default async () => {
  const sheetId = process.env.JOB_TRACKER_SHEET_ID;
  if (!sheetId) throw createError({ statusCode: 503, message: 'JOB_TRACKER_SHEET_ID not set' });

  let tabs, res;
  try {
    tabs = await tabNames(sheetId);
    res = await googleGet(`${SHEETS_BASE}/${sheetId}/values:batchGet`, {
      ranges: tabs.map(t => `'${t.replace(/'/g, "''")}'!A1:N`)
    });
  } catch (err) {
    if (err.statusCode && !err.response) throw err;
    console.error('Job tracker read error:', err?.data?.error?.message ?? err.message);
    throw createError({ statusCode: 502, message: 'Failed to read the job tracker' });
  }

  return { ...summariseTracker(res.valueRanges, tabs, ukDate()), updated: new Date().toISOString() };
};
