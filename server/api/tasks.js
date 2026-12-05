// Google Tasks for the Today panel: every open task on every list, in two groups
// (see server/lib/tasks.js).
// The task's Date in the Tasks app is the only date Google shares with other
// apps (its Deadline isn't), so the Date is treated as the day it's needed by.
import { groupTasks } from '../lib/tasks.js';
import { ukDate } from '../lib/ukTime.js';

const TASKS_BASE = 'https://tasks.googleapis.com/tasks/v1';

const openTasks = async listId => {
  const res = await googleGet(`${TASKS_BASE}/lists/${encodeURIComponent(listId)}/tasks`, {
    showCompleted: false,
    showHidden: false,
    maxResults: 100
  });
  return (res.items || []).filter(t => t.status !== 'completed' && t.title?.trim());
};

export default async () => {
  let lists;
  try {
    lists = (await googleGet(`${TASKS_BASE}/users/@me/lists`, { maxResults: 100 })).items || [];
  } catch (err) {
    if (err.statusCode && !err.response) throw err; // sign-in problems already explained
    console.error('Google Tasks lists error:', err.message);
    throw createError({ statusCode: 502, message: 'Failed to reach Google Tasks' });
  }

  const today = ukDate();
  const perList = await Promise.all(lists.map(async l => ({ list: l, tasks: await openTasks(l.id) })));

  return { ...groupTasks(perList, today), updated: new Date().toISOString() };
};
