<template>
  <!-- KP next steps: two projects at a time, swapping to the next two -->
  <section class="border-t border-zinc-800 pt-2.5">
    <p v-if="!source.data.value" class="note" :class="tone(source)">{{ status(source, 'Loading projects...') }}</p>
    <p v-else-if="!projectList.length" class="note text-zinc-500">No active next steps</p>
    <Transition v-else name="steps-fade" mode="out-in">
      <div :key="stepPage" class="grid grid-cols-2 gap-2">
        <div v-for="p in stepRows" :key="p.project" class="rounded-lg border border-zinc-800 px-2.5 py-1.5 min-w-0">
          <span class="block text-[0.65rem] font-semibold uppercase tracking-wider text-blue-400 truncate">{{ p.project }}</span>
          <p class="text-sm leading-snug text-zinc-100 line-clamp-2">{{ p.step }}</p>
        </div>
      </div>
    </Transition>
  </section>
</template>

<script setup>
const props = defineProps({
  // The usePolled source for /api/projects
  source: { type: Object, required: true }
});

const projectList = computed(() => props.source.data.value?.projects ?? []);
const { page: stepPage, rows: stepRows } = usePages(projectList, 2, 15 * 1000);
</script>

<style>
.steps-fade-enter-active,
.steps-fade-leave-active {
  transition: opacity 0.4s ease;
}
.steps-fade-enter-from,
.steps-fade-leave-to {
  opacity: 0;
}
</style>
