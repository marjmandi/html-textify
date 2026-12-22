type TagReplacer = (match: string, ...groups: string[]) => string;

/**
 * Runs a tag-matching `pattern` over `html`, like `String.prototype.replace`,
 * but in linear time.
 *
 * Tag patterns such as `/<[^>]+>/g` rescan to the end of the input from every
 * `<` that has no `>` after it, which is quadratic on input like a long run
 * of unclosed `<a href="`. No tag can end after the last `>`, so the pattern
 * is only applied up to that point and the rest is passed through unchanged.
 *
 * @param {string} html - The input HTML string.
 * @param {RegExp} pattern - A global pattern whose matches all end with `>`.
 * @param {string | Function} replacement - Replacement string or callback.
 * @returns {string} The HTML with matching tags replaced.
 *
 * @example
 * replaceTags('<p>Hi</p>', /<[^>]+>/g, '');
 * // => 'Hi'
 */
export function replaceTags(
  html: string,
  pattern: RegExp,
  replacement: string | TagReplacer
): string {
  const end = html.lastIndexOf('>') + 1;
  const head = html.slice(0, end);
  // The cast only picks an overload; both forms are valid at runtime
  const replaced = head.replace(pattern, replacement as string);

  return replaced + html.slice(end);
}
