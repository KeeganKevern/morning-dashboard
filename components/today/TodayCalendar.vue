<template>
  <!-- TimeTree: one day at a time, sliding between today and tomorrow -->
  <section class="today-box flex flex-col">
    <p v-if="!source.data.value" class="note" :class="tone(source)">{{ status(source, 'Loading events...') }}</p>
    <template v-else>
      <div class="flex items-center gap-1.5 mb-2">
        <span
          v-for="(d, i) in days"
          :key="d.label"
          class="rounded-md border px-3.5 py-0.5 text-[0.85rem] font-bold"
          :class="i === index ? 'bg-zinc-200 border-zinc-200 text-zinc-900' : 'border-zinc-600 text-zinc-400'"
        >{{ d.label }} · {{ d.events.length }}</span>
        <span v-if="source.data.value.stale" class="note ml-auto text-amber-400">Export out of date</span>
      </div>

      <Transition name="day-slide" mode="out-in">
        <div :key="day.label" class="flex-1 min-h-0 flex flex-col">
          <p v-if="!day.events.length" class="text-[1.05rem] text-zinc-500">Nothing on {{ day.label.toLowerCase() }}</p>
          <AutoScroll v-else>
            <ul>
              <li v-for="(e, i) in day.events" :key="i" class="flex items-baseline gap-3 py-1 leading-tight">
                <span class="w-[124px] shrink-0 whitespace-nowrap text-[0.95rem] tabular-nums text-zinc-400">{{ when(e) }}</span>
                <span class="min-w-0 break-words text-[1.15rem] text-zinc-50">{{ e.title }}</span>
              </li>
            </ul>
          </AutoScroll>
        </div>
      </Transition>

      <div class="flex justify-center gap-2 pt-2">
        <span v-for="(d, i) in days" :key="d.label" class="h-1.5 w-8 rounded-full" :class="i === index ? 'bg-zinc-200' : 'bg-zinc-700'" />
      </div>
    </template>
  </section>
</template>

<script setup>
import AutoScroll from '../AutoScroll.vue';

const SLIDE_MS = 10 * 1000;

const props = defineProps({
  // The usePolled source for /api/timetree
  source: { type: Object, required: true }
});

const days = computed(() => [
  { label: 'Today', events: props.source.data.value?.events ?? [] },
  { label: 'Tomorrow', events: props.source.data.value?.tomorrow ?? [] }
]);
const index = useRotation(() => days.value.length, SLIDE_MS);
const day = computed(() => days.value[index.value]);

const when = e => (e.allDay ? 'All day' : e.endTime ? `${e.time}–${e.endTime}` : e.time);
</script>

<style>
.day-slide-enter-active,
.day-slide-leave-active {
  transition: opacity 0.4s ease, transform 0.4s ease;
}
.day-slide-enter-from {
  opacity: 0;
  transform: translateX(30px);
}
.day-slide-leave-to {
  opacity: 0;
  transform: translateX(-30px);
}
</style>
