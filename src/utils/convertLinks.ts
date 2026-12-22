const LINE_TERMINATOR = /[\n\r\u2028\u2029]/g;
const CLOSING_TAG = /<\/a>/gi;
const TAG_END = />/g;

/**
 * Builds a forward-only search over `html` for `pattern`.
 *
 * The returned function gives the index of the first match at or after
 * `from`, or `Infinity` when there is none. The last hit is remembered, so
 * as long as `from` never decreases the whole input is scanned at most once,
 * no matter how many times the function is called.
 */
function forwardFinder(
  html: string,
  pattern: RegExp
): (from: number) => number {
  const re = new RegExp(pattern.source, pattern.flags);
  let found = -1;

  return (from) => {
    if (found >= from) return found;
    re.lastIndex = from;
    const match = re.exec(html);
    found = match ? match.index : Infinity;
    return found;
  };
}

/**
 * Converts `<a href="url">text</a>` to `[text](url)`.
 *
 * Only anchors whose first attribute is a double-quoted `href` are converted,
 * and the whole anchor must sit on a single line; anything else is left
 * untouched for the caller to deal with.
 *
 * Runs in linear time. The previous single-regex implementation backtracked
 * catastrophically on input such as a long run of unclosed `<a href="`.
 *
 * @param {string} html - The input HTML string.
 * @returns {string} The HTML with links converted.
 *
 * @example
 * convertLinks('<a href="https://example.com">Link</a>');
 * // => '[Link](https://example.com)'
 */
export function convertLinks(html: string): string {
  if (!html) return '';

  const opening = /<a\s+href="/gi;
  const nextTagEnd = forwardFinder(html, TAG_END);
  const nextClosingTag = forwardFinder(html, CLOSING_TAG);
  const nextLineTerminator = forwardFinder(html, LINE_TERMINATOR);

  let output = '';
  let copiedUpTo = 0;
  let match: RegExpExecArray | null;

  while ((match = opening.exec(html)) !== null) {
    const hrefStart = opening.lastIndex;

    // If any of these is missing here it is missing for every later anchor
    // too, so there is nothing left to convert.
    const hrefEnd = html.indexOf('"', hrefStart);
    if (hrefEnd === -1) break;
    const tagEnd = nextTagEnd(hrefEnd + 1);
    if (tagEnd === Infinity) break;
    const closeStart = nextClosingTag(tagEnd + 1);
    if (closeStart === Infinity) break;

    // An anchor spanning several lines is not converted
    if (nextLineTerminator(hrefStart) < closeStart) continue;

    const href = html.slice(hrefStart, hrefEnd);
    const text = html.slice(tagEnd + 1, closeStart);
    const closeEnd = closeStart + '</a>'.length;

    output += html.slice(copiedUpTo, match.index) + `[${text}](${href})`;
    copiedUpTo = closeEnd;
    opening.lastIndex = closeEnd;
  }

  return output + html.slice(copiedUpTo);
}
