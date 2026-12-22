import { stripNonContent } from './stripNonContent';

describe('stripNonContent', () => {
  test('removes script tags with their content', () => {
    const html = '<script>var a = 1;</script><p>Hi</p>';
    expect(stripNonContent(html)).toBe('<p>Hi</p>');
  });

  test('removes style tags with their content', () => {
    const html = '<style>.a{color:red}</style><p>Hi</p>';
    expect(stripNonContent(html)).toBe('<p>Hi</p>');
  });

  test('removes head, template and noscript with their content', () => {
    const html =
      '<head><title>Page</title></head><template><li>x</li></template><noscript>Enable JS</noscript><p>Body</p>';
    expect(stripNonContent(html)).toBe('<p>Body</p>');
  });

  test('removes multiple blocks of the same tag', () => {
    const html = '<script>a</script><p>Hi</p><script>b</script>';
    expect(stripNonContent(html)).toBe('<p>Hi</p>');
  });

  test('handles attributes on the opening tag', () => {
    const html =
      '<script type="text/javascript" defer>var a;</script><p>Hi</p>';
    expect(stripNonContent(html)).toBe('<p>Hi</p>');
  });

  test('matches tags case-insensitively', () => {
    const html = '<SCRIPT>var a;</SCRIPT><p>Hi</p>';
    expect(stripNonContent(html)).toBe('<p>Hi</p>');
  });

  test('handles multi-line content', () => {
    const html = '<style>\n.a {\n  color: red;\n}\n</style><p>Hi</p>';
    expect(stripNonContent(html)).toBe('<p>Hi</p>');
  });

  test('keeps elements listed in ignoreTags', () => {
    const html = '<style>.a{}</style><script>var a;</script>';
    expect(stripNonContent(html, ['style'])).toBe('<style>.a{}</style>');
  });

  test('matches ignoreTags case-insensitively', () => {
    const html = '<style>.a{}</style>';
    expect(stripNonContent(html, ['STYLE'])).toBe('<style>.a{}</style>');
  });

  test('strips an unclosed script to the end of input', () => {
    const html = '<p>Hi</p><script>var a = 1; // truncated email';
    expect(stripNonContent(html)).toBe('<p>Hi</p>');
  });

  test('handles whitespace inside the closing tag', () => {
    const html = '<script>var a;</script ><p>Hi</p>';
    expect(stripNonContent(html)).toBe('<p>Hi</p>');
  });

  test('handles newlines inside the opening tag', () => {
    const html = '<script\n  type="module">var a;</script><p>Hi</p>';
    expect(stripNonContent(html)).toBe('<p>Hi</p>');
  });

  test('matches opening and closing tags with different casing', () => {
    const html = '<script>var a;</SCRIPT><p>Hi</p>';
    expect(stripNonContent(html)).toBe('<p>Hi</p>');
  });

  test('removes non-content elements nested inside each other', () => {
    const html = '<noscript><style>.a{}</style></noscript><p>Hi</p>';
    expect(stripNonContent(html)).toBe('<p>Hi</p>');
  });

  test('removes empty elements', () => {
    const html = '<script></script><p>Hi</p>';
    expect(stripNonContent(html)).toBe('<p>Hi</p>');
  });

  test('does not match tags that merely start with a non-content name', () => {
    const html = '<style-x>a</style-x><scriptx>b</scriptx>';
    expect(stripNonContent(html)).toBe(html);
  });

  test('returns input unchanged when all tags are ignored', () => {
    const html = '<script>a</script><style>b</style>';
    expect(
      stripNonContent(html, ['script', 'style', 'head', 'template', 'noscript'])
    ).toBe(html);
  });

  test('returns empty string for empty input', () => {
    expect(stripNonContent('')).toBe('');
  });

  test('leaves html without non-content tags untouched', () => {
    const html = '<p>Hello <b>World</b></p>';
    expect(stripNonContent(html)).toBe(html);
  });

  test('an unclosed tag swallows later closed non-content blocks too', () => {
    const html = '<p>Hi</p><script>a<style>.b{}</style><p>c</p>';
    expect(stripNonContent(html)).toBe('<p>Hi</p>');
  });

  test('an opener whose own tag end lies inside a later tag is unclosed', () => {
    // "<script <style>" is a single script opening tag with no closing tag
    const html = '<p>Hi</p><script <style>.a{}</style><p>c</p>';
    expect(stripNonContent(html)).toBe('<p>Hi</p>');
  });

  test('leaves a non-content tag name without a tag end untouched', () => {
    const html = '<p>Hi</p><script src="a.js"';
    expect(stripNonContent(html)).toBe(html);
  });

  describe('comments', () => {
    test('removes a comment', () => {
      expect(stripNonContent('<p>Hi<!-- note --></p>')).toBe('<p>Hi</p>');
    });

    test('removes several comments', () => {
      expect(stripNonContent('a<!-- 1 -->b<!-- 2 -->c')).toBe('abc');
    });

    test('removes a comment containing ">"', () => {
      const html = '<p>Hi<!-- secret > comment --></p>';
      expect(stripNonContent(html)).toBe('<p>Hi</p>');
    });

    test('removes a multi-line comment', () => {
      const html = '<p>a</p><!--\n line\n--><p>b</p>';
      expect(stripNonContent(html)).toBe('<p>a</p><p>b</p>');
    });

    test('does not treat a tag mentioned in a comment as a real tag', () => {
      const html = '<p>Hi<!-- <script> --> there</p><p>more</p>';
      expect(stripNonContent(html)).toBe('<p>Hi there</p><p>more</p>');
    });

    test('still removes real non-content tags after such a comment', () => {
      const html = '<!-- <style> --><p>a</p><style>.x{}</style><p>b</p>';
      expect(stripNonContent(html)).toBe('<p>a</p><p>b</p>');
    });

    test('removes conditional comments with their content', () => {
      const html = '<!--[if mso]><p>Outlook</p><![endif]--><p>Body</p>';
      expect(stripNonContent(html)).toBe('<p>Body</p>');
    });

    test('treats "<!-->" and "<!--->" as complete comments', () => {
      expect(stripNonContent('a<!-->b<!--->c<!---->d')).toBe('abcd');
    });

    test('strips an unclosed comment to the end of input', () => {
      const html = '<p>Hi</p><!-- never closed <p>x</p>';
      expect(stripNonContent(html)).toBe('<p>Hi</p>');
    });

    test('ignores a comment opener inside a removed script', () => {
      const html = '<script>if (a <!-- b) {}</script><p>Hi</p>';
      expect(stripNonContent(html)).toBe('<p>Hi</p>');
    });

    test('removes comments even when every tag is ignored', () => {
      const all = ['script', 'style', 'head', 'template', 'noscript'];
      expect(stripNonContent('<p>Hi<!-- note --></p>', all)).toBe('<p>Hi</p>');
    });

    test('does not treat "<!--" inside a tag as a comment', () => {
      const html = '<p title="a <!-- b">visible</p><p>more</p>';
      expect(stripNonContent(html)).toBe(html);
    });

    test('still removes a real comment after such a tag', () => {
      const html = '<p title="a <!-- b">visible<!-- c --></p>';
      expect(stripNonContent(html)).toBe('<p title="a <!-- b">visible</p>');
    });

    test('handles downlevel-revealed conditional comments', () => {
      const html = '<!--[if !mso]><!-->content<!--<![endif]-->';
      expect(stripNonContent(html)).toBe('content');
    });

    test('leaves doctype declarations alone', () => {
      const html = '<!DOCTYPE html><p>Hi</p>';
      expect(stripNonContent(html)).toBe(html);
    });
  });

  describe('kept script and style contents', () => {
    test('are not searched for comments', () => {
      const html = '<script>var s = "<!--";</script><p>Hi<!-- c --></p>';
      expect(stripNonContent(html, ['script'])).toBe(
        '<script>var s = "<!--";</script><p>Hi</p>'
      );
    });

    test('are not searched for other non-content tags', () => {
      const html = '<script>var s = "<style>";</script><p>Hi</p>';
      expect(stripNonContent(html, ['script'])).toBe(html);
    });

    test('other non-content tags are still removed around them', () => {
      const html = '<style>.a{}</style><script>a</script><style>.b{}</style>';
      expect(stripNonContent(html, ['script'])).toBe('<script>a</script>');
    });
  });

  describe('pathological input finishes quickly', () => {
    const cases: [string, string, string][] = [
      // Nothing here is a complete tag, so nothing is removed
      [
        'openers with no tag end',
        '<script '.repeat(50_000),
        '<script '.repeat(50_000),
      ],
      ['unclosed openers', '<script>'.repeat(50_000), ''],
      ['unclosed comment openers', 'a' + '<!--'.repeat(50_000), 'a'],
      ['unclosed comments with dashes', 'a' + '<!-- -'.repeat(50_000), 'a'],
      [
        'closing tags with no tag end',
        'a<script>' + '</script '.repeat(50_000),
        'a',
      ],
      [
        'closing tags of another element',
        'a<style>' + '</script>'.repeat(50_000),
        'a',
      ],
      ['many closed blocks', '<script>x</script >'.repeat(50_000), ''],
      ['many comments', '<!---->x'.repeat(50_000), 'x'.repeat(50_000)],
    ];

    test.each(cases)('%s', (_name, html, expected) => {
      const start = Date.now();
      expect(stripNonContent(html)).toBe(expected);
      expect(Date.now() - start).toBeLessThan(1000);
    });

    test('kept unclosed script openers', () => {
      const html = '<script>'.repeat(50_000);
      const start = Date.now();
      expect(stripNonContent(html, ['script'])).toBe(html);
      expect(Date.now() - start).toBeLessThan(1000);
    });
  });
});
