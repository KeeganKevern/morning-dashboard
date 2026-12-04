<template>
  <!-- Met Office warnings: only shown when there are any -->
  <div v-if="metWarnings.length" class="mb-2 flex flex-col gap-1">
    <div
      v-for="(w, i) in metWarnings"
      :key="i"
      class="flex items-center gap-2 rounded-lg border px-2.5 py-1 text-sm leading-tight"
      :class="LEVEL_STYLES[w.level]"
    >
      <span class="font-bold">⚠ {{ w.level[0].toUpperCase() + w.level.slice(1) }} warning: {{ w.hazard }}</span>
      <span v-if="w.from" class="opacity-90">{{ w.from }} – {{ w.to }}</span>
      <span class="ml-auto truncate text-xs opacity-75">{{ w.areas }}</span>
    </div>
  </div>
</template>

<script setup>
const props = defineProps({
  // The usePolled source for /api/warnings
  source: { type: Object, required: true }
});

const metWarnings = computed(() => props.source.data.value?.warnings ?? []);
const LEVEL_STYLES = {
  yellow: 'bg-yellow-400/15 border-yellow-500/60 text-yellow-200',
  amber: 'bg-amber-500/20 border-amber-500 text-amber-200',
  red: 'bg-red-600/25 border-red-500 text-red-200'
};
</script>
