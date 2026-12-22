import { forwardFinder } from './forwardFinder';

const NON_CONTENT_TAGS = ['script', 'style', 'head', 'template', 'noscript'];

// Elements whose contents are not markup. When one of them is kept through
// `ignoreTags`, its contents are passed over untouched so that e.g. a `<!--`
// inside a kept script is not mistaken for an HTML comment.
const RAW_TEXT_TAGS = ['script', 'style'];

const COMMENT_START = '<!--';
const COMMENT_END = '-->';

/**
 * Removes everything whose text should never appear in plain-text output:
 *
 * - HTML comments (`<!-- ... -->`);
 * - `<script>`, `<style>`, `<head>`, `<template>` and `<noscript>` elements,
 *   including everything between their opening and closing tags.
 *
 * Comments are removed as they are met, so markup mentioned inside a comment
 * (e.g. `<!-- <script> -->`) is never treated as a real tag.
 *
 * Tags listed in `ignoreTags` are left intact, contents included. Comments
 * are always removed, except inside a kept `<script>` or `<style>`.
 *
 * An unclosed comment or non-content tag swallows everything to the end of
 * the input, matching how browsers treat e.g. an unterminated `<script>`.
 *
 * Runs in linear time.
 *
 * @param {string} html - The input HTML string.
 * @param {string[]} [ignoreTags] - List of tags to leave intact (default: `[]`).
 * @returns {string} The HTML with comments and non-content elements removed.
 *
 * @example
 * stripNonContent('<script>var a = 1;</script><p>Hi</p>');
 * // => '<p>Hi</p>'
 *
 * @example
 * stripNonContent('<p>Hi<!-- note --></p>');
 * // => '<p>Hi</p>'
 *
 * @example
 * stripNonContent('<style>.a{}</style>', ['style']);
 * // => '<style>.a{}</style>'
 */
export function stripNonContent(
  html: string,
  ignoreTags: string[] = []
): string {
  if (!html) return '';

  const ignored = new Set(ignoreTags.map((tag) => tag.toLowerCase()));
  const removable = new Set(
    NON_CONTENT_TAGS.filter((tag) => !ignored.has(tag))
  );
  const keptRawText = RAW_TEXT_TAGS.filter((tag) => ignored.has(tag));
  const tracked = [...removable, ...keptRawText];

  // Tag name must be followed by whitespace, "/" or ">" so that e.g.
  // <style-x> is not mistaken for <style>
  const trackedOpening = new RegExp(`<(${tracked.join('|')})(?=[\\s/>])`, 'iy');
  const nextTagEnd = forwardFinder(html, />/);
  const closingFinders = new Map(
    tracked.map((tag) => [
      tag,
      forwardFinder(html, new RegExp(`</${tag}\\s*>`, 'i')),
    ])
  );

  const ordinaryOpening = /<\/?[a-z]/iy;

  let output = '';
  let copiedUpTo = 0;
  let position = 0;
  // End of the ordinary (non-tracked) tag the scan is currently inside
  let openTagEnd = -1;

  while (position < html.length) {
    const tagStart = html.indexOf('<', position);
    if (tagStart === -1) break;

    if (html.startsWith(COMMENT_START, tagStart)) {
      // "<!--" inside a tag, e.g. in an attribute value, is not a comment
      if (tagStart < openTagEnd) {
        position = tagStart + 1;
        continue;
      }
      output += html.slice(copiedUpTo, tagStart);
      // Searching from the "--" of "<!--" makes "<!-->" and "<!--->" count
      // as complete (empty) comments, as they do in browsers
      const commentEnd = html.indexOf(COMMENT_END, tagStart + 2);
      if (commentEnd === -1) return output;
      position = copiedUpTo = commentEnd + COMMENT_END.length;
      continue;
    }

    trackedOpening.lastIndex = tagStart;
    const opening = trackedOpening.exec(html);
    if (!opening) {
      // Remember where an ordinary tag ends, so that a "<!--" inside it is
      // not taken for a comment
      ordinaryOpening.lastIndex = tagStart;
      if (tagStart > openTagEnd && ordinaryOpening.test(html)) {
        openTagEnd = nextTagEnd(tagStart + 1);
        // Without a ">" from here on nothing further can be removed
        if (openTagEnd === Infinity) break;
      }
      position = tagStart + 1;
      continue;
    }

    // Without a ">" from here on, no later tag can be complete either, and
    // no later comment can be closed
    const tagEnd = nextTagEnd(trackedOpening.lastIndex);
    if (tagEnd === Infinity) break;

    const tag = opening[1].toLowerCase();
    const closingStart = closingFinders.get(tag)!(tagEnd + 1);
    const closingEnd =
      closingStart === Infinity ? Infinity : nextTagEnd(closingStart) + 1;

    if (removable.has(tag)) {
      output += html.slice(copiedUpTo, tagStart);
      if (closingEnd === Infinity) return output;
      position = copiedUpTo = closingEnd;
    } else {
      // A kept raw-text element: skip its contents without touching them
      if (closingEnd === Infinity) break;
      position = closingEnd;
    }
  }

  return output + html.slice(copiedUpTo);
}
