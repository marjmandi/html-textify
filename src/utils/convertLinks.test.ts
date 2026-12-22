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

  test('finds the href after other attributes', () => {
    const html = '<a class="x" id="y" href="/a">A</a>';
    expect(convertLinks(html)).toBe('[A](/a)');
  });

  test('accepts a single-quoted href', () => {
    expect(convertLinks("<a href='/a'>A</a>")).toBe('[A](/a)');
    expect(convertLinks("<a class='x' href='/a' id='y'>A</a>")).toBe('[A](/a)');
  });

  test('accepts an unquoted href', () => {
    expect(convertLinks('<a href=/a>A</a>')).toBe('[A](/a)');
    expect(convertLinks('<a href=/a class=x>A</a>')).toBe('[A](/a)');
  });

  test('accepts whitespace around the equals sign', () => {
    expect(convertLinks('<a href = "/a">A</a>')).toBe('[A](/a)');
  });

  test('accepts an opening tag spread over several lines', () => {
    const html = '<a\n  class="x"\n  href="/a"\n  target="_blank"\n>A</a>';
    expect(convertLinks(html)).toBe('[A](/a)');
  });

  test('keeps a quote of the other kind inside the href', () => {
    expect(convertLinks('<a href="/a?q=it\'s">A</a>')).toBe("[A](/a?q=it's)");
  });

  test('keeps a ">" inside a quoted href', () => {
    expect(convertLinks('<a href="/a>b">A</a>')).toBe('[A](/a>b)');
  });

  test('does not take attributes ending in "href" for the href', () => {
    const html = '<a data-href="/x">A</a>';
    expect(convertLinks(html)).toBe(html);
  });

  test('leaves anchors without an href untouched', () => {
    const html = '<a name="top">Top</a><a>Bare</a>';
    expect(convertLinks(html)).toBe(html);
  });

  test('does not borrow the href of a later anchor', () => {
    const html = '<a name="top">Top</a> <a href="/a">A</a>';
    expect(convertLinks(html)).toBe('<a name="top">Top</a> [A](/a)');
  });

  test('leaves an anchor with an empty unquoted or unclosed href untouched', () => {
    expect(convertLinks('<a href=>A</a>')).toBe('<a href=>A</a>');
    expect(convertLinks('<a href="/a>A</a>')).toBe('<a href="/a>A</a>');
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
        'openers before a distant unclosed quote',
        '<a href=\'x" '.repeat(3_000),
      ],
      [
        'openers with no href before a distant tag end',
        '<a x '.repeat(3_000) + '>',
      ],
      ['anchors without href', '<a name="x">t</a>'.repeat(3_000)],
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
