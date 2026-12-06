import { describe, expect, it } from 'vitest';
import { groupTasks } from '../../server/lib/tasks.js';

const TODAY = '2026-12-04';

// Tasks stores a date as midnight UTC
const task = (id, date, title = id) => ({ id, title, due: date && `${date}T00:00:00.000Z` });
const group = (tasks, today = TODAY) => groupTasks([{ list: { title: 'Home' }, tasks }], today);
const ids = items => items.map(t => t.id);

describe('groupTasks', () => {
  it('merges lists from two accounts into the same groups', () => {
    const out = groupTasks([
      { list: { title: 'Home' }, tasks: [task('a', '2026-12-05')] },
      { list: { title: 'Partner' }, tasks: [task('2:a', '2026-12-04'), task('2:b', null)] }
    ], TODAY);
    expect(ids(out.urgent)).toEqual(['2:a', 'a']);
    expect(ids(out.rest)).toEqual(['2:b']);
  });

  it('marks a late task as urgent and overdue', () => {
    expect(group([task('late', '2026-12-03')]).urgent).toEqual([
      { id: 'late', title: 'late', list: 'Home', due: '2026-12-03', daysLeft: -1, overdue: true }
    ]);
  });

  it('treats a task due today as urgent, not overdue', () => {
    expect(group([task('now', TODAY)]).urgent[0]).toMatchObject({ daysLeft: 0, overdue: false });
  });

  it('is urgent up to 3 days ahead, and not at 4', () => {
    const out = group([task('in3', '2026-12-07'), task('in4', '2026-12-08')]);
    expect(ids(out.urgent)).toEqual(['in3']);
    expect(ids(out.rest)).toEqual(['in4']);
    expect(out.urgentDays).toBe(3);
  });

  it('orders by date, with undated tasks last in their original order', () => {
    const out = group([
      task('undatedA'), task('later', '2027-01-10'), task('today', TODAY),
      task('sooner', '2026-12-20'), task('late', '2026-11-01'), task('undatedB')
    ]);
    expect(ids(out.urgent)).toEqual(['late', 'today']);
    expect(ids(out.rest)).toEqual(['sooner', 'later', 'undatedA', 'undatedB']);
    expect(out.rest[2]).toMatchObject({ due: null, daysLeft: null, overdue: false });
  });

  it('merges lists, names each task\'s list and trims titles', () => {
    const out = groupTasks([
      { list: { title: 'Home' }, tasks: [task('b', '2026-12-06', '  Bins  ')] },
      { list: { title: 'Work' }, tasks: [task('a', '2026-12-05')] }
    ], TODAY);
    expect(out.urgent.map(t => [t.title, t.list])).toEqual([['a', 'Work'], ['Bins', 'Home']]);
  });

  it('counts whole days across the autumn clock change', () => {
    expect(group([task('t', '2026-10-27')], '2026-10-24').urgent[0].daysLeft).toBe(3);
  });

  it('returns empty groups when there are no lists', () => {
    expect(groupTasks([], TODAY)).toEqual({ urgent: [], rest: [], urgentDays: 3 });
  });
});
