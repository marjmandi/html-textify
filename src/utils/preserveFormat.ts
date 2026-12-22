import { convertLinks } from './convertLinks';
import { replaceTags } from './replaceTags';

// In every pattern below a tag name is followed by `(?=[\s/>])[^>]*`: the
// lookahead stops e.g. `<b` from matching `<br>` or `<body>`, and `[^>]*`
// accepts any attributes. The tag itself may span several lines, but most
// patterns still need the content between the tags to sit on one line, and a
// multi-line tag nested in that content counts as a line break.
//
// The patterns are run through `replaceTags` because all their matches end
// in ">", which keeps a long run of unclosed openers (`<b <b <b ...`) cheap.
const BR = /<br(?=[\s/>])[^>]*>/gi;
const LIST_ITEM = /<li(?=[\s/>])[^>]*>(.*?)<\/li>/gi;

/**
 * Wraps `content` in a markdown emphasis `marker`. Empty elements, such as
 * the icon placeholder `<i class="icon"></i>`, produce no markers at all.
 */
function emphasize(content: string, marker: string): string {
  return content === '' ? '' : `${marker}${content}${marker}`;
}

interface PreserveFormatOptions {
  html: string;
  ignoreTags?: string[];
}

/**
 * Converts HTML to a more readable plain-text format while optionally preserving certain tags.
 * - Converts headings and paragraphs to double newlines.
 * - Converts `<br>` to newline.
 * - Wraps bold (`<b>`, `<strong>`) in `**`.
 * - Wraps italic (`<i>`, `<em>`) in `*`.
 * - Converts links `<a href="...">text</a>` to `[text](url)`.
 * - Formats lists (`<ol>`, `<ul>`) and list items.
 * - Formats blockquotes (`<blockquote>`) with `> ` prefix.
 * - Converts tables to tab-delimited rows.
 * - Decodes common HTML entities.
 * - Collapses multiple newlines to a maximum of two.
 *
 * @param {Object} options - Options for preserving format.
 * @param {string} options.html - The input HTML string to format.
 * @param {string[]} [options.ignoreTags] - List of tags to leave intact (default: `[]`).
 * @returns {string} The formatted plain-text representation of the HTML.
 *
 * @example
 * preserveFormat({ html: '<p>Hello <b>world</b></p>' });
 * // => 'Hello **world**'
 *
 * Tags may carry attributes: `<b class="x">`, `<ul id="list">`,
 * `<a class="c" href='...'>` are handled like their bare forms.
 *
 * @example
 * preserveFormat({ html: '<ul><li>One</li><li>Two</li></ul>' });
 * // => '- One\n- Two'
 *
 * @example
 * preserveFormat({ html: '<a href="https://example.com">Link</a>', ignoreTags: ['a'] });
 * // => '<a href="https://example.com">Link</a>'
 */
export function preserveFormat({
  html,
  ignoreTags = [],
}: PreserveFormatOptions): string {
  if (!html) return '';

  // Normalize spaces between tags
  html = html.replace(/>\s+</g, '><');

  // Convert <br> to newline
  html = !ignoreTags.includes('br') ? replaceTags(html, BR, '\n') : html;

  // Headings and paragraphs -> double newline
  html = html.replace(/<\/(h[1-6]|p)>/gi, (match, tag) =>
    ignoreTags.includes(tag.toLowerCase()) ? match : '\n\n'
  );

  // Bold
  html = replaceTags(
    html,
    /<(b|strong)(?=[\s/>])[^>]*>(.*?)<\/\1>/gi,
    (match, tag, content: string) =>
      ignoreTags.includes(tag.toLowerCase()) ? match : emphasize(content, '**')
  );

  // Italic
  html = replaceTags(
    html,
    /<(i|em)(?=[\s/>])[^>]*>(.*?)<\/\1>/gi,
    (match, tag, content: string) =>
      ignoreTags.includes(tag.toLowerCase()) ? match : emphasize(content, '*')
  );

  // Links
  html = !ignoreTags.includes('a') ? convertLinks(html) : html;

  // Ordered lists
  html = replaceTags(
    html,
    /<ol(?=[\s/>])[^>]*>(.*?)<\/ol>/gis,
    (match, content: string) => {
      if (ignoreTags.includes('ol')) return match; // leave <ol> as-is
      let counter = 0;
      return content.replace(LIST_ITEM, (liMatch, liContent: string) =>
        ignoreTags.includes('li') ? liMatch : `${++counter}. ${liContent}\n`
      );
    }
  );

  // Unordered lists
  html = replaceTags(
    html,
    /<ul(?=[\s/>])[^>]*>(.*?)<\/ul>/gis,
    (match, content: string) => {
      if (ignoreTags.includes('ul')) return match; // keep whole <ul> block
      return content.replace(LIST_ITEM, (liMatch, liContent: string) =>
        ignoreTags.includes('li') ? liMatch : `- ${liContent}\n`
      );
    }
  );

  // Blockquotes
  html = !ignoreTags.includes('blockquote')
    ? replaceTags(
        html,
        /<blockquote(?=[\s/>])[^>]*>(.*?)<\/blockquote>/gis,
        (_m, content: string) =>
          replaceTags(content, BR, '\n')
            .trim()
            .split('\n')
            .map((line) => `> ${line.trim()}`)
            .join('\n')
      )
    : html;

  // Tables
  html = replaceTags(
    html,
    /<table(?=[\s/>])[^>]*>(.*?)<\/table>/gis,
    (match, tableContent: string) => {
      if (ignoreTags.includes('table')) return match; // keep whole table
      return tableContent
        .replace(
          /<tr(?=[\s/>])[^>]*>(.*?)<\/tr>/gi,
          (trMatch, rowContent: string) => {
            if (ignoreTags.includes('tr')) return trMatch;
            return (
              rowContent
                .replace(
                  /<t[dh](?=[\s/>])[^>]*>(.*?)<\/t[dh]>/gi,
                  (cellMatch, cellContent: string) =>
                    ignoreTags.includes('td') || ignoreTags.includes('th')
                      ? cellMatch
                      : `${cellContent}\t`
                )
                .trim()
                .replace(/\t$/, '') + '\n'
            );
          }
        )
        .trim();
    }
  );

  // Remove all remaining tags
  if (ignoreTags.length === 0) {
    html = replaceTags(html, /<[^>]+>/g, '');
  } else {
    html = replaceTags(html, /<\/?([a-z0-9]+)[^>]*>/gi, (match, tag: string) =>
      ignoreTags.includes(tag.toLowerCase()) ? match : ''
    );
  }

  // Decode common HTML entities
  html = html
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>');

  // Collapse multiple newlines to max two
  html = html.replace(/\n{3,}/g, '\n\n').trim();

  return html;
}
