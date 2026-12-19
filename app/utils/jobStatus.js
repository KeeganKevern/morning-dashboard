// The job statuses the Today panel's strip cycles through, with the colour that
// fills the strip for each (the same in every theme, so a status always looks the
// same: grey to review, amber for interviews, green for offers)
export const JOB_STATUSES = [
  { key: 'review', one: 'to review', many: 'to review', colour: '#cbd5e1' },
  { key: 'interviews', one: 'interview', many: 'interviews', colour: '#fbbf24' },
  { key: 'offers', one: 'offer', many: 'offers', colour: '#4ade80' }
];

// { review, interviews, offers } from the /api/jobs answer, or null before it arrives
export const jobCounts = data => (data
  ? { review: data.review?.length ?? 0, interviews: data.interviews?.length ?? 0, offers: data.offers ?? 0 }
  : null);

// "1 interview", "2 interviews"
export const statusLabel = (status, n) => (n === 1 ? status.one : status.many);
