// Today's events from the shared TimeTree calendar, read from the .ics file
// that timetree-exporter writes once a day (scripts/timetree-sync). TimeTree
// has no official API, so a missing or stale file is reported, not hidden.
import { readFile, stat } from 'node:fs/promises';
import { dayAfter, eventsOn, parseEvents } from '../lib/timetree.js';
import { DAY, ukDate } from '../lib/ukTime.js';

const STALE_AFTER_MS = DAY; // a day without a fresh export

// The answer only changes with a new export or a new day
let cached = null; // { key, body }

export default async () => {
  const file = process.env.TIMETREE_ICS;
  if (!file) throw createError({ statusCode: 503, message: 'TimeTree not set up' });

  let info;
  try {
    info = await stat(file);
  } catch {
    throw createError({ statusCode: 503, message: 'TimeTree unavailable' });
  }

  const today = ukDate();
  const status = () => ({
    stale: Date.now() - info.mtimeMs > STALE_AFTER_MS, // the export timer has stopped
    exported: info.mtime.toISOString(),
    updated: new Date().toISOString()
  });
  const key = `${info.mtimeMs}|${today}`;
  if (cached?.key === key) return { ...cached.body, ...status() };

  let ics;
  try {
    ics = await readFile(file, 'utf8');
  } catch {
    throw createError({ statusCode: 503, message: 'TimeTree unavailable' });
  }

  const all = parseEvents(ics);
  const body = { events: eventsOn(all, today), tomorrow: eventsOn(all, dayAfter(today)) };
  cached = { key, body };
  return { ...body, ...status() };
};
