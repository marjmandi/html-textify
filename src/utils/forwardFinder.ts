/**
 * Builds a search over `text` for `pattern` that remembers its last hit.
 *
 * The returned function gives the index of the first match at or after
 * `from`, or `Infinity` when there is none. It is correct for any sequence
 * of calls; when `from` never decreases the whole input is scanned at most
 * once, no matter how many times the function is called.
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
  // The last answer holds for every start between searchedFrom and found
  let searchedFrom = Infinity;
  let found = -1;

  return (from) => {
    if (from >= searchedFrom && from <= found) return found;
    re.lastIndex = from;
    const match = re.exec(text);
    searchedFrom = from;
    found = match ? match.index : Infinity;
    return found;
  };
}
