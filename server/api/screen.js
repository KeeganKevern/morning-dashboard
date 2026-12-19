// Whether the Pi's picture is on, for the page to pause itself while it is off.
// Reads the state file that pi/screen-schedule.sh keeps in RAM (nothing outside
// the Pi is called). Without it, as on a PC, the page just keeps running.
import { readFile } from 'node:fs/promises';
import { DEFAULT_TIMES, screenStatus } from '../lib/screen.js';

const STATE_FILE = '/run/user/1000/dashboard-screen';

export default async event => {
  setResponseHeader(event, 'Cache-Control', 'no-store');

  let state = null;
  try {
    state = (await readFile(process.env.SCREEN_STATE_FILE || STATE_FILE, 'utf8')).trim();
  } catch {
    // No file: unknown
  }
  const times = process.env.DASHBOARD_SCREEN_TIMES || DEFAULT_TIMES;
  return { ...screenStatus({ state, times }), updated: new Date().toISOString() };
};
