import { describe, expect, it } from 'vitest';
import { appliedDate, lastActivity, lineDate, summariseTracker, visibleTabs } from '../../server/lib/jobs.js';

const TODAY = '2026-12-04';
const utc = day => Date.parse(`${day}T00:00:00Z`);

describe('dates in the notes', () => {
  it('reads both note formats', () => {
    expect(lineDate('12 Nov 2026: CV built')).toBe(utc('2026-11-12'));
    expect(lineDate('2026-11-20: Applied')).toBe(utc('2026-11-20'));
  });

  it('reads full month names and leading spaces', () => {
    expect(lineDate('  3 September 2026: found')).toBe(utc('2026-09-03'));
  });

  it('ignores lines with no date at the start', () => {
    expect(lineDate('Rang on 12 Nov 2026')).toBeNull();
    expect(lineDate('12 Foo 2026: x')).toBeNull();
    expect(lineDate('12/11/2026: x')).toBeNull();
  });

  it('takes the first "applied" line over newer notes', () => {
    const notes = '2026-11-01: CV built\n5 Nov 2026: Applied online\n2026-11-09: applied again\n2026-11-30: chased';
    expect(appliedDate(notes, '2026-10-01')).toBe(utc('2026-11-05'));
  });

  it('falls back to the newest dated note, then the found date', () => {
    expect(appliedDate('2026-11-01: found\n2026-11-08: CV built', '2026-10-01')).toBe(utc('2026-11-08'));
    expect(appliedDate('no dates here', '2026-10-01')).toBe(utc('2026-10-01'));
    expect(appliedDate(undefined, 'soon')).toBeNull();
  });

  it('only counts "applied" straight after the date\'s colon', () => {
    expect(appliedDate('2026-11-05: not applied yet\n2026-11-08: CV built', '')).toBe(utc('2026-11-08'));
  });

  it('takes the newest dated note as the last activity, then the found date', () => {
    expect(lastActivity('2026-11-09: b\n2026-11-02: a', '2026-10-01')).toBe(utc('2026-11-09'));
    expect(lastActivity('', '2026-10-01')).toBe(utc('2026-10-01'));
    expect(lastActivity('', '')).toBeNull();
  });
});

describe('visibleTabs', () => {
  it('leaves out hidden tabs', () => {
    const sheets = [
      { properties: { title: 'Electrical' } },
      { properties: { title: 'Office', hidden: true } }
    ];
    expect(visibleTabs(sheets)).toEqual(['Electrical']);
  });

  it('copes with no metadata', () => {
    expect(visibleTabs(undefined)).toEqual([]);
  });
});

describe('summariseTracker', () => {
  const HEADER = ['Title', 'Employer', 'Date found', 'Status', 'Notes'];
  const row = (title, status, notes = '', found = '') => [title, 'Acme', found, status, notes];
  const summarise = (...tabs) => summariseTracker(
    tabs.map(rows => ({ values: [HEADER, ...rows] })),
    ['Office', 'Careers'],
    TODAY
  );
  const titles = items => items.map(x => x.title);

  it('keeps applications from the last 14 days and drops older ones', () => {
    const out = summarise([
      row('day14', 'Applied', '2026-11-20: Applied'),
      row('day15', 'Applied', '2026-11-19: Applied'),
      row('today', 'Applied', '4 Dec 2026: Applied')
    ]);
    expect(out.applied.map(x => [x.title, x.days])).toEqual([['today', 0], ['day14', 14]]);
    expect(out.recentDays).toBe(14);
  });

  it('dates an application from its "applied" line, not a newer note', () => {
    const out = summarise([row('old', 'Applied', '2026-11-01: Applied\n2026-12-01: chased')]);
    expect(out.applied).toEqual([]);
  });

  it('uses the found date when there are no notes, and leaves out undatable rows', () => {
    const out = summarise([row('found', 'Applied', '', '2026-12-01'), row('unknown', 'Applied')]);
    expect(out.applied).toEqual([{ title: 'found', employer: 'Acme', tab: 'Office', days: 3 }]);
  });

  it('counts every sent application in appliedTotal, however old', () => {
    const out = summarise(
      [row('a', 'Applied', '2025-01-01: Applied'), row('b', 'To chase'), row('c', 'Rejected after interview')],
      [row('d', 'Interview'), row('e', ' offer '), row('f', 'To review'), row('g', 'Skipped'), row('h', '')]
    );
    expect(out.appliedTotal).toBe(5);
  });

  it('counts rows with an Offer status across tabs', () => {
    const out = summarise([row('a', 'Offer'), row('b', 'Interview')], [row('c', ' offer '), row('d', 'Rejected')]);
    expect(out.offers).toBe(2);
  });

  it('lists to-review and interview rows oldest first, undatable last, with their tab', () => {
    const out = summarise(
      [row('new', 'To review', '2026-12-03: x'), row('none', 'To review')],
      [row('old', 'To review', '', '2026-11-04'), row('chat', 'Interview', '2026-11-30: booked')]
    );
    expect(titles(out.review)).toEqual(['old', 'new', 'none']);
    expect(out.review.map(x => x.days)).toEqual([30, 1, null]);
    expect(out.interviews).toEqual([{ title: 'chat', employer: 'Acme', tab: 'Careers', days: 4 }]);
  });

  it('finds columns by header name, in any order', () => {
    const out = summariseTracker(
      [{ values: [['Status', 'Employer', 'Title'], ['Interview', 'Acme', 'Designer']] }],
      ['Remote'],
      TODAY
    );
    expect(out.interviews).toEqual([{ title: 'Designer', employer: 'Acme', tab: 'Remote', days: null }]);
  });

  it('skips a tab that has no Title and Status columns', () => {
    const out = summariseTracker(
      [{ values: [['Notes'], ['Interview']] }, { values: [['Title', 'Status'], ['Designer', 'Interview']] }],
      ['Summary', 'Remote'],
      TODAY
    );
    expect(out.interviews.map(x => x.tab)).toEqual(['Remote']);
    expect(out.appliedTotal).toBe(1);
  });

  it('skips an empty tab', () => {
    expect(summariseTracker([{}, { values: [] }], ['Office', 'Careers'], TODAY)).toEqual({
      review: [], interviews: [], applied: [], appliedTotal: 0, offers: 0, recentDays: 14
    });
  });
});
