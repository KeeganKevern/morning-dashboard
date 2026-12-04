<template>
  <!-- TimeTree -->
  <section class="min-h-0 flex flex-col">
    <h3 class="section-title section-title-main">Calendar</h3>
    <p v-if="!source.data.value" class="note" :class="tone(source)">{{ status(source, 'Loading events...') }}</p>
    <template v-else>
      <p v-if="source.data.value.stale" class="note text-amber-400 mb-1">TimeTree export is out of date</p>
      <AutoScroll>
        <!-- Today first, then tomorrow underneath -->
        <div v-for="day in calendarDays" :key="day.label" class="mb-3 last:mb-0">
          <p class="text-xs uppercase tracking-wider mb-1.5" :class="day.colour">{{ day.label }}</p>
          <p v-if="!day.events.length" class="note text-zinc-600">Nothing on {{ day.label.toLowerCase() }}</p>
          <!-- Start and end time above the title, so a narrow column fits both -->
          <ul class="space-y-2">
            <li v-for="(e, i) in day.events" :key="i" class="leading-tight">
              <span class="block text-sm whitespace-nowrap text-zinc-400 tabular-nums">{{ e.allDay ? 'All day' : e.endTime ? `${e.time}–${e.endTime}` : e.time }}</span>
              <span class="block text-lg break-words" :class="day.text">{{ e.title }}</span>
            </li>
          </ul>
        </div>
      </AutoScroll>
    </template>
  </section>
</template>

<script setup>
import AutoScroll from '../AutoScroll.vue';

const props = defineProps({
  // The usePolled source for /api/timetree
  source: { type: Object, required: true }
});

const calendarDays = computed(() => {
  const d = props.source.data.value;
  if (!d) return [];
  return [
    { label: 'Today', events: d.events, colour: 'text-zinc-300', text: 'text-zinc-100' },
    // Tomorrow is a heads-up, so a little quieter than today
    { label: 'Tomorrow', events: d.tomorrow ?? [], colour: 'text-zinc-500', text: 'text-zinc-300' }
  ];
});
</script>
