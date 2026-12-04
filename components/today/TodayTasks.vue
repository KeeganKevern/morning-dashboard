<template>
  <!-- Google Tasks: urgent ones as large tiles, with everything else underneath -->
  <section class="min-h-0 flex flex-col">
    <h3 class="section-title section-title-main">Tasks</h3>
    <p v-if="!source.data.value" class="note" :class="tone(source)">{{ status(source, 'Loading tasks...') }}</p>
    <div v-else class="flex-1 min-h-0 flex flex-col">
      <!-- Up to half the height; scrolls if there are more urgent tasks than fit -->
      <div class="min-h-0 max-h-[50%] flex flex-col">
        <p class="group-label text-red-400">Urgent</p>
        <p v-if="!source.data.value.urgent.length" class="note text-zinc-500">Nothing urgent</p>
        <AutoScroll v-else>
          <ul class="grid grid-cols-2 gap-1.5">
            <li v-for="t in source.data.value.urgent" :key="t.id" class="rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 leading-tight">
              <span class="block text-lg text-zinc-50 break-words">{{ t.title }}</span>
              <span class="block text-xs mt-0.5" :class="t.overdue ? 'text-red-400' : 'text-amber-400'">{{ urgentWhen(t) }}</span>
            </li>
          </ul>
        </AutoScroll>
      </div>
      <div class="flex-1 min-h-0 flex flex-col border-t border-zinc-800 mt-2.5 pt-2">
        <p class="group-label text-zinc-400">All tasks</p>
        <p v-if="!source.data.value.rest.length" class="note text-zinc-500">Nothing else</p>
        <AutoScroll>
          <!-- Two columns, filled left to right (CSS columns spill sideways inside AutoScroll) -->
          <ul class="grid grid-cols-2 gap-x-6 gap-y-1.5">
            <li v-for="t in source.data.value.rest" :key="t.id" class="min-w-0 leading-tight">
              <span class="block text-lg break-words" :class="t.due ? 'text-zinc-100' : 'text-zinc-400'">{{ t.title }}</span>
              <span v-if="t.due" class="block text-xs text-zinc-500">by {{ dayMonth(t.due) }}</span>
            </li>
          </ul>
        </AutoScroll>
      </div>
    </div>
  </section>
</template>

<script setup>
import AutoScroll from '../AutoScroll.vue';

defineProps({
  // The usePolled source for /api/tasks
  source: { type: Object, required: true }
});

// "2 days late", "Today", "Tomorrow", "Sunday · in 2 days"
const urgentWhen = t => {
  const d = t.daysLeft;
  if (d < -1) return `${-d} days late`;
  if (d === -1) return '1 day late';
  if (d === 0) return 'Today';
  if (d === 1) return 'Tomorrow';
  const weekday = new Date(`${t.due}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' });
  return `${weekday} · in ${d} days`;
};
// "14 Dec"
const dayMonth = iso => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
</script>
