import { forwardFinder } from './forwardFinder';

describe('forwardFinder', () => {
  test('returns the index of the first match at or after the start', () => {
    const next = forwardFinder('a,b,c', /,/);
    expect(next(0)).toBe(1);
    expect(next(1)).toBe(1);
    expect(next(2)).toBe(3);
  });

  test('returns Infinity when there is no further match', () => {
    const next = forwardFinder('a,b', /,/);
    expect(next(2)).toBe(Infinity);
    expect(next(3)).toBe(Infinity);
  });

  test('stays correct when the start index goes backwards', () => {
    const next = forwardFinder('a,b,c', /,/);
    expect(next(2)).toBe(3);
    expect(next(0)).toBe(1);
    expect(next(4)).toBe(Infinity);
    expect(next(2)).toBe(3);
  });

  test('keeps the flags of the pattern', () => {
    const next = forwardFinder('x</A>', /<\/a>/i);
    expect(next(0)).toBe(1);
  });

  test('does not modify the pattern passed in', () => {
    const pattern = /,/g;
    forwardFinder('a,b,c', pattern)(0);
    expect(pattern.lastIndex).toBe(0);
  });

  test('scans the text only once across many calls', () => {
    const text = 'a'.repeat(200_000) + ',';
    const next = forwardFinder(text, /,/);
    const start = Date.now();
    for (let from = 0; from < text.length; from++) next(from);
    expect(Date.now() - start).toBeLessThan(1000);
  });
});
