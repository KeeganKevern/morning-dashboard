// What to show for a usePolled source that has no data yet

// 503 means a key or file isn't set up yet; anything else is a real failure
export const notSetUp = source => source.error.value?.statusCode === 503;

export const status = (source, loadingText) => {
  if (source.loading.value) return loadingText;
  return source.error.value?.data?.message || source.error.value?.statusMessage || 'Unavailable';
};

export const tone = source => (source.loading.value || notSetUp(source) ? 'text-zinc-500' : 'text-red-400');
