<template>
  <div class="relative w-full h-full overflow-hidden bg-zinc-900 border border-zinc-800 rounded-xl">
    <div v-if="!current" class="h-full flex items-center justify-center text-sm" :class="error && !notSetUp && !loading ? 'text-red-400' : 'text-zinc-500'">
      {{ loading ? 'Loading photos...' : notSetUp ? error.data?.message ?? 'Photos not set up' : error ? 'Photos unavailable' : 'No photos in the folder yet' }}
    </div>

    <!-- Each photo fades in over the last, shown whole (letterboxed, never cropped) -->
    <Transition name="photo-fade">
      <img
        v-if="current"
        :key="current"
        :src="photoUrl(current)"
        decoding="async"
        alt=""
        class="absolute inset-0 w-full h-full object-contain"
      />
    </Transition>
  </div>
</template>

<script setup>
// The folder list is checked hourly, so new photos appear within the hour
const { data, error, loading } = usePolled('/api/photos', 60 * MINUTE);

// A 503 means the folder isn't set up (or can't be found), not a failed refresh
const notSetUp = computed(() => error.value?.statusCode === 503);

const current = ref(null);

const photoUrl = name => `/api/photos/${encodeURIComponent(name)}`;

// A random photo, never the same one twice in a row. It is downloaded and
// decoded ahead of time, so the swap at its second of the minute (see
// app/utils/schedule.js) is instant and the fade doesn't stall the scrolling
// widgets while a Pi 3 decodes the JPEG mid-animation.
const chooseNext = () => {
  const names = data.value?.photos ?? [];
  if (!names.length) return null;
  const others = names.length > 1 ? names.filter(n => n !== current.value) : names;
  return others[Math.floor(Math.random() * others.length)];
};

const load = async name => {
  try {
    const img = new Image();
    img.src = photoUrl(name);
    await img.decode();
  } catch {
    // Show it anyway; the <img> reports its own failure
  }
};

// The first photo, as soon as the list arrives or if the shown one was removed
let picking = false;
const pickNow = async () => {
  const next = chooseNext();
  if (!next) return (current.value = null);
  if (picking) return;
  picking = true;
  await load(next);
  picking = false;
  current.value = next;
};

let upNext = null; // { name, ready }
const preload = () => {
  const name = chooseNext();
  if (name) upNext = { name, ready: load(name) };
};

const swap = async () => {
  if (!upNext) return pickNow();
  const { name, ready } = upNext;
  upNext = null;
  await ready;
  if (data.value?.photos?.includes(name)) current.value = name;
};

watch(data, () => {
  if (!current.value || !data.value?.photos?.includes(current.value)) pickNow();
});

useBeat({ every: SLOTS.photo.every, at: SLOTS.photo.at - PHOTO_PRELOAD_LEAD_MS }, preload);
useBeat(SLOTS.photo, swap);
</script>

<style>
.photo-fade-enter-active,
.photo-fade-leave-active {
  transition: opacity 1s ease;
}
.photo-fade-enter-from,
.photo-fade-leave-to {
  opacity: 0;
}
</style>
