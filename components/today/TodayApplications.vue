<template>
  <!-- Applications: counts, then this fortnight's applications sliding two at a time -->
  <section class="border-t border-zinc-800 pt-2.5">
    <p v-if="!source.data.value" class="note" :class="tone(source)">{{ status(source, 'Loading applications...') }}</p>
    <div v-else class="flex items-center gap-3">
      <div class="shrink-0 flex flex-col gap-1">
        <div class="flex gap-1.5">
          <span class="chip bg-sky-400/15 text-sky-300">To review {{ source.data.value.review.length }}</span>
          <span class="chip bg-amber-400/15 text-amber-300">Interviews {{ source.data.value.interviews.length }}</span>
        </div>
        <div class="flex gap-1.5">
          <span class="chip bg-zinc-700/60 text-zinc-300">T={{ source.data.value.appliedTotal ?? '?' }}</span>
          <span class="chip bg-emerald-400/15 text-emerald-300">Applied {{ source.data.value.recentDays }}d: {{ source.data.value.applied.length }}</span>
        </div>
      </div>
      <div class="flex-1 min-w-0 self-stretch border-l border-zinc-800 pl-3 overflow-hidden flex flex-col justify-center">
        <p v-if="!source.data.value.applied.length" class="note text-zinc-500">No applications in the last {{ source.data.value.recentDays }} days</p>
        <!-- The table-slide animation is defined in FootballTable.vue -->
        <Transition v-else name="table-slide" mode="out-in">
          <ul :key="appliedPage" class="flex flex-col gap-1">
            <li v-for="(j, i) in appliedRows" :key="i" class="flex gap-2 text-sm leading-tight min-w-0">
              <span class="truncate text-zinc-100">{{ j.title }}<span class="text-zinc-500"> · {{ j.employer }}</span></span>
              <span class="ml-auto shrink-0 text-xs tabular-nums text-emerald-400">{{ j.days }}d</span>
            </li>
          </ul>
        </Transition>
        <p v-if="appliedPages > 1" class="text-[0.6rem] text-zinc-600 text-right tabular-nums mt-0.5">{{ appliedPage + 1 }} / {{ appliedPages }}</p>
      </div>
    </div>
  </section>
</template>

<script setup>
const props = defineProps({
  // The usePolled source for /api/jobs
  source: { type: Object, required: true }
});

const appliedList = computed(() => props.source.data.value?.applied ?? []);
const { page: appliedPage, pages: appliedPages, rows: appliedRows } = usePages(appliedList, 2, 12 * 1000);
</script>
