<template>
  <!-- A 24-hour seven-segment clock; the date is already in the page header -->
  <section class="today-box flex items-center justify-center">
    <svg
      v-if="now"
      :viewBox="`-6 -10 ${layout.width + 12} ${layout.height + 20}`"
      class="w-[338px] fill-zinc-50"
      :style="{ transform: `translate(${shift[0]}px, ${shift[1]}px)` }"
      role="img"
      :aria-label="label"
    >
      <g v-for="(n, i) in digits" :key="i" :transform="`translate(${layout.digits[i]}, 0)`">
        <polygon v-for="s in LIT[n]" :key="s" :points="shapes[s]" />
      </g>
      <circle v-for="y in layout.colon.y" :key="y" :cx="layout.colon.x" :cy="y" :r="layout.colon.r" />
    </svg>
  </section>
</template>

<script setup>
const layout = clockLayout();
const shapes = Object.fromEntries(
  Object.entries(segmentShapes()).map(([k, points]) => [k, points.map(p => p.join(',')).join(' ')])
);

// The clock sits in one spot all morning on an OLED TV, so it moves a few
// pixels every five minutes
const SHIFTS = [[0, 0], [4, 2], [6, 5], [2, 6], [-4, 4], [-6, 0], [-4, -5], [2, -4]];

// Set in the browser only: the server's render would be out of date on arrival
const now = ref(null);
const digits = computed(() => clockDigits(now.value));
const label = computed(() => `${digits.value[0]}${digits.value[1]}:${digits.value[2]}${digits.value[3]}`);
const shift = computed(() => SHIFTS[Math.floor(now.value.getMinutes() / 5) % SHIFTS.length]);

let timer = null;
onMounted(() => {
  now.value = new Date();
  // Only redraws when the minute changes
  timer = setInterval(() => {
    const next = new Date();
    if (next.getMinutes() !== now.value.getMinutes()) now.value = next;
  }, 1000);
});
onBeforeUnmount(() => clearInterval(timer));
</script>
