import { convertLinks } from './convertLinks';
import { textify } from '../index';

describe('convertLinks', () => {
  test('returns empty string for empty input', () => {
    expect(convertLinks('')).toBe('');
  });

  test('leaves text without links untouched', () => {
    expect(convertLinks('<p>No links here</p>')).toBe('<p>No links here</p>');
  });

  test('converts a link to markdown', () => {
    expect(convertLinks('<a href="https://example.com">Link</a>')).toBe(
      '[Link](https://example.com)'
    );
  });

  test('converts several links and keeps the text around them', () => {
    const html = 'See <a href="/a">A</a> and <a href="/b">B</a>.';
    expect(convertLinks(html)).toBe('See [A](/a) and [B](/b).');
  });

  test('ignores attributes after href', () => {
    const html = '<a href="/a" class="x" target="_blank">A</a>';
    expect(convertLinks(html)).toBe('[A](/a)');
  });

  test('matches tag and attribute names case-insensitively', () => {
    expect(convertLinks('<A HREF="/a">A</A>')).toBe('[A](/a)');
  });

  test('keeps inner markup as the link text', () => {
    expect(convertLinks('<a href="/a"><b>A</b></a>')).toBe('[<b>A</b>](/a)');
  });

  test('handles an empty href and empty text', () => {
    expect(convertLinks('<a href=""></a>')).toBe('[]()');
  });

  test('leaves anchors without a leading href untouched', () => {
    const html = '<a name="top">Top</a><a class="x" href="/a">A</a>';
    expect(convertLinks(html)).toBe(html);
  });

  test('leaves an unclosed anchor untouched', () => {
    const html = '<a href="/a">never closed';
    expect(convertLinks(html)).toBe(html);
  });

  test('leaves an anchor spanning several lines untouched', () => {
    const html = '<a href="/a">first\nsecond</a>';
    expect(convertLinks(html)).toBe(html);
  });

  test('still converts a single-line link after a multi-line one', () => {
    const html = '<a href="/a">first\nsecond</a> <a href="/b">B</a>';
    expect(convertLinks(html)).toBe('<a href="/a">first\nsecond</a> [B](/b)');
  });

  test('does not mistake other tags for anchors', () => {
    const html = '<abbr href="/a">A</abbr>';
    expect(convertLinks(html)).toBe(html);
  });

  describe('pathological input finishes quickly', () => {
    const cases: [string, string][] = [
      ['unclosed openers', '<a href="'.repeat(3_000)],
      ['openers with no tag end', '<a href="x" '.repeat(3_000)],
      ['openers with no closing tag', '<a href="x">'.repeat(3_000)],
      [
        'openers before a distant multi-line close',
        '<a href="x">'.repeat(3_000) + '\n</a>',
      ],
      [
        'openers before a distant multi-line tag end',
        '<a href="x" '.repeat(3_000) + '\n></a>',
      ],
    ];

    test.each(cases)('%s', (_name, html) => {
      const start = Date.now();
      expect(convertLinks(html)).toBe(html);
      expect(Date.now() - start).toBeLessThan(1000);
    });

    test('textify does not hang on a run of unclosed openers', () => {
      const start = Date.now();
      textify({ html: '<a href="'.repeat(3_000) });
      expect(Date.now() - start).toBeLessThan(2000);
    });
  });
});
