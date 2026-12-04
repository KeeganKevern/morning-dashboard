// Pages that swap on a timer, like the league table
export const usePages = (list, size, ms) => {
  const page = ref(0);
  const pages = computed(() => Math.max(1, Math.ceil(list.value.length / size)));
  const rows = computed(() => list.value.slice(page.value * size, (page.value + 1) * size));
  // A refresh can shorten the list; never sit on a page that no longer exists
  watch(pages, n => { if (page.value >= n) page.value = 0; });
  let timer = null;
  onMounted(() => { timer = setInterval(() => (page.value = (page.value + 1) % pages.value), ms); });
  onBeforeUnmount(() => clearInterval(timer));
  return { page, pages, rows };
};
