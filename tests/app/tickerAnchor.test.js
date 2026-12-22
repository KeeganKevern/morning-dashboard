import { describe, expect, it } from 'vitest';
import { anchorAt, positionFor } from '../../app/utils/tickerAnchor.js';

const titles = [{ key: 'a', left: 50 }, { key: 'b', left: 450 }, { key: 'c', left: 850 }];

describe('ticker position', () => {
  it('keeps the headline still when a badge before it goes', () => {
    const anchor = anchorAt(titles, 300, 1200); // b is 150px in from the left
    const narrower = [{ key: 'a', left: 50 }, { key: 'b', left: 420 }, { key: 'c', left: 820 }];
    expect(positionFor(anchor, narrower, 1170)).toBe(270);
  });

  it('keeps the headline still when a new one is added before it', () => {
    const anchor = anchorAt(titles, 300, 1200);
    const added = [{ key: 'new', left: 50 }, { key: 'a', left: 450 }, { key: 'b', left: 850 }, { key: 'c', left: 1250 }];
    expect(positionFor(anchor, added, 1600)).toBe(700);
  });

  it('moves on to the next headline when the one on screen has gone', () => {
    const anchor = anchorAt(titles, 300, 1200);
    const without = [{ key: 'a', left: 50 }, { key: 'c', left: 450 }];
    expect(positionFor(anchor, without, 800)).toBe(300);
  });

  it('wraps round at the end of the loop', () => {
    const anchor = anchorAt(titles, 1000, 1200); // a comes round again at 1250
    expect(anchor).toEqual({ keys: ['a', 'b', 'c'], ahead: 250 });
    expect(positionFor(anchor, titles, 1200)).toBe(1000);
  });

  it('starts from the beginning when nothing is left to hold', () => {
    expect(positionFor(anchorAt(titles, 300, 1200), [{ key: 'z', left: 50 }], 400)).toBe(0);
    expect(positionFor(anchorAt([], 0, 0), titles, 1200)).toBe(0);
  });
});
