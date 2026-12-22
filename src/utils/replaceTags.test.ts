import { replaceTags } from './replaceTags';
import { textify } from '../index';

describe('replaceTags', () => {
  test('replaces tags with a string', () => {
    expect(replaceTags('<p>Hi <b>there</b></p>', /<[^>]+>/g, '')).toBe(
      'Hi there'
    );
  });

  test('replaces tags with a callback', () => {
    const result = replaceTags(
      '<p>Hi <b>there</b></p>',
      /<\/?([a-z0-9]+)[^>]*>/gi,
      (match, tag) => (tag === 'b' ? match : '')
    );
    expect(result).toBe('Hi <b>there</b>');
  });

  test('keeps text after the last tag', () => {
    expect(replaceTags('<p>Hi</p> tail', /<[^>]+>/g, '')).toBe('Hi tail');
  });

  test('keeps an unclosed tag at the end, as String.replace does', () => {
    const html = '<p>Hi</p><a href="x';
    expect(replaceTags(html, /<[^>]+>/g, '')).toBe(
      html.replace(/<[^>]+>/g, '')
    );
  });

  test('returns input without any tag end unchanged', () => {
    expect(replaceTags('a < b', /<[^>]+>/g, '')).toBe('a < b');
    expect(replaceTags('', /<[^>]+>/g, '')).toBe('');
  });

  describe('pathological input finishes quickly', () => {
    const html = '<a href="'.repeat(50_000);

    test('replaceTags on a run of unclosed tags', () => {
      const start = Date.now();
      expect(replaceTags(html, /<[^>]+>/g, '')).toBe(html);
      expect(Date.now() - start).toBeLessThan(1000);
    });

    test.each([
      ['default options', {}],
      ['preserveFormatting off', { preserveFormatting: false }],
      ['with ignoreTags', { ignoreTags: ['mark'] }],
      [
        'preserveFormatting off with ignoreTags',
        { preserveFormatting: false, ignoreTags: ['mark'] },
      ],
    ])('textify with %s', (_name, options) => {
      const start = Date.now();
      textify({ html, ...options });
      expect(Date.now() - start).toBeLessThan(1000);
    });
  });
});
