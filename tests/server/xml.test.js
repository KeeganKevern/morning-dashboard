import { describe, expect, it } from 'vitest';
import { tagText, xmlText } from '../../server/lib/xml.js';

describe('xmlText', () => {
  it('unwraps CDATA and removes tags', () => {
    expect(xmlText('<![CDATA[Hello <b>world</b>]]>')).toBe('Hello world');
  });

  it('decodes named and numeric entities', () => {
    expect(xmlText('Tom &amp; Jerry &quot;live&quot; &#39;now&#39; &#x2019; &#8217; &apos;x&apos; a&nbsp;b'))
      .toBe('Tom & Jerry "live" \'now\' \u2019 \u2019 \'x\' a b');
  });

  it('decodes "&amp;" last, so "&amp;lt;" becomes "&lt;" and not "<"', () => {
    expect(xmlText('&amp;lt;b&amp;gt;')).toBe('&lt;b&gt;');
  });

  it('keeps an escaped tag as text instead of stripping it', () => {
    expect(xmlText('Use &lt;b&gt; for bold')).toBe('Use <b> for bold');
  });

  it('collapses white space and trims', () => {
    expect(xmlText('  a \n\t b  ')).toBe('a b');
  });

  it('replaces each tag with the gap, which keeps paragraphs apart', () => {
    expect(xmlText('<p>One</p><p>Two</p>')).toBe('OneTwo');
    expect(xmlText('<p>One</p><p>Two</p>', ' ')).toBe('One Two');
  });
});

describe('tagText', () => {
  const xml = '<item><title>Rain &amp; wind</title><link href="x">https://example.test/</link></item>';

  it('reads the text inside a tag, decoded', () => {
    expect(tagText(xml, 'title')).toBe('Rain & wind');
  });

  it('allows attributes on the tag and returns "" when it is missing', () => {
    expect(tagText(xml, 'link')).toBe('https://example.test/');
    expect(tagText(xml, 'pubDate')).toBe('');
  });
});
