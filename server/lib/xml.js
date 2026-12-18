// Turning the markup in feeds and Confluence pages into plain text. One decoder
// for the news, warnings and projects routes, so a fix lands in all three.

// Plain text from a piece of XML or HTML: CDATA unwrapped, tags removed (each
// replaced by `gap`, so a space keeps neighbouring paragraphs apart), entities
// decoded, runs of white space collapsed. Entities are decoded after the tags
// are stripped, so an escaped "&lt;b&gt;" stays as text, and "&amp;" goes last
// so "&amp;lt;" becomes "&lt;" and not "<".
export const xmlText = (s, gap = '') => s
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/<[^>]+>/g, gap)
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
  .replace(/&quot;/g, '"').replace(/&apos;/g, "'")
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
  .replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ')
  .trim();

// The text inside the first <name>...</name> (or <name attr="...">...</name>), or ''
export const tagText = (xml, name) => {
  const m = xml.match(new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`, 'i'));
  return m ? xmlText(m[1]) : '';
};
