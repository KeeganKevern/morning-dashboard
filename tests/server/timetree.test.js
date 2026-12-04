// Characterisation tests: they pin what the calendar code does today, with
// made-up events and fixed dates. Known gaps are listed as todos at the end.
import { describe, expect, it } from 'vitest';
import { dayAfter, eventsOn, occursOn, parseDate, parseEvents, unescape, unfold, ymd } from '../../server/lib/timetree.js';

const calendar = (...events) => [
  'BEGIN:VCALENDAR',
  ...events.flatMap(lines => ['BEGIN:VEVENT', ...lines, 'END:VEVENT']),
  'END:VCALENDAR'
].join('\r\n');

const event = (...lines) => parseEvents(calendar(lines))[0];

// The days from `from` to `to` inclusive on which the event shows
const daysShown = (ev, from, to) => {
  const days = [];
  for (let day = from; day <= to; day = dayAfter(day)) if (occursOn(ev, day)) days.push(day);
  return days;
};

describe('reading the .ics file', () => {
  it('joins folded lines, whether folded with a space or a tab', () => {
    expect(unfold('SUMMARY:Dent\r\n ist\r\n\t visit\r\nEND:VEVENT')).toEqual(['SUMMARY:Dentist visit', 'END:VEVENT']);
  });

  it('unescapes commas, semicolons, backslashes and newlines', () => {
    expect(unescape('Tea\\, cake\\; and\\nchat \\\\ more ')).toBe('Tea, cake; and chat \\ more');
  });

  it('reads a folded, escaped title from an event', () => {
    const ev = event('SUMMARY:Lunch\\, then a', '  walk', 'DTSTART;VALUE=DATE:20261204');
    expect(ev.title).toBe('Lunch, then a walk');
  });

  it('reads the three date forms, and rejects anything else', () => {
    expect(parseDate('VALUE=DATE', '20261204')).toEqual({ allDay: true, day: '2026-12-04' });
    expect(parseDate('', '20260715T090000Z').at.toISOString()).toBe('2026-07-15T09:00:00.000Z');
    expect(parseDate('TZID=Europe/London', '20260715T090000').at.toISOString()).toBe('2026-07-15T08:00:00.000Z');
    expect(parseDate('', '2026-12-04')).toBeNull();
  });

  it('treats a time with no zone as UK time', () => {
    expect(parseDate('', '20260715T090000').at.toISOString()).toBe('2026-07-15T08:00:00.000Z');
  });

  it('drops events with no start', () => {
    expect(parseEvents(calendar(['SUMMARY:Nothing']))).toEqual([]);
  });
});

describe('one-off events', () => {
  it('shows a timed event on its day only, with UK start and end times', () => {
    const all = parseEvents(calendar(['SUMMARY:Dentist', 'DTSTART:20261204T143000Z', 'DTEND:20261204T150000Z']));
    expect(eventsOn(all, '2026-12-04')).toEqual([{ title: 'Dentist', allDay: false, time: '14:30', endTime: '15:00' }]);
    expect(eventsOn(all, '2026-12-03')).toEqual([]);
    expect(eventsOn(all, '2026-12-05')).toEqual([]);
  });

  it('shows an all-day event with no times', () => {
    const all = parseEvents(calendar(['SUMMARY:Bin day', 'DTSTART;VALUE=DATE:20261204', 'DTEND;VALUE=DATE:20261205']));
    expect(eventsOn(all, '2026-12-04')).toEqual([{ title: 'Bin day', allDay: true, time: null, endTime: null }]);
    expect(eventsOn(all, '2026-12-05')).toEqual([]);
  });

  it('shows a 3-day all-day event on each of its days', () => {
    const ev = event('DTSTART;VALUE=DATE:20261204', 'DTEND;VALUE=DATE:20261207');
    expect(daysShown(ev, '2026-12-01', '2026-12-10')).toEqual(['2026-12-04', '2026-12-05', '2026-12-06']);
  });

  it('shows a timed event that runs past midnight on its first day only', () => {
    const ev = event('DTSTART:20261204T230000Z', 'DTEND:20261205T020000Z');
    expect(daysShown(ev, '2026-12-03', '2026-12-06')).toEqual(['2026-12-04']);
  });

  it('puts a Tokyo morning on the previous UK day', () => {
    const all = parseEvents(calendar(['SUMMARY:Call', 'DTSTART;TZID=Asia/Tokyo:20261120T060000']));
    expect(eventsOn(all, '2026-11-19')).toEqual([{ title: 'Call', allDay: false, time: '21:00', endTime: null }]);
    expect(eventsOn(all, '2026-11-20')).toEqual([]);
  });

  it('puts all-day events first, then orders by start time, and names untitled ones', () => {
    const all = parseEvents(calendar(
      ['SUMMARY:Late', 'DTSTART:20261204T180000Z'],
      ['DTSTART:20261204T080000Z'],
      ['SUMMARY:All day', 'DTSTART;VALUE=DATE:20261204']
    ));
    expect(eventsOn(all, '2026-12-04').map(e => e.title)).toEqual(['All day', '(no title)', 'Late']);
  });
});

describe('recurring events', () => {
  it('repeats DAILY with INTERVAL=2', () => {
    const ev = event('DTSTART;VALUE=DATE:20261201', 'RRULE:FREQ=DAILY;INTERVAL=2');
    expect(daysShown(ev, '2026-11-29', '2026-12-07')).toEqual(['2026-12-01', '2026-12-03', '2026-12-05', '2026-12-07']);
  });

  it('repeats WEEKLY on each BYDAY weekday, from the first date onwards', () => {
    // 2026-12-02 is a Wednesday, so Monday 30/11 is before the start
    const ev = event('DTSTART;VALUE=DATE:20261202', 'RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR');
    expect(daysShown(ev, '2026-11-30', '2026-12-11')).toEqual(['2026-12-02', '2026-12-04', '2026-12-07', '2026-12-09', '2026-12-11']);
  });

  it('repeats WEEKLY with INTERVAL=2 on the start weekday', () => {
    const ev = event('DTSTART;VALUE=DATE:20261204', 'RRULE:FREQ=WEEKLY;INTERVAL=2');
    expect(daysShown(ev, '2026-12-04', '2027-01-01')).toEqual(['2026-12-04', '2026-12-18', '2027-01-01']);
  });

  it('repeats MONTHLY and YEARLY on the same date', () => {
    const monthly = event('DTSTART;VALUE=DATE:20261015', 'RRULE:FREQ=MONTHLY');
    expect(daysShown(monthly, '2026-11-01', '2026-12-31')).toEqual(['2026-11-15', '2026-12-15']);
    const yearly = event('DTSTART;VALUE=DATE:20201204', 'RRULE:FREQ=YEARLY');
    expect(daysShown(yearly, '2026-12-01', '2026-12-10')).toEqual(['2026-12-04']);
  });

  it('stops after COUNT occurrences', () => {
    const ev = event('DTSTART;VALUE=DATE:20261202', 'RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR;COUNT=3');
    expect(daysShown(ev, '2026-11-30', '2026-12-18')).toEqual(['2026-12-02', '2026-12-04', '2026-12-07']);
  });

  it('includes the UNTIL day and nothing after it', () => {
    const ev = event('DTSTART:20261201T090000Z', 'RRULE:FREQ=DAILY;UNTIL=20261203T090000Z');
    expect(daysShown(ev, '2026-12-01', '2026-12-06')).toEqual(['2026-12-01', '2026-12-02', '2026-12-03']);
  });

  it('leaves out an EXDATE occurrence', () => {
    const ev = event('DTSTART:20261201T090000Z', 'RRULE:FREQ=DAILY', 'EXDATE:20261202T090000Z');
    expect(daysShown(ev, '2026-12-01', '2026-12-03')).toEqual(['2026-12-01', '2026-12-03']);
  });

  it('counts an EXDATE occurrence towards COUNT', () => {
    const ev = event('DTSTART;VALUE=DATE:20261201', 'RRULE:FREQ=DAILY;COUNT=3', 'EXDATE;VALUE=DATE:20261202');
    expect(daysShown(ev, '2026-12-01', '2026-12-06')).toEqual(['2026-12-01', '2026-12-03']);
  });

  it('repeats a multi-day all-day event with its full length', () => {
    const ev = event('DTSTART;VALUE=DATE:20261204', 'DTEND;VALUE=DATE:20261206', 'RRULE:FREQ=WEEKLY');
    expect(daysShown(ev, '2026-12-04', '2026-12-13')).toEqual(['2026-12-04', '2026-12-05', '2026-12-11', '2026-12-12']);
  });

  it('shows an unsupported frequency on its first day only', () => {
    const ev = event('DTSTART;VALUE=DATE:20261204', 'RRULE:FREQ=HOURLY');
    expect(daysShown(ev, '2026-12-03', '2026-12-08')).toEqual(['2026-12-04']);
  });

  it('skips months without the date for a monthly event on the 31st, rather than rolling into the next month', () => {
    const ev = event('DTSTART;VALUE=DATE:20261031', 'RRULE:FREQ=MONTHLY');
    expect(daysShown(ev, '2026-10-31', '2027-05-31')).toEqual(['2026-10-31', '2026-12-31', '2027-01-31', '2027-03-31', '2027-05-31']);
  });

  it('skips February for a monthly event on the 30th', () => {
    const ev = event('DTSTART:20270130T090000', 'RRULE:FREQ=MONTHLY');
    expect(daysShown(ev, '2027-01-30', '2027-03-31')).toEqual(['2027-01-30', '2027-03-30']);
  });

  it('shows a yearly 29 February event in leap years only', () => {
    const ev = event('DTSTART;VALUE=DATE:20240229', 'RRULE:FREQ=YEARLY');
    expect(daysShown(ev, '2027-02-27', '2027-03-02')).toEqual([]);
    expect(daysShown(ev, '2028-02-27', '2028-03-02')).toEqual(['2028-02-29']);
  });

  it('does not count a skipped month towards COUNT', () => {
    const ev = event('DTSTART;VALUE=DATE:20261031', 'RRULE:FREQ=MONTHLY;COUNT=3');
    expect(daysShown(ev, '2026-10-01', '2027-04-30')).toEqual(['2026-10-31', '2026-12-31', '2027-01-31']);
  });

  // Not handled, and not in the TimeTree export as of 04/12/2026. A moved
  // occurrence arrives there as an EXDATE plus a separate one-off event.
  it.todo('moves a single occurrence overridden by RECURRENCE-ID: nothing on the old day, the new time on the new day');
  it.todo('puts FREQ=MONTHLY;BYDAY=2TU on the second Tuesday of each month');
  it.todo('puts FREQ=MONTHLY;BYDAY=-1FR on the last Friday of each month');
  it.todo('puts FREQ=MONTHLY;BYMONTHDAY=15 on the 15th of each month');
  it.todo('puts a YEARLY rule with BYDAY or BYMONTHDAY on the day it names');
});

describe('UK clock changes', () => {
  it('gives the UK day after a date, across both clock changes', () => {
    expect(dayAfter('2026-03-28')).toBe('2026-03-29');
    expect(dayAfter('2026-03-29')).toBe('2026-03-30');
    expect(dayAfter('2026-10-25')).toBe('2026-10-26');
    expect(dayAfter('2026-12-31')).toBe('2027-01-01');
  });

  it('takes the UK date of a late UTC instant, in summer and winter', () => {
    expect(ymd(new Date('2026-03-28T23:30:00Z'))).toBe('2026-03-28');
    expect(ymd(new Date('2026-03-29T23:30:00Z'))).toBe('2026-03-30');
    expect(ymd(new Date('2026-10-24T23:30:00Z'))).toBe('2026-10-25');
    expect(ymd(new Date('2026-10-25T23:30:00Z'))).toBe('2026-10-25');
  });

  it.each([
    ['20260328', '20260329', '20260330'],
    ['20261024', '20261025', '20261026']
  ])('keeps a daily 09:00 UK event at 09:00 from %s to %s', (start, change, after) => {
    const all = parseEvents(calendar([`DTSTART;TZID=Europe/London:${start}T090000`, 'RRULE:FREQ=DAILY;COUNT=3']));
    for (const d of [start, change, after]) {
      const day = `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}`;
      expect(eventsOn(all, day).map(e => e.time)).toEqual(['09:00']);
    }
  });

  it('reads times either side of each change', () => {
    const london = value => parseDate('TZID=Europe/London', value).at.toISOString();
    expect(london('20260329T003000')).toBe('2026-03-29T00:30:00.000Z');
    expect(london('20260329T030000')).toBe('2026-03-29T02:00:00.000Z');
    expect(london('20261025T003000')).toBe('2026-10-24T23:30:00.000Z');
    expect(london('20261025T030000')).toBe('2026-10-25T03:00:00.000Z');
  });

  it('shows a 3-day all-day event spanning the spring change on exactly 3 days', () => {
    const ev = event('DTSTART;VALUE=DATE:20260328', 'DTEND;VALUE=DATE:20260331');
    expect(daysShown(ev, '2026-03-27', '2026-04-01')).toEqual(['2026-03-28', '2026-03-29', '2026-03-30']);
  });
});
