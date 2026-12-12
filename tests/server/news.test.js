import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

const NOW = new Date('2026-12-12T08:00:00Z');
const item = (title, hoursOld) =>
  `<item><title>${title}</title><link>https://example.test/</link><pubDate>${new Date(NOW - hoursOld * 36e5).toUTCString()}</pubDate></item>`;

const FEEDS = {
  // Running order deliberately differs from date order
  'https://feeds.bbci.co.uk/news/rss.xml': [
    item('Lead', 10), item('Second', 20), item('Lead', 10), item('Stale', 30),
    item('Third', 1), item('Fourth', 2), item('Fifth', 3), item('Sixth', 4), item('Newest', 0)
  ],
  'https://www.motorcyclenews.com/news/rss/': [item('Old bike', 80), item('Bike A', 70), item('Bike B', 50), item('Bike C', 60)],
  'https://the-decoder.com/feed/': [item('AI old', 30), item('AI A', 3), item('AI B', 1), item('AI C', 2)]
};

let data;
const titles = (line, tag) => data[line].filter(i => i.tag === tag).map(i => i.title);

beforeAll(async () => {
  vi.useFakeTimers({ now: NOW });
  vi.stubGlobal('$fetch', async url => `<rss>${(FEEDS[url] ?? []).join('')}</rss>`);
  const { default: news } = await import('../../server/api/news.js');
  data = await news();
});

afterAll(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('news ticker', () => {
  it('takes the BBC lead stories in the feed order, without repeats', () => {
    expect(titles('top', 'NEWS')).toEqual(['Lead', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth']);
  });

  it('takes the newest two motorcycle items from the last 72 hours', () => {
    expect(titles('bottom', 'BIKE')).toEqual(['Bike B', 'Bike C']);
  });

  it('takes the newest two items from the last 24 hours elsewhere', () => {
    expect(titles('bottom', 'AI')).toEqual(['AI B', 'AI C']);
  });
});
