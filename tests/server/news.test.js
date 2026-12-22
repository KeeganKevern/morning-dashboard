import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

const NOW = new Date('2026-12-12T08:00:00Z');
const item = (title, hoursOld, path = '') =>
  `<item><title>${title}</title><link>https://example.test/${path}</link><pubDate>${new Date(NOW - hoursOld * 36e5).toUTCString()}</pubDate></item>`;

const FEEDS = {
  // Running order deliberately differs from date order
  'https://feeds.bbci.co.uk/news/rss.xml': [
    item('Lead', 10), item('Second', 20), item('Lead', 10), item('Stale', 30),
    item('Third', 1), item('Fourth', 2), item('Fifth', 3), item('Sixth', 4), item('Newest', 0)
  ],
  'https://www.aljazeera.com/xml/rss/all.xml': [
    item('World', 2), item('Clip', 1, 'video/newsfeed'), item('Match', 1, 'sports/2026')
  ],
  'https://feeds.bbci.co.uk/sport/football/teams/liverpool/rss.xml': [item('BBC LFC', 5)],
  'https://www.liverpoolecho.co.uk/all-about/liverpool-fc?service=rss': [item('Echo A', 1), item('Echo B', 2), item('Echo C', 3)],
  'https://www.electricaltimes.co.uk/feed/': [item('Elec old', 200), item('Elec week', 150)],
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
    expect(titles('top', 'NEWS')).toEqual(['Lead', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Newest']);
  });

  it('leaves out Al Jazeera video clips and sport', () => {
    expect(titles('top', 'AJ')).toEqual(['World']);
  });

  it('tops up Liverpool from the Echo to three, BBC first', () => {
    expect(titles('bottom', 'LFC')).toEqual(['BBC LFC', 'Echo A', 'Echo B']);
  });

  it('keeps Electrical Times stories for seven days', () => {
    expect(titles('bottom', 'ELEC')).toEqual(['Elec week']);
  });

  it('takes the newest three items from the last 24 hours elsewhere', () => {
    expect(titles('bottom', 'AI')).toEqual(['AI B', 'AI C', 'AI A']);
  });
});
