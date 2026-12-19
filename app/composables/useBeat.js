import { nextBeat } from '../utils/schedule.js';

// Calls `fn` on every beat of a slot from app/utils/schedule.js: every `every`
// ms, on the wall-clock second `at`. Each call is timed from the clock, not from
// the last call, so the beats never drift and every widget keeps its own second.
// Stops while the Pi's picture is off, and starts again on the next beat.
export const useBeat = (slot, fn) => {
  const running = useScreenRunning();
  let timer = null;
  let due = 0;
  let mounted = false;

  const arm = () => { timer = setTimeout(tick, Math.max(0, due - Date.now())); };
  const start = () => {
    clearTimeout(timer);
    due = nextBeat(Date.now(), slot.every, slot.at);
    arm();
  };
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

  onMounted(() => { mounted = true; if (running.value) start(); });
  watch(running, on => {
    clearTimeout(timer);
    if (on && mounted) start();
  });
  onBeforeUnmount(() => clearTimeout(timer));
};
