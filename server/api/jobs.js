// Job applications for the Today panel, from the job tracker Google Sheet.
// Three lists, nothing else:
//   - To review: rows with Status "To review"
//   - Interviews: rows with Status "Interview"
//   - Applied:   rows with Status "Applied" that were applied for in the last 14 days
// plus appliedTotal: every application ever sent (Applied, To chase, Rejected,
// Interview or Offer), however long ago, and offers: rows with Status "Offer".
import { summariseTracker } from '../lib/jobs.js';
import { ukDate } from '../lib/ukTime.js';

const SHEETS_BASE = 'https://sheets.googleapis.com/v4/spreadsheets';
const TABS = ['Office', 'Careers', 'Other', 'Remote', 'Engineering'];

export default async () => {
  const sheetId = process.env.JOB_TRACKER_SHEET_ID;
  if (!sheetId) throw createError({ statusCode: 503, message: 'JOB_TRACKER_SHEET_ID not set' });

  let res;
  try {
    res = await googleGet(`${SHEETS_BASE}/${sheetId}/values:batchGet`, {
      ranges: TABS.map(t => `${t}!A1:N`)
    });
  } catch (err) {
    if (err.statusCode && !err.response) throw err;
    console.error('Job tracker read error:', err?.data?.error?.message ?? err.message);
    throw createError({ statusCode: 502, message: 'Failed to read the job tracker' });
  }

  return { ...summariseTracker(res.valueRanges, TABS, ukDate()), updated: new Date().toISOString() };
};
