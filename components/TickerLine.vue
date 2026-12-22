<template>
  <div class="relative flex-1 min-h-0 overflow-hidden">
    <div v-if="!items.length" class="h-full flex items-center px-3 text-sm text-zinc-500">{{ emptyText }}</div>

    <!-- Content is drawn twice; sliding by exactly one copy loops without a gap -->
    <div
      v-else
      ref="track"
      class="ticker-track absolute inset-y-0 left-0 flex items-center whitespace-nowrap"
    >
      <div v-for="copy in 2" :key="copy" class="flex items-center" :aria-hidden="copy === 2">
        <span v-for="item in items" :key="`${copy}-${item.tag}-${item.title}`" class="flex items-center text-sm">
          <span class="text-[0.6rem] font-semibold tracking-wider" :class="TAG_COLOURS[item.tag] ?? 'text-zinc-400'">{{ item.tag }}</span>
          <span v-if="isNew(item)" class="ml-1.5 rounded bg-red-600 px-1 text-[0.55rem] font-bold leading-4 text-white">NEW</span>
          <span class="ml-2 text-zinc-100" :data-key="`${item.tag}-${item.title}`">{{ item.title }}</span>
          <span class="mx-5 text-zinc-600">•</span>
        </span>
      </div>
    </div>
  </div>
</template>

<script setup>
const PIXELS_PER_SECOND = 60;
const NEW_FOR_MS = 60 * 60 * 1000;

const TAG_COLOURS = {
  NEWS: 'text-blue-400',
  AJ: 'text-orange-400',
  YORK: 'text-amber-400',
  LFC: 'text-red-400',
  PL: 'text-purple-400',
  PRESS: 'text-pink-400',
  BIZ: 'text-cyan-400',
  RAIL: 'text-indigo-300',
  ELEC: 'text-yellow-300',
  AI: 'text-emerald-400'
};

const props = defineProps({
  items: { type: Array, default: () => [] },
  emptyText: { type: String, default: '' }
});

// Re-checked every minute so the NEW badge drops off between refreshes
const now = ref(Date.now());
const isNew = item => now.value - new Date(item.published).getTime() < NEW_FOR_MS;

// Keep a steady reading speed whatever the content length. The animation's
// position is a share of that length, so a change of length would make the text
// jump: note which headline is on screen first, then put it back where it was.
// The duration is set here, not bound in the template, so both happen together.
const track = ref(null);
let observer = null;
let loop = null; // { width, seconds } the animation is running with
let anchor = null;

const scroll = () => track.value?.getAnimations?.()[0];
const titles = () => [...track.value.firstElementChild.querySelectorAll('[data-key]')]
  .map(el => ({ key: el.dataset.key, left: el.offsetLeft }));

// How far the loop has scrolled, in the pixels of the width it's running with
const position = () => {
  const ms = loop.seconds * 1000;
  return (((scroll()?.currentTime ?? 0) % ms) / ms) * loop.width;
};

const measure = () => {
  if (!track.value) return;
  const width = track.value.scrollWidth / 2;
  if (!anchor && loop) {
    if (width === loop.width) return;
    anchor = anchorAt(titles(), position(), loop.width); // e.g. a font loading
  }
  const seconds = Math.max(20, width / PIXELS_PER_SECOND);
  track.value.style.animationDuration = `${seconds}s`;
  const animation = scroll();
  if (anchor && animation) animation.currentTime = (positionFor(anchor, titles(), width) / width) * seconds * 1000;
  loop = { width, seconds };
  anchor = null;
};

// Runs before new headlines or a dropped NEW badge reach the page, and after
onBeforeUpdate(() => {
  if (track.value && loop) anchor = anchorAt(titles(), position(), loop.width);
});
onUpdated(measure);

watch(track, el => {
  observer?.disconnect();
  loop = anchor = null;
  if (el) {
    observer = new ResizeObserver(measure);
    observer.observe(el);
    measure();
  }
}, { flush: 'post' });

useInterval(() => (now.value = Date.now()), 60 * 1000);
onBeforeUnmount(() => observer?.disconnect());
</script>

<style>
.ticker-track {
  /* Own compositor layer, so other widgets repainting doesn't re-raster it */
  will-change: transform;
  animation-name: ticker-scroll;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
}

@keyframes ticker-scroll {
  from { transform: translateX(0); }
  to { transform: translateX(-50%); }
}
</style>
