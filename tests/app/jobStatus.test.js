import { describe, expect, it } from 'vitest';
import { JOB_STATUSES, jobCounts, statusLabel } from '../../app/utils/jobStatus.js';

describe('jobCounts', () => {
  it('counts the lists and takes offers as the number the route gives', () => {
    expect(jobCounts({ review: [{}], interviews: [{}, {}], applied: [{}, {}, {}], offers: 2 })).toEqual({ review: 1, interviews: 2, offers: 2 });
  });

  it('treats a missing list or count as zero', () => {
    expect(jobCounts({})).toEqual({ review: 0, interviews: 0, offers: 0 });
  });

  it('is null before the route has answered', () => {
    expect(jobCounts(null)).toBeNull();
    expect(jobCounts(undefined)).toBeNull();
  });
});

describe('statusLabel', () => {
  const [review, interviews, offers] = JOB_STATUSES;

  it('is singular for one and plural otherwise', () => {
    expect(statusLabel(interviews, 1)).toBe('interview');
    expect(statusLabel(interviews, 2)).toBe('interviews');
    expect(statusLabel(interviews, 0)).toBe('interviews');
    expect(statusLabel(offers, 1)).toBe('offer');
    expect(statusLabel(offers, 2)).toBe('offers');
  });

  it('keeps "to review" the same for any number', () => {
    expect(statusLabel(review, 1)).toBe('to review');
    expect(statusLabel(review, 3)).toBe('to review');
  });
});

describe('JOB_STATUSES', () => {
  it('has a different colour for each status', () => {
    expect(new Set(JOB_STATUSES.map(s => s.colour)).size).toBe(JOB_STATUSES.length);
  });
});
