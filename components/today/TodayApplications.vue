<template>
  <!-- Job applications: the counts only -->
  <section class="today-box">
    <p v-if="!source.data.value" class="note" :class="tone(source)">{{ status(source, 'Loading applications...') }}</p>
    <div v-else class="flex items-baseline gap-5 whitespace-nowrap text-[0.95rem]">
      <h3 class="today-label !mb-0">Applications</h3>
      <span><b class="text-[1.4rem]">{{ source.data.value.review.length }}</b> to review</span>
      <span><b class="text-[1.4rem]">{{ source.data.value.interviews.length }}</b> interviews</span>
      <span><b class="text-[1.4rem]">{{ source.data.value.offers ?? 0 }}</b> {{ source.data.value.offers === 1 ? 'offer' : 'offers' }}</span>
      <span><b class="text-[1.4rem]">{{ source.data.value.applied.length }}</b> in {{ source.data.value.recentDays }} days</span>
      <span class="text-zinc-400">{{ source.data.value.appliedTotal ?? '?' }} total</span>
    </div>
  </section>
</template>

<script setup>
defineProps({
  // The usePolled source for /api/jobs
  source: { type: Object, required: true }
});
</script>
