<template>
  <!-- KP next steps: two projects at a time, swapping to the next two -->
  <section v-if="!projectList.length" class="today-box h-[90px]">
    <p v-if="!source.data.value" class="note" :class="tone(source)">{{ status(source, 'Loading projects...') }}</p>
    <p v-else class="note text-zinc-500">No active next steps</p>
  </section>
  <Transition v-else name="steps-fade" mode="out-in">
    <div :key="stepPage" class="grid grid-cols-2 gap-[15px]">
      <section v-for="p in stepRows" :key="p.project" class="today-box h-[90px]">
        <span class="block truncate text-[0.7rem] uppercase tracking-widest text-zinc-400">{{ p.project }}</span>
        <p class="line-clamp-2 text-[0.9rem] leading-snug text-zinc-50">{{ p.step }}</p>
      </section>
    </div>
  </Transition>
</template>

<script setup>
const props = defineProps({
  // The usePolled source for /api/projects
  source: { type: Object, required: true }
});

const projectList = computed(() => props.source.data.value?.projects ?? []);
const { page: stepPage, rows: stepRows } = usePages(projectList, 2, SLOTS.projects);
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
