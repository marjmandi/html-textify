/**
 * Builds a forward-only search over `text` for `pattern`.
 *
 * The returned function gives the index of the first match at or after
 * `from`, or `Infinity` when there is none. The last hit is remembered, so
 * as long as `from` never decreases the whole input is scanned at most once,
 * no matter how many times the function is called.
 *
 * @param {string} text - The text to search.
 * @param {RegExp} pattern - The pattern to look for; its flags are kept and
 *   the global flag is added.
 * @returns {Function} A function mapping a start index to the next match index.
 *
 * @example
 * const nextComma = forwardFinder('a,b,c', /,/);
 * nextComma(0); // => 1
 * nextComma(2); // => 3
 * nextComma(4); // => Infinity
 */
export function forwardFinder(
  text: string,
  pattern: RegExp
): (from: number) => number {
  const flags = pattern.flags.includes('g')
    ? pattern.flags
    : pattern.flags + 'g';
  const re = new RegExp(pattern.source, flags);
  let found = -1;

  return (from) => {
    if (found >= from) return found;
    re.lastIndex = from;
    const match = re.exec(text);
    found = match ? match.index : Infinity;
    return found;
  };
}
