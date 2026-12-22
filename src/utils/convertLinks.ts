import { forwardFinder } from './forwardFinder';

const CLOSING_TAG = '</a>';

/**
 * Converts `<a href="url">text</a>` to `[text](url)`.
 *
 * The `href` may sit anywhere among the tag's attributes and may be
 * double-quoted, single-quoted or unquoted. The opening tag may span several
 * lines, but the link text must sit on a single line. Anchors without an
 * `href`, or that are never closed, are left untouched for the caller to
 * deal with.
 *
 * Runs in linear time on anything but deliberately contrived nesting of
 * anchors inside attribute values.
 *
 * @param {string} html - The input HTML string.
 * @returns {string} The HTML with links converted.
 *
 * @example
 * convertLinks('<a href="https://example.com">Link</a>');
 * // => '[Link](https://example.com)'
 *
 * @example
 * convertLinks("<a class='c' href='/a'>Link</a>");
 * // => '[Link](/a)'
 */
export function convertLinks(html: string): string {
  if (!html) return '';

  // Tag name must be followed by whitespace, "/" or ">" so that e.g.
  // <abbr> is not mistaken for <a>
  const opening = /<a(?=[\s/>])/gi;
  const hrefAssignment = /\shref\s*=\s*/iy;
  const unquotedValue = /[^\s>]*/y;

  const nextTagEnd = forwardFinder(html, />/);
  const nextHref = forwardFinder(html, /\shref\s*=/i);
  const nextClosingTag = forwardFinder(html, /<\/a>/i);
  const nextLineTerminator = forwardFinder(html, /[\n\r\u2028\u2029]/);
  const lastQuote: Record<string, number> = {
    '"': html.lastIndexOf('"'),
    "'": html.lastIndexOf("'"),
  };

  let output = '';
  let copiedUpTo = 0;
  let match: RegExpExecArray | null;

  while ((match = opening.exec(html)) !== null) {
    const nameEnd = opening.lastIndex;

    // Without a ">" from here on, no later anchor can be complete either
    const firstTagEnd = nextTagEnd(nameEnd);
    if (firstTagEnd === Infinity) break;

    // The href must belong to this tag
    const hrefAt = nextHref(nameEnd);
    if (hrefAt > firstTagEnd) continue;

    hrefAssignment.lastIndex = hrefAt;
    hrefAssignment.test(html);
    const valueStart = hrefAssignment.lastIndex;
    const quote = html[valueStart];

    let hrefStart: number;
    let hrefEnd: number;
    let afterValue: number;
    if (quote === '"' || quote === "'") {
      hrefStart = valueStart + 1;
      // An unclosed quote: not a usable href
      if (hrefStart > lastQuote[quote]) continue;
      hrefEnd = html.indexOf(quote, hrefStart);
      afterValue = hrefEnd + 1;
    } else {
      unquotedValue.lastIndex = valueStart;
      unquotedValue.test(html);
      hrefStart = valueStart;
      hrefEnd = afterValue = unquotedValue.lastIndex;
      if (hrefEnd === hrefStart) continue;
    }

    // A quoted href may itself contain ">", so look for the tag end after it
    const tagEnd = nextTagEnd(afterValue);
    if (tagEnd === Infinity) continue;
    const closeStart = nextClosingTag(tagEnd + 1);
    if (closeStart === Infinity) continue;

    // Neither the href nor the link text may span several lines
    if (nextLineTerminator(hrefStart) < hrefEnd) continue;
    if (nextLineTerminator(tagEnd + 1) < closeStart) continue;

    const href = html.slice(hrefStart, hrefEnd);
    const text = html.slice(tagEnd + 1, closeStart);
    const closeEnd = closeStart + CLOSING_TAG.length;

    output += html.slice(copiedUpTo, match.index) + `[${text}](${href})`;
    copiedUpTo = closeEnd;
    opening.lastIndex = closeEnd;
  }

  return output + html.slice(copiedUpTo);
}
