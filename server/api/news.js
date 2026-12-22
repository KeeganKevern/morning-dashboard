// Headlines for the two-line news ticker, from RSS and Atom feeds (no key).
// Top line: world and local news. Bottom line: interests. Each line takes a
// few recent items per feed and interleaves its categories.
import { DAY } from '../lib/ukTime.js';
import { tagText } from '../lib/xml.js';

const FEEDS = [
  // keepOrder: the BBC lists its lead stories first, so take those, not the newest
  { line: 'top', tag: 'NEWS', limit: 10, keepOrder: true, url: 'https://feeds.bbci.co.uk/news/rss.xml' },
  // Al Jazeera's one feed mixes in video clips and sport, which are left out
  { line: 'top', tag: 'AJ', limit: 4, skip: /\/(video|sports)\//, url: 'https://www.aljazeera.com/xml/rss/all.xml' },
  { line: 'top', tag: 'YORK', limit: 4, url: 'https://feeds.bbci.co.uk/news/england/york_and_north_yorkshire/rss.xml' },
  { line: 'top', tag: 'PRESS', limit: 3, url: 'https://www.yorkpress.co.uk/news/rss/' },
  { line: 'bottom', tag: 'LFC', limit: 3, url: 'https://feeds.bbci.co.uk/sport/football/teams/liverpool/rss.xml' },
  // The BBC's Liverpool feed can go a day with nothing, so the Echo fills the places it leaves
  { line: 'bottom', tag: 'LFC', limit: 3, topUp: true, url: 'https://www.liverpoolecho.co.uk/all-about/liverpool-fc?service=rss' },
  { line: 'bottom', tag: 'PL', limit: 4, url: 'https://feeds.bbci.co.uk/sport/football/premier-league/rss.xml' },
  { line: 'bottom', tag: 'BIZ', limit: 3, url: 'https://feeds.bbci.co.uk/news/business/rss.xml' },
  { line: 'bottom', tag: 'RAIL', limit: 2, url: 'https://www.railtechnologymagazine.com/rss.xml' },
  // Current± and Electrical Review have no RSS feed; these are the nearest equivalents
  { line: 'bottom', tag: 'ELEC', limit: 3, url: 'https://www.energylivenews.com/feed/' },
  // Electrical Times can go days without posting, so it gets a longer window
  { line: 'bottom', tag: 'ELEC', limit: 3, maxAge: 7 * DAY, url: 'https://www.electricaltimes.co.uk/feed/' },
  { line: 'bottom', tag: 'AI', limit: 3, url: 'https://the-decoder.com/feed/' },
  { line: 'bottom', tag: 'AI', limit: 3, url: 'https://www.theverge.com/rss/ai-artificial-intelligence/index.xml' }
];

const MAX_AGE_MS = DAY;
const CACHE_MS = 5 * 60 * 1000;

// --- A small RSS/Atom reader: titles, links and dates are all we need ---

const parseFeed = xml => {
  const blocks = xml.match(/<(item|entry)\b[\s\S]*?<\/\1>/gi) || [];
  return blocks.map(b => {
    const link = tagText(b, 'link') || (b.match(/<link\b[^>]*href="([^"]+)"/i)?.[1] ?? '');
    const date = new Date(tagText(b, 'pubDate') || tagText(b, 'published') || tagText(b, 'updated') || tagText(b, 'dc:date'));
    return { title: tagText(b, 'title'), link, published: date };
  }).filter(i => i.title && !Number.isNaN(i.published.getTime()));
};

const fetchFeed = async feed => {
  const xml = await $fetch(feed.url, {
    responseType: 'text',
    headers: { 'User-Agent': 'Mozilla/5.0 (morning-dashboard)' },
    timeout: 10000,
    retry: 0
  });
  const cutoff = Date.now() - (feed.maxAge ?? MAX_AGE_MS);
  const recent = parseFeed(xml)
    .filter(i => i.published.getTime() >= cutoff && !feed.skip?.test(i.link));
  if (!feed.keepOrder) recent.sort((a, b) => b.published - a.published);
  // The BBC front page can list a story twice, which would waste a place
  const unique = new Map(recent.map(i => [i.title.toLowerCase(), i]));
  return [...unique.values()]
    .map(i => ({ tag: feed.tag, title: i.title, url: i.link, published: i.published.toISOString() }));
};

// Take one item from each category in turn so no topic dominates a line
const interleave = items => {
  const byTag = new Map();
  for (const item of items) {
    if (!byTag.has(item.tag)) byTag.set(item.tag, []);
    byTag.get(item.tag).push(item);
  }
  const queues = [...byTag.values()];
  const out = [];
  while (queues.some(q => q.length)) {
    for (const q of queues) if (q.length) out.push(q.shift());
  }
  return out;
};

let cache = null; // { data, at }

export default async () => {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.data;

  const results = await Promise.allSettled(FEEDS.map(fetchFeed));
  results.forEach((r, i) => {
    if (r.status === 'rejected') console.error(`News feed failed (${FEEDS[i].url}):`, r.reason?.message ?? r.reason);
  });

  // A story can appear in more than one feed (e.g. Liverpool and Premier League)
  const seen = new Set();
  const all = [];
  results.forEach((r, i) => {
    if (r.status !== 'fulfilled') return;
    const { line, tag, limit, topUp } = FEEDS[i];
    let room = topUp ? limit - all.filter(item => item.tag === tag).length : limit;
    for (const item of r.value) {
      const key = item.title.toLowerCase();
      if (room <= 0 || seen.has(key)) continue;
      seen.add(key);
      all.push({ ...item, line });
      room--;
    }
  });

  if (!all.length) {
    if (cache) return cache.data; // keep the last headlines rather than none
    throw createError({ statusCode: 502, message: 'No news feeds could be read' });
  }

  const strip = ({ line, ...item }) => item;
  const data = {
    top: interleave(all.filter(i => i.line === 'top')).map(strip),
    bottom: interleave(all.filter(i => i.line === 'bottom')).map(strip),
    updated: new Date().toISOString()
  };
  cache = { data, at: Date.now() };
  return data;
};
