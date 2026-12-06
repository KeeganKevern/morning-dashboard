// Google Tasks for the Today panel: every open task on every list, in two groups
// (see server/lib/tasks.js). Tasks from the main Google account and, when
// GOOGLE_REFRESH_TOKEN_2 is set, a second one are merged into the same groups.
// The task's Date in the Tasks app is the only date Google shares with other
// apps (its Deadline isn't), so the Date is treated as the day it's needed by.
import { groupTasks } from '../lib/tasks.js';
import { ukDate } from '../lib/ukTime.js';

const TASKS_BASE = 'https://tasks.googleapis.com/tasks/v1';

// '' is the main account; '2' is the second one
const ACCOUNTS = ['', '2'];

const openTasks = async (listId, account) => {
  const res = await googleGet(`${TASKS_BASE}/lists/${encodeURIComponent(listId)}/tasks`, {
    showCompleted: false,
    showHidden: false,
    maxResults: 100
  }, account);
  return (res.items || []).filter(t => t.status !== 'completed' && t.title?.trim());
};

// One account's lists with their open tasks, as groupTasks wants them
const accountTasks = async account => {
  let lists;
  try {
    lists = (await googleGet(`${TASKS_BASE}/users/@me/lists`, { maxResults: 100 }, account)).items || [];
  } catch (err) {
    if (err.statusCode && !err.response) throw err; // sign-in problems already explained
    console.error(`Google Tasks lists error (account ${account || 'main'}):`, err.message);
    throw createError({ statusCode: 502, message: 'Failed to reach Google Tasks' });
  }

  return Promise.all(lists.map(async list => {
    const tasks = await openTasks(list.id, account);
    // Task ids are only unique within an account
    return { list, tasks: account ? tasks.map(t => ({ ...t, id: `${account}:${t.id}` })) : tasks };
  }));
};

export default async () => {
  // The main account always; the second only when it has been set up
  const accounts = ACCOUNTS.filter(a => !a || googleAccountSet(a));
  const results = await Promise.allSettled(accounts.map(accountTasks));

  // Nothing at all: report the first failure, as with a single account
  const firstFailure = results.find(r => r.status === 'rejected');
  if (firstFailure && results.every(r => r.status === 'rejected')) throw firstFailure.reason;
  if (firstFailure) console.error('A Google Tasks account failed:', firstFailure.reason?.message);

  const perList = results.flatMap(r => (r.status === 'fulfilled' ? r.value : []));
  return {
    ...groupTasks(perList, ukDate()),
    // True when one account's tasks are missing from this list
    unavailable: !!firstFailure,
    updated: new Date().toISOString()
  };
};
