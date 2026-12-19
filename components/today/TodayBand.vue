<template>
  <!-- The bottom of the Today card: one project's next step, with the job status
       in a strip beside it. The two change together, on one beat. -->
  <div class="flex h-[192px] gap-[15px]">
    <section class="today-box flex min-w-0 flex-1 flex-col justify-center">
      <p v-if="!project" class="note" :class="projects.data.value ? 'text-zinc-500' : tone(projects)">
        {{ projects.data.value ? 'No active next steps' : status(projects, 'Loading projects...') }}
      </p>
      <Transition v-else name="band-fade" mode="out-in">
        <div :key="project.project">
          <span class="mb-2 block truncate text-[0.8rem] uppercase tracking-widest text-zinc-400">{{ project.project }}</span>
          <p class="line-clamp-4 text-[1.35rem] leading-[1.28] text-zinc-50">{{ project.step }}</p>
        </div>
      </Transition>
    </section>

    <!-- Filled with the colour of the status showing -->
    <section
      class="job-strip relative w-[87px] shrink-0 overflow-hidden rounded-[10px]"
      :class="counts ? 'job-strip-filled' : 'border border-zinc-700'"
      :style="counts ? { '--c': JOB_STATUSES[statusIndex].colour } : null"
      aria-label="Job applications"
    >
      <template v-if="counts">
        <div v-for="(s, i) in JOB_STATUSES" :key="s.key" class="job-stat" :class="{ on: i === statusIndex }">
          <b>{{ counts[s.key] }}</b>
          <span>{{ statusLabel(s, counts[s.key]) }}</span>
        </div>
      </template>
      <div v-else class="job-stat on" :class="tone(jobs)" :title="status(jobs, 'Loading applications...')">
        <b>&ndash;</b>
        <span>jobs</span>
      </div>
    </section>
  </div>
</template>

<script setup>
const props = defineProps({
  // The usePolled sources for /api/jobs and /api/projects
  jobs: { type: Object, required: true },
  projects: { type: Object, required: true }
});

// One beat steps the project and the status together
const tick = ref(0);
useBeat(SLOTS.band, () => { tick.value += 1; });

const projectList = computed(() => props.projects.data.value?.projects ?? []);
const project = computed(() => (projectList.value.length ? projectList.value[tick.value % projectList.value.length] : null));

const counts = computed(() => jobCounts(props.jobs.data.value));
const statusIndex = computed(() => tick.value % JOB_STATUSES.length);
</script>

<style>
.band-fade-enter-active,
.band-fade-leave-active {
  transition: opacity 0.4s ease;
}
.band-fade-enter-from,
.band-fade-leave-to {
  opacity: 0;
}

.job-strip-filled {
  background: var(--c);
  color: #0a0a0a;
  transition: background 0.6s ease;
}
.job-stat {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  opacity: 0;
  transition: opacity 0.4s ease;
}
.job-stat.on {
  opacity: 1;
}
.job-stat b {
  font-size: 3.4rem;
  font-weight: 700;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}
.job-stat span {
  font-size: 0.75rem;
  line-height: 1.15;
  font-weight: 600;
  white-space: nowrap;
  color: rgba(10, 10, 10, 0.78);
}
/* No data yet, or a failure: a neutral strip with the tone of the message */
.job-strip:not(.job-strip-filled) .job-stat span {
  color: inherit;
  font-weight: 400;
}
</style>
