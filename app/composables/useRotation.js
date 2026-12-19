// An index that steps round `count` items. `count` is a ref or a getter. `slot`
// is the widget's entry in app/utils/schedule.js, which fixes the second of the
// minute it steps on. It stops stepping while the Pi's picture is off.
export const useRotation = (count, slot) => {
  const index = ref(0);
  // A refresh can shorten the list; never sit on an item that no longer exists
  watch(() => toValue(count), n => { if (index.value >= n) index.value = 0; });
  const step = () => (index.value = (index.value + 1) % Math.max(1, toValue(count)));
  useBeat(slot, step);
  return index;
};

// Pages that swap on a timer, like the league table
export const usePages = (list, size, slot) => {
  const pages = computed(() => Math.max(1, Math.ceil(list.value.length / size)));
  const page = useRotation(pages, slot);
  const rows = computed(() => list.value.slice(page.value * size, (page.value + 1) * size));
  return { page, pages, rows };
};
