<template>
  <div class="bg-zinc-900 border border-zinc-800 rounded-xl text-zinc-50 w-full h-full p-3 flex flex-col min-h-0">
    <div class="flex items-baseline justify-between mb-2">
      <span class="title-trim text-xs font-semibold tracking-widest uppercase text-zinc-400">Today</span>
      <span v-if="projects.data.value?.warning" class="text-[0.65rem] font-semibold text-amber-400">{{ projects.data.value.warning }}</span>
    </div>

    <TodayWarnings :source="warnings" />

    <!-- One column pinned to the panel width, so a long title is cut off rather than widening it -->
    <div class="flex-1 min-h-0 grid grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)_auto_auto] gap-y-3">
      <!-- Calendar and tasks lead the panel -->
      <div class="min-h-0 grid grid-cols-[minmax(0,3fr)_minmax(0,7fr)] gap-x-5">
        <TodayCalendar :source="events" />
        <TodayTasks :source="tasks" />
      </div>

      <TodayApplications :source="jobs" />
      <TodayProjects :source="projects" />
    </div>
  </div>
</template>

<script setup>
import TodayWarnings from './today/TodayWarnings.vue';
import TodayCalendar from './today/TodayCalendar.vue';
import TodayTasks from './today/TodayTasks.vue';
import TodayApplications from './today/TodayApplications.vue';
import TodayProjects from './today/TodayProjects.vue';

// All polling lives here (the header needs the projects data too); the sections only display it
const events = usePolled('/api/timetree', 15 * MINUTE);
const tasks = usePolled('/api/tasks', 5 * MINUTE);
const jobs = usePolled('/api/jobs', 30 * MINUTE);
const projects = usePolled('/api/projects', 60 * MINUTE);
const warnings = usePolled('/api/warnings', 15 * MINUTE);
</script>
