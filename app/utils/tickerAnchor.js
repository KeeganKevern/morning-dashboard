// Where the ticker has scrolled to, held by headline instead of by pixels, so
// that a NEW badge dropping off or fresh headlines don't make the text jump.
// `titles` lists one copy of the loop in order: { key, left } in pixels, and
// `position` is how far the loop has scrolled.

// The headline starting at or after the left edge, with those following it in
// case it has gone by the time the position is restored
export const anchorAt = (titles, position, loopWidth) => {
  if (!titles.length) return null;
  const found = titles.findIndex(t => t.left >= position);
  const index = found === -1 ? 0 : found;
  const start = titles[index].left + (found === -1 ? loopWidth : 0);
  return {
    keys: [...titles.slice(index), ...titles.slice(0, index)].map(t => t.key),
    ahead: start - position // how far right of the left edge it was
  };
};

// The position that puts the anchor headline back where it was
export const positionFor = (anchor, titles, loopWidth) => {
  const lefts = new Map(titles.map(t => [t.key, t.left]));
  const key = anchor?.keys.find(k => lefts.has(k));
  if (key === undefined || !loopWidth) return 0;
  return (((lefts.get(key) - anchor.ahead) % loopWidth) + loopWidth) % loopWidth;
};
