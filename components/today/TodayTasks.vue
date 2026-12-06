<template>
  <!-- Google Tasks: urgent ones as tiles on the left, everything else to do on the right -->
  <section v-if="!source.data.value" class="today-box">
    <p class="note" :class="tone(source)">{{ status(source, 'Loading tasks...') }}</p>
  </section>
  <div v-else class="min-h-0 grid grid-cols-2 gap-[15px]">
    <section class="today-box flex flex-col">
      <h3 class="today-label"><span>Urgent</span><span>{{ source.data.value.urgent.length }}</span></h3>
      <p v-if="source.data.value.unavailable" class="text-[0.75rem] text-red-400">One Google account's tasks are missing</p>
      <p v-if="!source.data.value.urgent.length" class="text-[1.05rem] text-zinc-500">Nothing urgent</p>
      <AutoScroll v-else>
        <ul class="flex flex-col gap-2">
          <li v-for="t in source.data.value.urgent" :key="t.id" class="rounded-lg border border-zinc-600 bg-zinc-950 px-3 py-2 leading-tight">
            <span class="block break-words text-[1.15rem] text-zinc-50">{{ t.title }}</span>
            <span class="block mt-0.5 text-[0.75rem]" :class="t.overdue ? 'text-red-400' : 'text-amber-400'">{{ urgentWhen(t) }}</span>
          </li>
        </ul>
      </AutoScroll>
    </section>

    <section class="today-box flex flex-col">
      <h3 class="today-label"><span>To do</span><span>{{ source.data.value.rest.length }}</span></h3>
      <p v-if="!source.data.value.rest.length" class="text-[1.05rem] text-zinc-500">Nothing else</p>
      <AutoScroll v-else>
        <ul>
          <li v-for="t in source.data.value.rest" :key="t.id" class="flex gap-2.5 py-[3px] leading-tight">
            <span class="mt-1 size-[15px] shrink-0 rounded-[3px] border-2 border-zinc-500" />
            <span class="min-w-0">
              <span class="block break-words text-[1.05rem] text-zinc-50">{{ t.title }}</span>
              <span v-if="t.due" class="block text-[0.75rem] leading-tight text-zinc-400">by {{ dayMonth(t.due) }}</span>
            </span>
          </li>
        </ul>
      </AutoScroll>
    </section>
  </div>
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
