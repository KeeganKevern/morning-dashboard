<template>
  <div class="bg-zinc-900 border border-zinc-800 rounded-xl text-zinc-50 w-full h-full p-[15px] flex flex-col gap-[15px] min-h-0">
    <p v-if="projects.data.value?.warning" class="note text-right font-semibold text-amber-400">{{ projects.data.value.warning }}</p>

    <TodayWarnings :source="warnings" />

    <!-- The time and the day's events lead the panel -->
    <div class="shrink-0 h-[250px] grid grid-cols-[368px_minmax(0,1fr)] gap-[15px]">
      <TodayClock />
      <TodayCalendar :source="events" />
    </div>

    <!-- One column pinned to the panel width, so a long title wraps rather than widening it -->
    <div class="flex-1 min-h-0 grid grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)]">
      <TodayTasks :source="tasks" />
    </div>

    <TodayApplications :source="jobs" />
    <TodayProjects :source="projects" />
  </div>
</template>

<script setup>
import TodayWarnings from './today/TodayWarnings.vue';
import TodayClock from './today/TodayClock.vue';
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
