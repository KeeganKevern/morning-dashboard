// An index that steps round `count` items every `ms`. `count` is a ref or a getter.
export const useRotation = (count, ms) => {
  const index = ref(0);
  // A refresh can shorten the list; never sit on an item that no longer exists
  watch(() => toValue(count), n => { if (index.value >= n) index.value = 0; });
  let timer = null;
  onMounted(() => { timer = setInterval(() => (index.value = (index.value + 1) % Math.max(1, toValue(count))), ms); });
  onBeforeUnmount(() => clearInterval(timer));
  return index;
};

// Pages that swap on a timer, like the league table
export const usePages = (list, size, ms) => {
  const pages = computed(() => Math.max(1, Math.ceil(list.value.length / size)));
  const page = useRotation(pages, ms);
  const rows = computed(() => list.value.slice(page.value * size, (page.value + 1) * size));
  return { page, pages, rows };
};
