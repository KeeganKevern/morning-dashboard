// Sorting open Google Tasks into the Today panel's two groups.
//   - urgent: late, or dated within the next URGENT_DAYS days
//   - rest:   dated later (soonest first), then undated ones (background tasks)

import { DAY } from './ukTime.js';

const URGENT_DAYS = 3;

// perList is [{ list, tasks }] as the Tasks API returns them; today is YYYY-MM-DD
export const groupTasks = (perList, today) => {
  const todayAt = Date.parse(`${today}T00:00:00Z`);

  const urgent = [];
  const dated = [];
  const undated = [];
  for (const { list, tasks } of perList) {
    for (const t of tasks) {
      // Tasks stores dates as midnight UTC, so the date part is the day
      const due = t.due?.slice(0, 10) ?? null;
      // Days until the date: negative when late, 0 today
      const daysLeft = due ? Math.round((Date.parse(`${due}T00:00:00Z`) - todayAt) / DAY) : null;
      const item = { id: t.id, title: t.title.trim(), list: list.title, due, daysLeft, overdue: daysLeft !== null && daysLeft < 0 };
      if (daysLeft === null) undated.push(item);
      else if (daysLeft <= URGENT_DAYS) urgent.push(item);
      else dated.push(item);
    }
  }
  const byDate = (a, b) => a.due.localeCompare(b.due);
  urgent.sort(byDate);
  dated.sort(byDate);

  return { urgent, rest: [...dated, ...undated], urgentDays: URGENT_DAYS };
};
