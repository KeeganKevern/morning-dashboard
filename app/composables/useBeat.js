import { nextBeat } from '../utils/schedule.js';

// Calls `fn` on every beat of a slot from app/utils/schedule.js: every `every`
// ms, on the wall-clock second `at`. Each call is timed from the clock, not from
// the last call, so the beats never drift and every widget keeps its own second.
export const useBeat = (slot, fn) => {
  let timer = null;
  let due = 0;

  const arm = () => { timer = setTimeout(tick, Math.max(0, due - Date.now())); };
  const tick = () => {
    fn();
    const now = Date.now();
    due += slot.every;
    // Slept through beats, or the clock was set (the Pi has no clock battery):
    // find the next beat again instead of firing a burst to catch up
    // (a timer can fire a few ms early, which is not a reason to realign)
    if (due <= now || due - now > slot.every + 1000) due = nextBeat(now, slot.every, slot.at);
    arm();
  };

  onMounted(() => { due = nextBeat(Date.now(), slot.every, slot.at); arm(); });
  onBeforeUnmount(() => clearTimeout(timer));
};
