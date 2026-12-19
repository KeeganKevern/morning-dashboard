// Whether the page should be running. While the Pi's picture is off it isn't:
// the data refreshes, rotations, clocks and CSS animations all stop (see
// server/lib/screen.js for when that is). One flag shared by the whole page.
const running = ref(true);

export const useScreenRunning = () => running;

const CHECK_MS = 10 * 1000;

// Called once, from app/app.vue: asks /api/screen every 10 s, always (it only
// reads a file on the Pi) so the page knows when to start again
export const useScreenWatcher = () => {
  let timer = null;
  const check = async () => {
    try {
      const status = await $fetch('/api/screen', { retry: 0, timeout: 5000 });
      running.value = status.running !== false;
    } catch {
      // Keep the last state: a missed check shouldn't pause or wake the page
    }
  };
  // CSS animations (the ticker, scrolling lists) are paused from the stylesheet
  watch(running, on => { document.documentElement.dataset.screen = on ? 'on' : 'off'; });
  onMounted(() => { check(); timer = setInterval(check, CHECK_MS); });
  onBeforeUnmount(() => clearInterval(timer));
};

// Like setInterval, but only while the page is running; it also runs `fn` once
// as the page starts again, to catch up
export const useInterval = (fn, ms) => {
  let timer = null;
  let mounted = false;
  const start = () => { clearInterval(timer); timer = setInterval(fn, ms); };
  onMounted(() => { mounted = true; if (running.value) start(); });
  watch(running, on => {
    clearInterval(timer);
    if (on && mounted) { fn(); start(); }
  });
  onBeforeUnmount(() => clearInterval(timer));
};
