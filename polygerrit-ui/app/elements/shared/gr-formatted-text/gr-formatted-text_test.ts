/**
 * @license
 * Copyright 2022 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import * as sinon from 'sinon';
import '../../../test/common-test-setup';
import {assert, fixture, html} from '@open-wc/testing';
import {changeModelToken} from '../../../models/change/change-model';
import {
  ConfigModel,
  configModelToken,
} from '../../../models/config/config-model';
import {wrapInProvider} from '../../../models/di-provider-element';
import {getAppContext} from '../../../services/app-context';
import './gr-formatted-text';
import {GrFormattedText, normalizeImageAllowlist} from './gr-formatted-text';
import {
  createChangeConfig,
  createComment,
  createConfig,
  createServerInfo,
} from '../../../test/test-data-generators';
import {
  query,
  queryAndAssert,
  waitUntilObserved,
} from '../../../test/test-utils';
import {CommentLinks, EmailAddress} from '../../../api/rest-api';
import {testResolver} from '../../../test/common-test-setup';
import {GrAccountChip} from '../gr-account-chip/gr-account-chip';
import {
  CommentModel,
  commentModelToken,
} from '../gr-comment-model/gr-comment-model';

suite('gr-formatted-text tests', () => {
  let element: GrFormattedText;
  let configModel: ConfigModel;

  async function setCommentLinks(commentlinks: CommentLinks) {
    configModel.updateRepoConfig({...createConfig(), commentlinks});
    await waitUntilObserved(
      configModel.repoCommentLinks$,
      links => links === commentlinks
    );
  }

  async function enableImageRendering(origins: string[] = []) {
    configModel.updateServerConfig({
      ...createServerInfo(),
      change: {
        ...createChangeConfig(),
        allow_markdown_images_in_comments: true,
        additional_allowed_image_urls: origins,
      },
    });
    await waitUntilObserved(
      configModel.allowMarkdownImagesInComments$,
      allow => allow
    );
  }

  setup(async () => {
    configModel = new ConfigModel(
      testResolver(changeModelToken),
      getAppContext().restApiService
    );
    const commentModel = new CommentModel(getAppContext().restApiService);
    commentModel.updateState({
      comment: createComment(),
    });
    await setCommentLinks({
      customLinkRewrite: {
        match: '(LinkRewriteMe)',
        link: 'http://google.com/$1',
      },
      complexLinkRewrite: {
        match: '(^|\\s)A Link (\\d+)($|\\s)',
        link: '/page?id=$2',
        text: 'Link $2',
        prefix: '$1A ',
        suffix: '$3',
      },
    });
    self.CANONICAL_PATH = '';
    element = (
      await fixture(
        wrapInProvider(
          wrapInProvider(
            html`<gr-formatted-text></gr-formatted-text>`,
            configModelToken,
            configModel
          ),
          commentModelToken,
          commentModel
        )
      )
    ).querySelector('gr-formatted-text')!;
  });

  suite('as plaintext', () => {
    setup(async () => {
      element.markdown = false;
      await element.updateComplete;
    });

    test('does not apply rewrites within links', async () => {
      element.content = 'http://google.com/LinkRewriteMe';
      await element.updateComplete;

      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <gr-endpoint-decorator name="formatted-text-endpoint">
            <pre class="plaintext">
            <a
              href="http://google.com/LinkRewriteMe"
              rel="noopener noreferrer"
              target="_blank"
            >
            http://google.com/LinkRewriteMe
            </a>
          </pre>
          </gr-endpoint-decorator>
        `
      );
    });

    test('does not apply rewrites on rewritten text', async () => {
      await setCommentLinks({
        capitalizeFoo: {
          match: 'foo',
          prefix: 'FOO',
          link: 'a.b.c',
        },
        lowercaseFoo: {
          match: 'FOO',
          prefix: 'foo',
          link: 'c.d.e',
        },
      });
      element.content = 'foo';
      await element.updateComplete;

      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <gr-endpoint-decorator name="formatted-text-endpoint">
            <pre class="plaintext">
          FOO<a href="a.b.c">foo</a>
        </pre>
          </gr-endpoint-decorator>
        `
      );
    });

    test('supports overlapping rewrites', async () => {
      await setCommentLinks({
        bracketNum: {
          match: '(Start:) ([0-9]+)',
          prefix: '$1 ',
          link: 'bug/$2',
          text: 'bug/$2',
        },
        bracketNum2: {
          match: '(Start: [0-9]+) ([0-9]+)',
          prefix: '$1 ',
          link: 'bug/$2',
          text: 'bug/$2',
        },
      });
      element.content = 'Start: 123 456';
      await element.updateComplete;

      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <gr-endpoint-decorator name="formatted-text-endpoint">
            <pre class="plaintext">
            Start:
            <a href="bug/123">
              bug/123
            </a>
            <a href="bug/456">
              bug/456
            </a>
          </pre>
          </gr-endpoint-decorator>
        `
      );
    });

    test('renders text with links and rewrites', async () => {
      element.content = `
        text with plain link: http://google.com
        text with config link: LinkRewriteMe
        text with complex link: A Link 12`;
      await element.updateComplete;

      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <gr-endpoint-decorator name="formatted-text-endpoint">
            <pre class="plaintext">
          text with plain link:
          <a
            href="http://google.com"
            rel="noopener noreferrer"
            target="_blank"
          >
            http://google.com
          </a>
          text with config link:
            <a
              href="http://google.com/LinkRewriteMe"
              rel="noopener noreferrer"
              target="_blank"
            >
              LinkRewriteMe
            </a>
            text with complex link: A
            <a href="/page?id=12">Link 12</a>
          </pre>
          </gr-endpoint-decorator>
        `
      );
    });

    test('does not render typed html', async () => {
      element.content = 'plain text <div>foo</div>';
      await element.updateComplete;

      const escapedDiv = '&lt;div&gt;foo&lt;/div&gt;';
      assert.shadowDom.equal(
        element,
        /* HTML */ `<gr-endpoint-decorator name="formatted-text-endpoint">
          <pre class="plaintext">plain text ${escapedDiv}</pre>
        </gr-endpoint-decorator>`
      );
    });

    test('does not render markdown', async () => {
      element.content = '# A Markdown Heading';
      await element.updateComplete;

      assert.shadowDom.equal(
        element,
        /* HTML */
        `<gr-endpoint-decorator name="formatted-text-endpoint">
          <pre class="plaintext"># A Markdown Heading</pre>
        </gr-endpoint-decorator>`
      );
    });

    test('does default linking', async () => {
      const checkLinking = async (url: string, expectLinkified = true) => {
        element.content = url;
        await element.updateComplete;
        const a = query<HTMLElement>(element, 'a');

        if (expectLinkified) {
          assert.isDefined<HTMLElement | undefined>(a);
          // URLs without scheme are upgraded to https:// by the
          // ALWAYS_LINK_SCHEMELESS rule. URLs with http:// or https://
          // are preserved by the ALWAYS_LINK_HTTP rule.
          const isSchemeless =
            !url.startsWith('http://') &&
            !url.startsWith('https://') &&
            !url.startsWith('mailto:') &&
            !url.startsWith('/');
          const expectedHref = isSchemeless ? `http://${url}` : url;

          assert.equal(a.getAttribute('href'), expectedHref);
          assert.equal(a.innerText, url);
        } else {
          assert.isUndefined(a);
        }
      };

      const getLinkifiedUrl = async (url: string) => {
        element.content = url;
        await element.updateComplete;
        const a = query<HTMLElement>(element, 'a');

        assert.isDefined<HTMLElement | undefined>(a);
        return a.innerText;
      };

      await checkLinking('http://www.google.com');
      await checkLinking('https://www.google.com');
      await checkLinking('https://www.google.com/');
      await checkLinking('https://www.google.com/asdf~');
      await checkLinking('https://www.google.com/asdf-');
      // We DO NOT want to linkify URLs ending with `)`, even though the URL
      // spec does allow it. Links ending with `)` are extremely rare, and
      // users putting links into parenthesis happens extremely often. :-)
      assert.equal(
        await getLinkifiedUrl('https://www.google.com/asdf)'),
        'https://www.google.com/asdf'
      );
      assert.equal(
        await getLinkifiedUrl('hello gerrit.com/asdf,'),
        'gerrit.com/asdf'
      );
      assert.equal(
        await getLinkifiedUrl('hello gerrit.com/asdf.),'),
        'gerrit.com/asdf'
      );
      assert.equal(
        await getLinkifiedUrl('hello gerrit.com/asdf),'),
        'gerrit.com/asdf'
      );
      assert.equal(
        await getLinkifiedUrl('hello gerrit.com/foo,bar'),
        'gerrit.com/foo,bar'
      );
      // matches & part as well, even we first linkify and then htmlEscape
      await checkLinking(
        'https://google.com/traces/list?project=gerrit&tid=123'
      );

      await checkLinking('www.google.com/path');
      await checkLinking('www.google-foo.com/path');
      await checkLinking('google.co.uk/path?q=1#frag');

      // Do not linkify URLs without `/`.
      await checkLinking('google.com', false);
      await checkLinking('com.google.gerrit.server.Event', false);

      // Do not linkify URLs without a recognized TLD.
      await checkLinking('google.foogle/path', false);
      await checkLinking('google.com.blah/path', false);
    });
  });

  suite('as markdown', () => {
    setup(async () => {
      element.markdown = true;
      await element.updateComplete;
    });

    test('applies overflow-wrap: break-word to markdown-html', async () => {
      element.content = 'text';
      await element.updateComplete;
      const div = queryAndAssert<HTMLElement>(element, 'div.markdown-html');
      const style = window.getComputedStyle(div);
      assert.equal(style.overflowWrap, 'break-word');
    });

    test('wraps long inline code without overflowing container', async () => {
      const container = document.createElement('div');
      container.style.width = '300px';
      container.style.setProperty(
        '--gr-formatted-text-markdown-html-overflow-x',
        'visible'
      );
      element.parentElement?.insertBefore(container, element);
      container.appendChild(element);

      element.content =
        'Sources:\n' +
        '`packages/example/src/com/example/component/feature/submodule/launcher/LongExampleTileServiceImplementation.kt:951-957`, ' +
        '`super_long_unbroken_identifier_without_spaces_or_slashes_that_must_wrap_cleanly`';
      await element.updateComplete;

      const div = queryAndAssert<HTMLElement>(element, 'div.markdown-html');
      const codeElements = element.renderRoot.querySelectorAll('p > code');
      assert.equal(codeElements.length, 2);

      const containerRight = container.getBoundingClientRect().right;
      for (const code of codeElements) {
        const style = window.getComputedStyle(code);
        assert.equal(style.whiteSpace, 'pre-wrap');
        assert.equal(style.overflowWrap, 'break-word');
        assert.isAbove(
          code.getClientRects().length,
          1,
          'expected long inline code to wrap onto multiple lines'
        );
        assert.isAtMost(
          code.getBoundingClientRect().right,
          containerRight + 1,
          'expected inline code not to overflow its container'
        );
      }
      assert.isAtMost(div.scrollWidth, div.clientWidth + 1);
    });

    test('preserves white-space: pre and horizontal scroll on multiline code blocks', async () => {
      const container = document.createElement('div');
      container.style.width = '300px';
      element.parentElement?.insertBefore(container, element);
      container.appendChild(element);

      element.content = `\`\`\`\n${'a'.repeat(200)}\n\`\`\``;
      await element.updateComplete;

      const code = queryAndAssert<HTMLElement>(element, 'pre > code');
      const style = window.getComputedStyle(code);
      assert.equal(style.display, 'block');
      assert.equal(style.whiteSpace, 'pre');
      assert.equal(style.overflowX, 'auto');
      assert.isAbove(
        code.scrollWidth,
        code.clientWidth,
        'expected long multiline code block to overflow horizontally for scrolling'
      );
    });

    test('renders images hosted on this site when enabled', async () => {
      await enableImageRendering();
      element.content = '![diagram](/changes/123/attachments/abc)';
      await element.updateComplete;

      const img = queryAndAssert<HTMLImageElement>(
        element,
        '.markdown-html img'
      );
      assert.equal(
        img.getAttribute('src'),
        `${window.location.origin}/changes/123/attachments/abc`
      );
      assert.equal(img.getAttribute('alt'), 'diagram');
      assert.equal(img.getAttribute('referrerpolicy'), 'no-referrer');
    });

    test('does not render site hosted images when disabled', async () => {
      element.content = '![diagram](/changes/123/attachments/abc)';
      await element.updateComplete;

      assert.isNotOk(query(element, '.markdown-html img'));
      assert.equal(
        queryAndAssert<HTMLElement>(element, '.markdown-html p').textContent,
        '![diagram](/changes/123/attachments/abc)'
      );
    });

    test('does not render other origins even when enabled', async () => {
      await enableImageRendering();
      element.content = '![x](https://example.com/img.png)';
      await element.updateComplete;

      assert.isNotOk(query(element, '.markdown-html img'));
    });

    test('renders allowlisted origins', async () => {
      await enableImageRendering(['https://cdn.example.org']);
      element.content = '![x](https://cdn.example.org/img.png)';
      await element.updateComplete;

      const img = queryAndAssert<HTMLImageElement>(
        element,
        '.markdown-html img'
      );
      assert.equal(img.getAttribute('src'), 'https://cdn.example.org/img.png');
      assert.equal(img.getAttribute('referrerpolicy'), 'no-referrer');
    });

    test('allows encoded separators in the query string', async () => {
      await enableImageRendering(['https://cdn.example.org/comment-images/']);
      element.content =
        '![x](https://cdn.example.org/comment-images/img.png?auth=a%2Fb%2e%2e&sig=c%5Cd)';
      await element.updateComplete;

      const img = queryAndAssert<HTMLImageElement>(
        element,
        '.markdown-html img'
      );
      assert.equal(
        img.getAttribute('src'),
        'https://cdn.example.org/comment-images/img.png?auth=a%2Fb%2e%2e&sig=c%5Cd'
      );
    });

    test('accepts an uppercase URL scheme', async () => {
      await enableImageRendering(['https://cdn.example.org']);
      element.content = '![x](HTTPS://cdn.example.org/img.png)';
      await element.updateComplete;

      const img = queryAndAssert<HTMLImageElement>(
        element,
        '.markdown-html img'
      );
      assert.equal(img.getAttribute('src'), 'https://cdn.example.org/img.png');
    });

    test('limits additional URLs to the configured path', async () => {
      await enableImageRendering([
        'https://cdn.example.org/comment-images',
        'ftp://ftp.example.org',
        'not a url',
      ]);
      element.content =
        '![a](https://cdn.example.org/comment-images/img.png) ![b](https://cdn.example.org/comment-images-evil/img.png) ![c](https://cdn.example.org/private/img.png)';
      await element.updateComplete;

      const imgs = element.shadowRoot!.querySelectorAll('.markdown-html img');
      assert.lengthOf(imgs, 1);
      assert.equal(
        imgs[0].getAttribute('src'),
        'https://cdn.example.org/comment-images/img.png'
      );
    });

    test('normalizes and deduplicates configured image URLs', () => {
      assert.deepEqual(
        normalizeImageAllowlist([
          'https://cdn.example.org/comment-images/',
          'https://cdn.example.org/comment-images///',
          'https://cdn.example.org/comment-images',
          'https://cdn.example.org/comment-images/../private',
          'https://cdn.example.org/comment-images/%2\te%2\te/private',
          'https://cdn.example.org/comment-images\n/private',
          'https://user@cdn.example.org/comment-images',
          'https://cdn.example.org/comment-images?redirect=elsewhere',
          'javascript:alert(1)',
        ]),
        ['https://cdn.example.org/comment-images']
      );
    });

    test('does not render URL bypasses, traversals, or credentialed URLs', async () => {
      await enableImageRendering(['https://cdn.example.org/comment-images']);
      const denied = [
        '//evil.example.org/img.png',
        'https://evil.example.org/img.png',
        'https://cdn.example.org.evil.example.org/comment-images/img.png',
        'https://cdn.example.org@evil.example.org/comment-images/img.png',
        'https://user@cdn.example.org/comment-images/img.png',
        'https://cdn.example.org/comment-images/../redirect?to=https://evil.example.org/img.png',
        'https://cdn.example.org/comment-images/%2e%2e/private/img.png',
        'https://cdn.example.org/comment-images/%2Fprivate/img.png',
        'https://cdn.example.org/comment-images/%2\tfprivate/img.png',
        'https://cdn.example.org/comment-images/%2\re%2\ne/private/img.png',
        'https://cdn.example.org/comment-images%5cprivate/img.png',
        'http://169.254.169.254/latest/meta-data',
        'javascript:alert(1)',
      ];
      for (const href of denied) {
        element.content = `![x](${href})`;
        await element.updateComplete;
        assert.isNotOk(query(element, '.markdown-html img'), href);
      }
    });

    test('allows Base64 images with the general image setting', async () => {
      await enableImageRendering();
      element.content =
        '![x](data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=)';
      await element.updateComplete;
      assert.isOk(query(element, '.markdown-html img'));
    });

    test('preserves the separate Base64-only setting', async () => {
      configModel.updateServerConfig({
        ...createServerInfo(),
        change: {
          ...createChangeConfig(),
          allow_markdown_base64_images_in_comments: true,
        },
      });
      element.content =
        '![x](data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=)';
      await element.updateComplete;
      assert.isOk(query(element, '.markdown-html img'));
      element.content = '![x](/changes/123/attachments/abc)';
      await element.updateComplete;
      assert.isNotOk(query(element, '.markdown-html img'));
    });

    test('does not render SVG or malformed Base64 payloads', async () => {
      await enableImageRendering();
      for (const href of [
        'data:image/svg+xml;base64,PHN2Zy8+',
        'data:image/png;base64,not-base64!onerror=alert',
      ]) {
        element.content = `![x](${href})`;
        await element.updateComplete;
        assert.isNotOk(query(element, '.markdown-html img'));
      }
    });

    test('does not render javascript urls even when enabled', async () => {
      await enableImageRendering();
      element.content = '![x](javascript:alert(1))';
      await element.updateComplete;

      assert.isNotOk(query(element, '.markdown-html img'));
    });

    test('escapes alt text and title of rendered images', async () => {
      await enableImageRendering();
      element.content = "![a\"b](/img.png 'the title')";
      await element.updateComplete;

      const img = queryAndAssert<HTMLImageElement>(
        element,
        '.markdown-html img'
      );
      assert.equal(img.getAttribute('alt'), 'a"b');
      assert.equal(img.getAttribute('title'), 'the title');
      assert.equal(
        img.getAttribute('src'),
        `${window.location.origin}/img.png`
      );
    });

    test('indents lists on the list element instead of on every item', async () => {
      element.content = '- one\n  - nested\n- two';
      await element.updateComplete;

      const ul = queryAndAssert<HTMLUListElement>(element, 'ul');
      const nestedUl = queryAndAssert<HTMLUListElement>(element, 'ul ul');
      const li = queryAndAssert<HTMLLIElement>(element, 'li');
      const step = getComputedStyle(ul).paddingLeft;

      assert.isAbove(parseFloat(step), 0);
      assert.equal(getComputedStyle(nestedUl).paddingLeft, step);
      assert.equal(getComputedStyle(li).marginLeft, '0px');
    });

    test('styles markdown table cells and keeps wide tables scrollable', async () => {
      element.content = `| Left | Right |
| :--- | ---: |
| short | a long value that needs to wrap |
| second | \`code\` |`;
      await element.updateComplete;

      const table = queryAndAssert<HTMLTableElement>(element, 'table');
      const cells = table.querySelectorAll('td');
      assert.lengthOf(cells, 4);
      assert.equal(cells[0].textContent, 'short');
      assert.equal(getComputedStyle(table).overflowX, 'auto');
      assert.equal(getComputedStyle(table).maxWidth, '100%');
      assert.equal(getComputedStyle(cells[0]).borderTopWidth, '1px');
      assert.isAbove(parseFloat(getComputedStyle(cells[0]).paddingLeft), 0);
      assert.notEqual(
        getComputedStyle(table.querySelectorAll('tr')[1]).backgroundColor,
        getComputedStyle(table.querySelectorAll('tr')[2]).backgroundColor
      );
      assert.notEqual(
        getComputedStyle(queryAndAssert<HTMLTableCellElement>(element, 'th'))
          .backgroundColor,
        getComputedStyle(table.querySelectorAll('tr')[1]).backgroundColor
      );
    });

    test('renders text with links and rewrites', async () => {
      element.content = `text
        \ntext with plain link: http://google.com
        \ntext with config link: LinkRewriteMe
        \ntext without a link: NotA Link 15 cats
        \ntext with complex link: A Link 12`;
      await element.updateComplete;

      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <gr-endpoint-decorator name="formatted-text-endpoint">
            <gr-marked-element>
              <div slot="markdown-html" class="markdown-html">
                <p>text</p>
                <p>
                  text with plain link:
                  <a
                    href="http://google.com"
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    http://google.com
                  </a>
                </p>
                <p>
                  text with config link:
                  <a
                    href="http://google.com/LinkRewriteMe"
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    LinkRewriteMe
                  </a>
                </p>
                <p>text without a link: NotA Link 15 cats</p>
                <p>
                  text with complex link: A
                  <a href="/page?id=12">Link 12</a>
                </p>
              </div>
            </gr-marked-element>
          </gr-endpoint-decorator>
        `
      );
    });

    test('does not render if too long', async () => {
      element.content = `text
        text with plain link: http://google.com
        text with config link: LinkRewriteMe
        text without a link: NotA Link 15 cats
        text with complex link: A Link 12`;
      element.MARKDOWN_LIMIT = 10;
      await element.updateComplete;

      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <gr-endpoint-decorator name="formatted-text-endpoint">
            <pre class="plaintext">
          text
        text with plain link:
        <a
          href="http://google.com"
          rel="noopener noreferrer"
          target="_blank"
        >
          http://google.com
        </a>
        text with config link:
          <a
            href="http://google.com/LinkRewriteMe"
            rel="noopener noreferrer"
            target="_blank"
          >
            LinkRewriteMe
          </a>
        text without a link: NotA Link 15 cats
        text with complex link: A
          <a href="/page?id=12">Link 12</a>
        </pre>
          </gr-endpoint-decorator>
        `
      );
    });

    test('renders headings with links and rewrites', async () => {
      element.content = `# h1-heading
        \n## h2-heading
        \n### h3-heading
        \n#### h4-heading
        \n##### h5-heading
        \n###### h6-heading
        \n# heading with plain link: http://google.com
        \n# heading with config link: LinkRewriteMe`;
      await element.updateComplete;

      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <gr-endpoint-decorator name="formatted-text-endpoint">
            <gr-marked-element>
              <div slot="markdown-html" class="markdown-html">
                <h1>h1-heading</h1>
                <h2>h2-heading</h2>
                <h3>h3-heading</h3>
                <h4>h4-heading</h4>
                <h5>h5-heading</h5>
                <h6>h6-heading</h6>
                <h1>
                  heading with plain link:
                  <a
                    href="http://google.com"
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    http://google.com
                  </a>
                </h1>
                <h1>
                  heading with config link:
                  <a
                    href="http://google.com/LinkRewriteMe"
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    LinkRewriteMe
                  </a>
                </h1>
              </div>
            </gr-marked-element>
          </gr-endpoint-decorator>
        `
      );
    });

    test('renders inline-code without linking or rewriting', async () => {
      element.content = `\`inline code\`
        \n\`inline code with plain link: google.com\`
        \n\`inline code with config link: LinkRewriteMe\``;
      await element.updateComplete;

      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <gr-endpoint-decorator name="formatted-text-endpoint">
            <gr-marked-element>
              <div slot="markdown-html" class="markdown-html">
                <p>
                  <code>inline code</code>
                </p>
                <p>
                  <code>inline code with plain link: google.com</code>
                </p>
                <p>
                  <code>inline code with config link: LinkRewriteMe</code>
                </p>
              </div>
            </gr-marked-element>
          </gr-endpoint-decorator>
        `
      );
    });

    test('renders multiline-code without linking or rewriting', async () => {
      element.content = `\`\`\`\nmultiline code\n\`\`\`
        \n\`\`\`\nmultiline code with plain link: google.com\n\`\`\`
        \n\`\`\`\nmultiline code with config link: LinkRewriteMe\n\`\`\``;
      await element.updateComplete;

      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <gr-endpoint-decorator name="formatted-text-endpoint">
            <gr-marked-element>
              <div slot="markdown-html" class="markdown-html">
                <pre>
              <code>multiline code</code>
            </pre>
                <pre>
              <code>multiline code with plain link: google.com</code>
            </pre>
                <pre>
              <code>multiline code with config link: LinkRewriteMe</code>
            </pre>
              </div>
            </gr-marked-element>
          </gr-endpoint-decorator>
        `
      );
    });

    test('does not render inline images into <img> tags', async () => {
      element.content = '![img](google.com/img.png)';
      await element.updateComplete;

      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <gr-endpoint-decorator name="formatted-text-endpoint">
            <gr-marked-element>
              <div slot="markdown-html" class="markdown-html">
                <p>![img](google.com/img.png)</p>
              </div>
            </gr-marked-element>
          </gr-endpoint-decorator>
        `
      );
    });

    test('handles @mentions', async () => {
      element.content = '@someone@google.com';
      await element.updateComplete;

      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <gr-endpoint-decorator name="formatted-text-endpoint">
            <gr-marked-element>
              <div slot="markdown-html" class="markdown-html">
                <p>
                  <gr-account-chip></gr-account-chip>
                </p>
              </div>
            </gr-marked-element>
          </gr-endpoint-decorator>
        `
      );
      const accountChip = queryAndAssert<GrAccountChip>(
        element,
        'gr-account-chip'
      );
      assert.equal(
        accountChip.account?.email,
        'someone@google.com' as EmailAddress
      );
    });

    test('does not handle @mentions that is part of a code block', async () => {
      element.content = '`@`someone@google.com';
      await element.updateComplete;

      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <gr-endpoint-decorator name="formatted-text-endpoint">
            <gr-marked-element>
              <div slot="markdown-html" class="markdown-html">
                <p>
                  <code>@</code>
                  <a
                    href="mailto:someone@google.com"
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    someone@google.com
                  </a>
                </p>
              </div>
            </gr-marked-element>
          </gr-endpoint-decorator>
        `
      );
    });

    test('renders inline links into <a> tags', async () => {
      const origin = window.location.origin;
      element.content = `[myLink1](https://www.google.com)
        [myLink2](/destiny)
        [myLink3](${origin}/destiny)
        [myLink4](google.com)
        [myLink5](http://google.com)
        [myLink6](mailto:google@google.com)
      `;
      await element.updateComplete;

      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <gr-endpoint-decorator name="formatted-text-endpoint">
            <gr-marked-element>
              <div slot="markdown-html" class="markdown-html">
                <p>
                  <a
                    href="https://www.google.com"
                    rel="noopener noreferrer"
                    target="_blank"
                    >myLink1</a
                  >
                  <br />
                  <a href="/destiny">myLink2</a>
                  <br />
                  <a href="${origin}/destiny">myLink3</a>
                  <br />
                  <a
                    href="https://google.com"
                    rel="noopener noreferrer"
                    target="_blank"
                    >myLink4</a
                  >
                  <br />
                  <a
                    href="http://google.com"
                    rel="noopener noreferrer"
                    target="_blank"
                    >myLink5</a
                  >
                  <br />
                  <a
                    href="mailto:google@google.com"
                    rel="noopener noreferrer"
                    target="_blank"
                    >myLink6</a
                  >
                </p>
              </div>
            </gr-marked-element>
          </gr-endpoint-decorator>
        `
      );
    });

    test('renders block quotes with links and rewrites', async () => {
      element.content = `> block quote
        \n> block quote with plain link: http://google.com
        \n> block quote with config link: LinkRewriteMe`;
      await element.updateComplete;

      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <gr-endpoint-decorator name="formatted-text-endpoint">
            <gr-marked-element>
              <div slot="markdown-html" class="markdown-html">
                <blockquote>
                  <p>block quote</p>
                </blockquote>
                <blockquote>
                  <p>
                    block quote with plain link:
                    <a
                      href="http://google.com"
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      http://google.com
                    </a>
                  </p>
                </blockquote>
                <blockquote>
                  <p>
                    block quote with config link:
                    <a
                      href="http://google.com/LinkRewriteMe"
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      LinkRewriteMe
                    </a>
                  </p>
                </blockquote>
              </div>
            </gr-marked-element>
          </gr-endpoint-decorator>
        `
      );
    });

    test('never renders typed html', async () => {
      element.content = `plain text <div>foo</div>
        \n\`inline code <div>foo</div>\`
        \n\`\`\`\nmultiline code <div>foo</div>\n\`\`\`
        \n> block quote <div>foo</div>
        \n[inline link <div>foo</div>](http://google.com)`;
      await element.updateComplete;

      const escapedDiv = '&lt;div&gt;foo&lt;/div&gt;';
      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <gr-endpoint-decorator name="formatted-text-endpoint">
            <gr-marked-element>
              <div slot="markdown-html" class="markdown-html">
                <p>plain text ${escapedDiv}</p>
                <p>
                  <code>inline code ${escapedDiv}</code>
                </p>
                <pre>
              <code>
                multiline code ${escapedDiv}
              </code>
            </pre>
                <blockquote>
                  <p>block quote ${escapedDiv}</p>
                </blockquote>
                <p>
                  <a
                    href="http://google.com"
                    rel="noopener noreferrer"
                    target="_blank"
                    >inline link ${escapedDiv}</a
                  >
                </p>
              </div>
            </gr-marked-element>
          </gr-endpoint-decorator>
        `
      );
    });

    test('treats HTML outside code blocks as text', async () => {
      element.content = `
<div>
  Hello
</div>

<div>
  Hello
</div>
with text
afterwards.


<div>Single-line block</div>

Text with <span>inline HTML</span>
and more text.

Some
<div>text in div</div>
on several lines.

Some
\\<div>text in escaped div</div>
on several lines.

<div>**markdown** and <b>HTML</b> in HTML blocks stay as-is</div>

An <a href="example.com">inline HTML link</a>.

An <a href="example.com">inline HTML link with **markup**</a>.

An <a href="example.com">inline HTML link with [markup link](http://google.com)</a>.
`;
      await element.updateComplete;

      const escapedHtml = '&lt;div&gt;<br>  Hello<br>&lt;/div&gt;';
      const escapedHtmlWithMixedContent =
        '&lt;div&gt;' +
        '**markdown** and &lt;b&gt;HTML&lt;/b&gt; in HTML blocks stay as-is' +
        '&lt;/div&gt;';
      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <gr-endpoint-decorator name="formatted-text-endpoint">
            <gr-marked-element>
              <div slot="markdown-html" class="markdown-html">
                <p>${escapedHtml}</p>
                <p>
                  ${escapedHtml}<br />
                  with text<br />
                  afterwards.
                </p>
                <p>&lt;div&gt;Single-line block&lt;/div&gt;</p>
                <p>
                  Text with &lt;span&gt;inline HTML&lt;/span&gt;<br />
                  and more text.
                </p>
                <p>Some</p>
                <p>
                  &lt;div&gt;text in div&lt;/div&gt;<br />
                  on several lines.
                </p>
                <p>
                  Some<br />
                  &lt;div&gt;text in escaped div&lt;/div&gt;<br />
                  on several lines.
                </p>
                <p>${escapedHtmlWithMixedContent}</p>
                <p>
                  An &lt;a href="example.com"&gt;inline HTML link&lt;/a&gt;.
                </p>
                <p>
                  An &lt;a href="example.com"&gt;inline HTML link with
                  <strong>markup</strong>&lt;/a&gt;.
                </p>
                <p>
                  An &lt;a href="example.com"&gt;inline HTML link with
                  <a
                    href="http://google.com"
                    rel="noopener noreferrer"
                    target="_blank"
                    >markup link</a
                  >&lt;/a&gt;.
                </p>
              </div>
            </gr-marked-element>
          </gr-endpoint-decorator>
        `
      );
    });

    test('renders nested block quotes', async () => {
      element.content = '> > > block quote';
      await element.updateComplete;

      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <gr-endpoint-decorator name="formatted-text-endpoint">
            <gr-marked-element>
              <div slot="markdown-html" class="markdown-html">
                <blockquote>
                  <blockquote>
                    <blockquote>
                      <p>block quote</p>
                    </blockquote>
                  </blockquote>
                </blockquote>
              </div>
            </gr-marked-element>
          </gr-endpoint-decorator>
        `
      );
    });

    test('renders rewrites with an asterisk', async () => {
      await setCommentLinks({
        customLinkRewrite: {
          match: 'asterisks (\\*) rule',
          link: 'http://google.com',
        },
      });

      element.content = 'I think asterisks * rule';
      await element.updateComplete;

      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <gr-endpoint-decorator name="formatted-text-endpoint">
            <gr-marked-element>
              <div slot="markdown-html" class="markdown-html">
                <p>
                  I think
                  <a
                    href="http://google.com"
                    rel="noopener noreferrer"
                    target="_blank"
                    >asterisks * rule</a
                  >
                </p>
              </div>
            </gr-marked-element>
          </gr-endpoint-decorator>
        `
      );
    });

    test('does default linking', async () => {
      const checkLinking = async (url: string, expectLinkified = true) => {
        element.content = url;
        await element.updateComplete;
        const a = query<HTMLElement>(element, 'a');
        const p = queryAndAssert<HTMLElement>(element, 'p');
        assert.equal(p.innerText, url);

        if (expectLinkified) {
          assert.isDefined<HTMLElement | undefined>(a);
          // URLs without scheme are upgraded to https:// by the
          // ALWAYS_LINK_SCHEMELESS rule. URLs with http:// or https://
          // are preserved by the ALWAYS_LINK_HTTP rule.
          const isSchemeless =
            !url.startsWith('http://') &&
            !url.startsWith('https://') &&
            !url.startsWith('mailto:') &&
            !url.startsWith('/');
          const expectedHref = isSchemeless ? `http://${url}` : url;

          assert.equal(a.getAttribute('href'), expectedHref);
        } else {
          assert.isUndefined(a);
        }
      };

      await checkLinking('http://www.google.com');
      await checkLinking('https://www.google.com');
      await checkLinking('https://www.google.com/');
      // matches & part as well, even we first linkify and then htmlEscape
      await checkLinking(
        'https://google.com/traces/list?project=gerrit&tid=123'
      );

      await checkLinking('www.google.com/path');
      await checkLinking('www.google-foo.com/path');
      await checkLinking('google.co.uk/path?q=1#frag');

      // Do not linkify URLs without `/`.
      await checkLinking('google.com', false);
      await checkLinking('com.google.gerrit.server.Event', false);

      // Do not linkify URLs without a recognized TLD.
      await checkLinking('google.foogle/path', false);
      await checkLinking('google.com.blah/path', false);
    });

    test('reproduce b/519426997: linkification in loose list', async () => {
      element.content = '1. A Link 1234\n\n2. aaa';
      await element.updateComplete;
      await new Promise<void>(resolve => {
        const listener = () => {
          element.removeEventListener('marked-render-complete', listener);
          resolve();
        };
        element.addEventListener('marked-render-complete', listener);
        setTimeout(() => {
          element.removeEventListener('marked-render-complete', listener);
          resolve();
        }, 100);
      });

      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <gr-endpoint-decorator name="formatted-text-endpoint">
            <gr-marked-element>
              <div slot="markdown-html" class="markdown-html">
                <ol>
                  <li>
                    <p>
                      A
                      <a href="/page?id=1234">Link 1234</a>
                    </p>
                  </li>
                  <li>
                    <p>aaa</p>
                  </li>
                </ol>
              </div>
            </gr-marked-element>
          </gr-endpoint-decorator>
        `
      );
    });

    test('renders loose list of links without leaking html attributes', async () => {
      element.content = `
* [First Link](https://example.com/first)

* [Second Link](https://example.com/second)
      `;
      await element.updateComplete;

      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <gr-endpoint-decorator name="formatted-text-endpoint">
            <gr-marked-element>
              <div slot="markdown-html" class="markdown-html">
                <ul>
                  <li>
                    <p>
                      <a
                        href="https://example.com/first"
                        rel="noopener noreferrer"
                        target="_blank"
                        >First Link</a
                      >
                    </p>
                  </li>
                  <li>
                    <p>
                      <a
                        href="https://example.com/second"
                        rel="noopener noreferrer"
                        target="_blank"
                        >Second Link</a
                      >
                    </p>
                  </li>
                </ul>
              </div>
            </gr-marked-element>
          </gr-endpoint-decorator>
        `
      );
    });

    test('renders nested loose list with links without leaking html attributes', async () => {
      element.content = `
* item 1
  * [Nested Link](https://example.com/nested)

* item 2
      `;
      await element.updateComplete;

      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <gr-endpoint-decorator name="formatted-text-endpoint">
            <gr-marked-element>
              <div slot="markdown-html" class="markdown-html">
                <ul>
                  <li>
                    <p>item 1</p>
                    <ul>
                      <li>
                        <a
                          href="https://example.com/nested"
                          rel="noopener noreferrer"
                          target="_blank"
                          >Nested Link</a
                        >
                      </li>
                    </ul>
                  </li>
                  <li>
                    <p>item 2</p>
                  </li>
                </ul>
              </div>
            </gr-marked-element>
          </gr-endpoint-decorator>
        `
      );
    });

    suite('user suggest fix', () => {
      setup(async () => {
        const flagsService = getAppContext().flagsService;
        sinon.stub(flagsService, 'isEnabled').returns(true);
      });

      test('renders', async () => {
        element.content = '```suggestion\nHello World\n```';
        await element.updateComplete;
        assert.shadowDom.equal(
          element,
          /* HTML */
          `
            <gr-endpoint-decorator name="formatted-text-endpoint">
              <gr-marked-element>
                <div class="markdown-html" slot="markdown-html">
                  <gr-user-suggestion-fix>Hello World</gr-user-suggestion-fix>
                </div>
              </gr-marked-element>
            </gr-endpoint-decorator>
          `
        );
      });
    });
  });
});
