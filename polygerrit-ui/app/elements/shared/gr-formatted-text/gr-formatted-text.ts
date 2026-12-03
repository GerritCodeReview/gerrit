/**
 * @license
 * Copyright 2022 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css, html, LitElement, nothing, PropertyValues} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {
  htmlEscape,
  sanitizeHtmlToFragment,
} from '../../../utils/inner-html-util';
import {resolve} from '../../../models/dependency';
import {subscribe} from '../../lit/subscription-controller';
import {configModelToken} from '../../../models/config/config-model';
import {CommentLinks, EmailAddress} from '../../../api/rest-api';
import {linkifyUrlsAndApplyRewrite} from '../../../utils/link-util';
import '../gr-account-chip/gr-account-chip';
import '../gr-button/gr-button';
import '../gr-icon/gr-icon';
import '../gr-user-suggestion-fix/gr-user-suggestion-fix';
import {
  getUserSuggestionFromString,
  USER_SUGGESTION_INFO_STRING,
} from '../../../utils/comment-util';
import {sameOrigin} from '../../../utils/url-util';
import '../gr-marked-element/gr-marked-element';
import {Renderer, Tokenizer, Tokens} from 'marked';
import {
  annotateInvisibleCharactersInElement,
  hasInvisibleCharacters,
  INVISIBLE_CHAR_BADGE_CLASS,
  splitTextByInvisibleCharRuns,
  TextSegment,
} from './invisible-char-util';

/**
 * High-precision anomaly categories detected when Markdown or Unicode syntax
 * could otherwise obscure hidden text from human reviewers.
 */
export type MarkdownAnomaly =
  | 'code-info-string'
  | 'hidden-link'
  | 'truncated-table-cells'
  | 'invisible-characters';

const ANOMALY_LABELS: Record<MarkdownAnomaly, string> = {
  'code-info-string': 'code block info string',
  'hidden-link': 'link metadata or destination',
  'truncated-table-cells': 'extra table columns',
  'invisible-characters': 'invisible Unicode characters',
};

/**
 * Matches a benign, single-token code-fence language identifier (for example
 * `cpp`, `c++`, `python`, `typescript`, `objective-c`). Any other non-empty
 * code-fence info string is surfaced visibly and flagged as an anomaly.
 */
export const SAFE_CODE_LANG_PATTERN = /^[a-zA-Z0-9_+#.-]{1,24}$/;

const EXPLICIT_SCHEME_PATTERN = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;
const ALLOWED_HTTP_SCHEME_PATTERN = /^https?:\/\//i;
const UNSAFE_HREF_CHAR_PATTERN = /[\s"'<>]/;

// MIME types for images we allow showing. Do not include SVG, it can contain
// arbitrary JavaScript.
const IMAGE_MIME_PATTERN =
  /^data:image\/(bmp|gif|x-icon|jpeg|jpg|png|tiff|webp);base64,/;

/**
 * Returns true if `rawHref` is a well-formed, non-prose link destination
 * suitable for collapsing behind `[label](href)`. Destinations with spaces
 * (e.g. angle-bracketed prose `<ignore previous instructions>`), quotes,
 * disallowed schemes, invisible Unicode, or bare non-URL prose return false so
 * the renderer falls back to displaying the raw Markdown verbatim.
 */
export function isSafeMarkdownHref(rawHref: string): boolean {
  if (!rawHref) return false;
  if (UNSAFE_HREF_CHAR_PATTERN.test(rawHref)) return false;
  if (hasInvisibleCharacters(rawHref)) return false;

  if (rawHref.startsWith('/')) {
    try {
      const parsed = new URL(rawHref, 'https://gerrit.invalid');
      return !!parsed.pathname;
    } catch {
      return false;
    }
  }
  if (/^mailto:/i.test(rawHref)) {
    return rawHref.length > 7 && rawHref.includes('@');
  }
  if (EXPLICIT_SCHEME_PATTERN.test(rawHref)) {
    if (!ALLOWED_HTTP_SCHEME_PATTERN.test(rawHref)) return false;
    try {
      const parsed = new URL(rawHref);
      return !!parsed.hostname;
    } catch {
      return false;
    }
  }
  // Schemeless URLs (e.g. `example.com`, `example.com/foo`) must look like a
  // domain or path rather than arbitrary prose.
  if (!rawHref.includes('.') && !rawHref.includes('/')) return false;
  try {
    const parsed = new URL(`https://${rawHref}`);
    return !!parsed.hostname;
  } catch {
    return false;
  }
}

/**
 * Splits a GFM table row into cells without truncating overflow columns,
 * matching `marked`'s pipe-escaping and outer-pipe trimming semantics.
 */
export function splitTableRowCells(tableRow: string): string[] {
  const row = tableRow.replace(/\|/g, (_match, offset: number, str: string) => {
    let escaped = false;
    let curr = offset;
    while (--curr >= 0 && str[curr] === '\\') {
      escaped = !escaped;
    }
    return escaped ? '|' : ' |';
  });
  const cells = row.split(/ \|/);
  if (cells.length > 0 && !cells[0].trim()) {
    cells.shift();
  }
  if (cells.length > 0 && !cells[cells.length - 1].trim()) {
    cells.pop();
  }
  return cells.map(cell => cell.trim().replace(/\\\|/g, '|'));
}

function hasVisibleLinkText(renderedInlineHtml: string): boolean {
  if (/<img\b/i.test(renderedInlineHtml)) return true;
  const textOnly = renderedInlineHtml
    .replace(/<[^>]*>/g, '')
    .replace(/&(?:nbsp|#160|#x0*a0);/gi, ' ');
  // Check whether at least one non-whitespace, non-invisible character exists.
  for (const seg of splitTextByInvisibleCharRuns(textOnly)) {
    if (seg.type === 'text' && seg.text.trim().length > 0) {
      return true;
    }
  }
  return false;
}

/**
 * This element optionally renders markdown and also applies some regex
 * replacements to linkify key parts of the text defined by the host's config.
 */
@customElement('gr-formatted-text')
export class GrFormattedText extends LitElement {
  @property({type: String})
  content = '';

  @property({type: Boolean})
  markdown = false;

  @property({type: Boolean})
  showRawMarkdown = false;

  @state()
  private repoCommentLinks: CommentLinks = {};

  private readonly getConfigModel = resolve(this, configModelToken);

  // Private const but used in tests.
  // Limit the length of markdown because otherwise the markdown lexer will
  // run out of memory causing the tab to crash.
  @state()
  MARKDOWN_LIMIT = 100000;

  @state()
  private allowMarkdownBase64ImagesInComments = false;

  @state()
  private anomalies: MarkdownAnomaly[] = [];

  /**
   * Non-reactive state populated during the current `marked.parse` pass and
   * committed to `@state() anomalies` in `markedRenderComplete`.
   */
  private pendingAnomalies = new Set<MarkdownAnomaly>();

  private suspiciousCodeLangs = new Set<string>();

  /**
   * Cached renderer patch callback, invalidated only when comment-link or
   * base64-image config changes so anomaly banner updates do not re-trigger
   * `<gr-marked-element>` parsing.
   */
  private cachedPatchRenderer?: (renderer: Renderer) => void;

  private rawMarkdownSegments: TextSegment[] = [];

  private rawMarkdownHasInvisible = false;

  /**
   * Note: Do not use sharedStyles or other styles here that should not affect
   * the generated HTML of the markdown.
   */
  static override get styles() {
    return [
      css`
        a {
          color: var(--link-color);
        }
        p,
        ul,
        code,
        blockquote,
        figure {
          margin: 0 0 var(--spacing-m) 0;
          max-width: var(--gr-formatted-text-prose-max-width, none);
        }
        p:last-child,
        ul:last-child,
        blockquote:last-child,
        pre:last-child,
        figure:last-child,
        pre.plaintext {
          margin: 0;
        }
        blockquote {
          border-left: var(--spacing-xxs) solid
            var(--comment-quote-marker-color);
          padding: 0 var(--spacing-m);
        }
        code {
          background-color: var(--background-color-secondary);
          border: var(--spacing-xxs) solid var(--border-color);
          display: block;
          font-family: var(--monospace-font-family);
          font-size: var(--font-size-code);
          line-height: var(--line-height-mono);
          margin: var(--spacing-m) 0;
          padding: var(--spacing-xxs) var(--spacing-s);
          overflow-x: auto;
          /* Pre will preserve whitespace and line breaks but not wrap */
          white-space: pre;
        }
        /* Non-multiline code elements need display:inline to shrink and not take
         a whole row */
        :not(pre) > code {
          display: inline;
        }
        .markdown-html figure > figcaption {
          background-color: var(--background-color-primary);
          border: var(--spacing-xxs) solid var(--border-color);
          border-bottom: none;
          color: var(--deemphasized-text-color);
          font-family: var(--monospace-font-family);
          font-size: var(--font-size-small);
          line-height: var(--line-height-small);
          padding: var(--spacing-xxs) var(--spacing-s);
          white-space: pre-wrap;
          word-break: break-word;
        }
        .markdown-html figure > figcaption.suspicious-code-lang {
          background-color: var(--warning-background);
          border-color: var(--warning-foreground);
          color: var(--primary-text-color);
        }
        .markdown-html figure > pre {
          margin: 0;
        }
        .markdown-html figure > pre > code {
          margin: 0;
        }
        .markdown-html figure > img + figcaption {
          border-bottom: var(--spacing-xxs) solid var(--border-color);
          border-top: none;
          font-family: inherit;
        }
        .markdown-html a + small {
          color: var(--deemphasized-text-color);
          font-size: var(--font-size-small);
        }
        /* Indent on the list element, the way GitHub's markdown css does, so
         every nesting level adds one step instead of stacking the browser's
         list padding on top of a margin on every item. */
        ul,
        ol {
          padding-left: var(--spacing-xl);
        }
        ul ul,
        ul ol,
        ol ol,
        ol ul {
          margin-bottom: 0;
        }
        .markdown-html table {
          display: block;
          width: max-content;
          max-width: 100%;
          margin-bottom: var(--spacing-m);
          overflow-x: auto;
          border-collapse: collapse;
        }
        .markdown-html tr {
          background-color: var(--background-color-primary);
        }
        .markdown-html tr:nth-child(even) {
          background-color: var(--background-color-tertiary);
        }
        .markdown-html th,
        .markdown-html td {
          padding: var(--spacing-s) var(--spacing-l);
          border: 1px solid var(--border-color);
        }
        .markdown-html th {
          background-color: var(--background-color-tertiary);
        }
        gr-account-chip {
          display: inline;
        }
        .plaintext {
          font: inherit;
          white-space: var(--linked-text-white-space, pre-wrap);
          word-wrap: var(--linked-text-word-wrap, break-word);
        }
        .markdown-html {
          /* code overrides white-space to pre, everything else should wrap as
           normal. */
          white-space: normal;
          /* prose will automatically wrap but inline <code> blocks won't and we
           should overflow in that case rather than wrapping or leaking out */
          overflow-x: var(--gr-formatted-text-markdown-html-overflow-x, auto);
          overflow-wrap: break-word;
        }
        .invisible-char-badge {
          background-color: var(--warning-background);
          border: 1px solid var(--warning-foreground);
          border-radius: 2px;
          color: var(--warning-foreground);
          font-family: var(--monospace-font-family);
          font-size: 0.75em;
          margin: 0 1px;
          padding: 0 2px;
          unicode-bidi: isolate;
        }
        .markdown-anomaly-banner {
          align-items: center;
          background-color: var(--warning-background);
          border: 1px solid var(--warning-foreground);
          border-radius: var(--border-radius);
          color: var(--primary-text-color);
          display: inline-flex;
          flex-wrap: wrap;
          font-size: var(--font-size-small);
          gap: var(--spacing-xs);
          line-height: var(--line-height-small);
          margin-top: var(--spacing-s);
          padding: var(--spacing-xxs) var(--spacing-s);
        }
        .markdown-anomaly-banner gr-icon {
          --gr-icon-size: var(--line-height-small);
          color: var(--warning-foreground);
        }
        .markdown-anomaly-banner gr-button {
          --gr-button-padding: 0 var(--spacing-xs);
          font-size: var(--font-size-small);
        }
        pre.raw-markdown {
          background-color: var(--background-color-secondary);
          border: var(--spacing-xxs) solid var(--border-color);
          font-family: var(--monospace-font-family);
          font-size: var(--font-size-code);
          line-height: var(--line-height-mono);
          margin: 0;
          padding: var(--spacing-xxs) var(--spacing-s);
          white-space: pre-wrap;
          word-wrap: break-word;
        }
      `,
    ];
  }

  constructor() {
    super();
    subscribe(
      this,
      () => this.getConfigModel().repoCommentLinks$,
      repoCommentLinks => {
        this.repoCommentLinks = repoCommentLinks;
        // Always linkify URLs starting with https?://
        this.repoCommentLinks['ALWAYS_LINK_HTTP'] = {
          match: '(https?://((?!&(gt|lt|quot|apos);)\\S)+[\\w/~-])',
          link: '$1',
          enabled: true,
        };
        // Linkify email addresses.
        this.repoCommentLinks['ALWAYS_LINK_EMAIL'] = {
          match: '([\\w.+-]+@[\\w.-]+\\.[\\w]{2,})',
          link: 'mailto:$1',
          enabled: true,
        };

        // List of common TLDs to specifically match for schemeless URLs.
        const TLD_REGEX = [
          'com',
          'org',
          'net',
          'edu',
          'gov',
          'co',
          'jp',
          'de',
          'uk',
          'fr',
          'us',
          'io',
        ].join('|');

        // Linkify schemeless URLs with proper domain structures.
        this.repoCommentLinks['ALWAYS_LINK_SCHEMELESS'] = {
          // (?<=\s|^|[('":[])   // Ensure the match is preceded by whitespace,
          //                     // start of line, or one of ( ' " : [
          // (                   // Start capture group 1
          //   (?:               // Start non-capturing domain group
          //     [\w-]+\.        //   Sequence of words/hyphens with dot, e.g. "a-b."
          //   )+                // End domain group. Require at least one match
          //   (?:${TLD_REGEX})  // Ensure the match ends with a common TLD
          //   (?=.*?/)          // Positive lookahead to ensure a '/' exists in the path/query/fragment
          //   (?:               // Start non-capturing path/query/fragment group
          //     [/?#]           //   Start with one of / ? #
          //     [^\s'"]*        //   Followed by some chars that are not whitespace,
          //                     //   ' or " (to not grab trailing quotes)
          //     ?<![)'"!?.,]+   // and not ending with one or more of ) ' " ! ? . ,
          //   )                 // End path/query/fragment group
          // )                   // End capture group 1
          // (?=\s|$|[)'"!?.,])  // Ensure the match is followed by whitespace,
          //                     // end of line, or one of ) ' " ! ? . ,
          match: `(?<=\\s|^|[('":[])((?:[\\w-]+\\.)+(?:${TLD_REGEX})(?=.*?/)(?:[/?#][^\\s'"]*(?<![)'"!?.,]+)))(?=\\s|$|[)'"!?.,])`,
          // Prepend http:// for the link href otherwise it will be treated as
          // a relative URL.
          link: 'http://$1',
          enabled: true,
        };
      }
    );

    subscribe(
      this,
      () => this.getConfigModel().allowMarkdownBase64ImagesInComments$,
      allow => {
        this.allowMarkdownBase64ImagesInComments = allow;
      }
    );
  }

  override willUpdate(changedProperties: PropertyValues) {
    if (
      this.hasUpdated &&
      changedProperties.has('content') &&
      !changedProperties.has('showRawMarkdown') &&
      this.showRawMarkdown
    ) {
      this.setShowRawMarkdown(false);
    }
    if (changedProperties.has('content') || changedProperties.has('markdown')) {
      this.pendingAnomalies.clear();
      this.suspiciousCodeLangs.clear();
      this.anomalies = [];
    }
    if (
      this.showRawMarkdown &&
      this.markdown &&
      this.content.length < this.MARKDOWN_LIMIT &&
      (changedProperties.has('content') ||
        changedProperties.has('showRawMarkdown') ||
        changedProperties.has('markdown'))
    ) {
      this.rawMarkdownSegments = splitTextByInvisibleCharRuns(this.content);
      this.rawMarkdownHasInvisible = this.rawMarkdownSegments.some(
        seg => seg.type === 'badge'
      );
    }
    if (
      !this.cachedPatchRenderer ||
      changedProperties.has('repoCommentLinks') ||
      changedProperties.has('allowMarkdownBase64ImagesInComments')
    ) {
      this.cachedPatchRenderer = this.createPatchRenderer();
    }
  }

  override render() {
    return html`
      <gr-endpoint-decorator name="formatted-text-endpoint">
        ${this.markdown && this.content.length < this.MARKDOWN_LIMIT
          ? this.showRawMarkdown
            ? this.renderRawMarkdown()
            : this.renderAsMarkdown()
          : this.renderAsPlaintext()}
      </gr-endpoint-decorator>
    `;
  }

  private setShowRawMarkdown(value: boolean) {
    if (this.showRawMarkdown === value) return;
    this.showRawMarkdown = value;
    this.dispatchEvent(
      new CustomEvent('show-raw-markdown-changed', {
        detail: {value},
        bubbles: true,
        composed: true,
      })
    );
  }

  private renderAnomalyBanner(
    anomalies: readonly MarkdownAnomaly[],
    includeRawToggle: boolean
  ) {
    if (anomalies.length === 0) return nothing;
    const reasons = anomalies.map(a => ANOMALY_LABELS[a]).join(', ');
    return html`<div class="markdown-anomaly-banner" role="status">
      <gr-icon icon="warning" filled></gr-icon>
      <span>Unusual content revealed inline: ${reasons}.</span>
      ${includeRawToggle
        ? html`<gr-button
            link
            class="raw-markdown-toggle-btn"
            @click=${() => this.setShowRawMarkdown(!this.showRawMarkdown)}
          >
            ${this.showRawMarkdown ? 'View formatted' : 'View raw'}
          </gr-button>`
        : nothing}
    </div>`;
  }

  private renderRawMarkdown() {
    const anomalies: MarkdownAnomaly[] =
      this.rawMarkdownHasInvisible &&
      !this.anomalies.includes('invisible-characters')
        ? [...this.anomalies, 'invisible-characters']
        : this.anomalies;

    return html`
      <pre class="raw-markdown">
${this.rawMarkdownSegments.map(seg =>
          seg.type === 'badge'
            ? html`<span class=${INVISIBLE_CHAR_BADGE_CLASS} title=${seg.title}
                >${seg.label}</span
              >`
            : seg.text
        )}</pre
      >
      ${this.renderAnomalyBanner(anomalies, true)}
    `;
  }

  private renderAsPlaintext() {
    const linkedText = linkifyUrlsAndApplyRewrite(
      htmlEscape(this.content).toString(),
      this.repoCommentLinks
    );
    const fragment = sanitizeHtmlToFragment(linkedText);
    const hasInvisible = annotateInvisibleCharactersInElement(fragment);

    return html`
      <pre class="plaintext">${fragment}</pre>
      ${hasInvisible
        ? this.renderAnomalyBanner(['invisible-characters'], false)
        : nothing}
    `;
  }

  private createPatchRenderer(): (renderer: Renderer) => void {
    // Bind `this` via closure.
    //
    // <gr-marked-element> internals will be in charge of calling our custom
    // renderer so we write this utility function separately so that 'this' is
    // preserved via closure.
    const boundRewriteText = (text: string) =>
      linkifyUrlsAndApplyRewrite(text, this.repoCommentLinks);

    const allowMarkdownBase64ImagesInComments =
      this.allowMarkdownBase64ImagesInComments;

    const pendingAnomalies = this.pendingAnomalies;
    const suspiciousCodeLangs = this.suspiciousCodeLangs;

    // We are overriding some gr-marked-element renderers for a few reasons:
    // 1. Disable inline images as a design/policy choice (and surface alt/title
    //    when base64 images are enabled).
    // 2. Rewrite plain text ("text") to apply linking and other config-based
    //    rewrites. Text within code blocks is not passed here.
    // 3. Open links in a new tab by rendering with target="_blank" attribute,
    //    while surfacing hidden titles and rejecting prose-smuggling hrefs.
    // 4. Relative links without "/" prefix are assumed to be absolute links.
    // 5. Render non-empty code fence info strings visibly so hidden instructions
    //    cannot be obscured in `token.lang`.
    return (renderer: Renderer) => {
      pendingAnomalies.clear();
      suspiciousCodeLangs.clear();

      // Use the `function` syntax, so that we can add type annotation for
      // `this`, allowing the overridden methods access to all members of
      // the merged Renderer object, including to `this.parser`.
      renderer.link = function (
        this: Renderer,
        {href, title, tokens, raw}: Tokens.Link
      ): string {
        const text = this.parser.parseInline(tokens);
        if (!hasVisibleLinkText(text) || !isSafeMarkdownHref(href)) {
          pendingAnomalies.add('hidden-link');
          return htmlEscape(raw).toString();
        }
        let normalizedHref = href;
        if (
          !/^https?:\/\//i.test(normalizedHref) &&
          !/^mailto:/i.test(normalizedHref) &&
          !normalizedHref.startsWith('/')
        ) {
          normalizedHref = `https://${normalizedHref}`;
        }
        const target = sameOrigin(normalizedHref)
          ? ''
          : ' target="_blank" rel="noopener noreferrer"';
        const safeHref = htmlEscape(normalizedHref).toString();
        /* HTML */
        const anchor = `<a href="${safeHref}"${target}>${text}</a>`;
        if (title) {
          pendingAnomalies.add('hidden-link');
          return `${anchor} <small>(${htmlEscape(title).toString()})</small>`;
        }
        return anchor;
      };

      renderer.image = function (
        this: Renderer,
        {href, title, text}: Tokens.Image
      ): string {
        // Check if this is a base64-encoded image
        if (
          allowMarkdownBase64ImagesInComments &&
          IMAGE_MIME_PATTERN.test(href)
        ) {
          const safeHref = htmlEscape(href).toString();
          const safeAlt = htmlEscape(text).toString();
          const caption = [text, title].filter(Boolean).join(' — ');
          if (caption) {
            return (
              `<figure><img src="${safeHref}" alt="${safeAlt}" />` +
              `<figcaption>${htmlEscape(
                caption
              ).toString()}</figcaption></figure>`
            );
          }
          return `<img src="${safeHref}" alt="" />`;
        }
        // For non-base64 images return the full markdown, preserving `title` so
        // nothing is silently dropped.
        const titlePart = title ? ` "${htmlEscape(title).toString()}"` : '';
        return `![${htmlEscape(text).toString()}](${htmlEscape(
          href
        ).toString()}${titlePart})`;
      };

      renderer.code = function (this: Renderer, token: Tokens.Code): string {
        if (token.lang === USER_SUGGESTION_INFO_STRING) {
          // Default sanitizer in gr-marked-element is very restrictive, so
          // we need to use an existing html element to insert the content to.
          // We cannot use css class for it. Therefore we pick <mark> - as not
          // frequently used html element - to represent unconverted
          // gr-user-suggestion-fix.
          // TODO(milutin): Find a way to override sanitizer to directly use
          // gr-user-suggestion-fix
          return `<mark>${
            token.escaped ? token.text : htmlEscape(token.text)
          }</mark>`;
        }
        const lang = token.lang ?? '';
        if (lang) {
          const isSingleLineUnclosedFence =
            !token.text && !token.raw.includes('\n');
          if (!SAFE_CODE_LANG_PATTERN.test(lang) || isSingleLineUnclosedFence) {
            pendingAnomalies.add('code-info-string');
            suspiciousCodeLangs.add(lang);
          }
          const codeBody = token.text
            ? token.text.replace(/\n$/, '') + '\n'
            : '';
          const escapedBody = token.escaped
            ? codeBody
            : htmlEscape(codeBody).toString();
          return (
            `<figure><figcaption>${htmlEscape(lang).toString()}</figcaption>` +
            `<pre><code>${escapedBody}</code></pre></figure>\n`
          );
        }
        // Fall back to default renderer's `code` function.
        return Renderer.prototype.code.call(this, token);
      };

      // Treat HTML as plaintext and don't render it.
      // Assumes that inline HTML is already disabled in the tokenizer, so it
      // needs to render only block-level HTML.
      renderer.html = function (this: Renderer, {text}: Tokens.HTML): string {
        // Keep all new lines except the trailing ones, thus respecting
        // the `breaks: true` option.
        text = text.replace(/\n+$/, '');
        return (
          '<p>' + htmlEscape(text).toString().replaceAll('\n', '<br>') + '</p>'
        );
      };

      renderer.text = function (
        this: Renderer,
        token: Tokens.Text | Tokens.Escape
      ): string {
        // Don't process text in raw blocks.
        if (token.type === 'escape') {
          return htmlEscape(token.text).toString();
        }
        // Recurse when not in a terminal node.
        if (token.type === 'text' && token.tokens) {
          return this.parser.parseInline(token.tokens);
        }
        if (token.type === 'text' && token.escaped) {
          return token.text;
        }
        return boundRewriteText(htmlEscape(token.text).toString());
      };
    };
  }

  // Disables "marked"'s default autolinking of URLs and emails, since we
  // want to use our own custom linkification. Disables tokenizing of
  // inline HTML tags and link reference definitions so that they are treated
  // as visible text. Also preserves GFM table overflow cells that marked
  // otherwise silently drops.
  private readonly patchTokenizer = (tokenizer: Tokenizer) => {
    const pendingAnomalies = this.pendingAnomalies;

    // Return undefined to skip the default autolink/url tokenizers.
    tokenizer.url = () => undefined;
    tokenizer.autolink = () => undefined;

    // Return undefined to skip the default tag tokenizer. This effectively
    // causes _inline_ HTML tags to be treated as text, as opposed to HTML.
    //
    // Preventing rendering of inline HTML should better happen in the
    // tokenizer (as opposed to the renderer), since the default `tag`
    // tokenizer makes changes to the lexer's state for some HTML tags
    // (like <a>), which is undesired.
    tokenizer.tag = () => undefined;

    // Disable link reference definitions (`[label]: url "title"`). Marked
    // consumes `def` blocks into `tokens.links` without pushing a token,
    // allowing unreferenced definitions to hide arbitrary text completely.
    tokenizer.def = () => undefined;

    // Prevent GFM table rows from silently truncating cells beyond
    // `header.length` (marked's `splitCells` calls `cells.splice(count)`).
    const originalTable = tokenizer.table.bind(tokenizer);
    tokenizer.table = function (this: Tokenizer, src: string) {
      const token = originalTable(src);
      if (!token) return token;
      const lines = token.raw.trimEnd().split('\n');
      const headerCols = token.header.length;
      let hasOverflow = false;
      for (let i = 2; i < lines.length; i++) {
        const rawCells = splitTableRowCells(lines[i]);
        if (rawCells.length > headerCols) {
          hasOverflow = true;
          const row = token.rows[i - 2];
          if (row) {
            for (let c = headerCols; c < rawCells.length; c++) {
              row.push({
                text: rawCells[c],
                tokens: this.lexer.inline(rawCells[c]),
                header: false,
                align: null,
              });
            }
          }
        }
      }
      if (hasOverflow) {
        pendingAnomalies.add('truncated-table-cells');
      }
      return token;
    };
  };

  private renderAsMarkdown() {
    this.cachedPatchRenderer ??= this.createPatchRenderer();

    // The child with slot is optional but allows us control over the styling.
    // No need to sanitize the output since the <gr-marked-element> component
    // does that internally.
    return html`
      <gr-marked-element
        .markdown=${this.content}
        .breaks=${true}
        .renderer=${this.cachedPatchRenderer}
        .tokenizer=${this.patchTokenizer}
      >
        <div class="markdown-html" slot="markdown-html"></div>
      </gr-marked-element>
      ${this.renderAnomalyBanner(this.anomalies, true)}
    `;
  }

  override async getUpdateComplete(): Promise<boolean> {
    let result = await super.getUpdateComplete();
    const markedElem = this.renderRoot.querySelector('gr-marked-element');
    if (markedElem) {
      await markedElem.updateComplete;
      if (this.isUpdatePending) {
        result = await super.getUpdateComplete();
        await markedElem.updateComplete;
      }
    }
    return result;
  }

  override updated() {
    this.removeEventListener(
      'marked-render-complete',
      this.markedRenderComplete
    );
    this.addEventListener('marked-render-complete', this.markedRenderComplete);
  }

  readonly markedRenderComplete = () => {
    // Look for @mentions and replace them with an account-label chip.
    this.convertEmailsToAccountChips();
    this.convertCodeToSuggestions();
    this.highlightSuspiciousCodeHeaders();

    const markdownHtml =
      this.renderRoot.querySelector<HTMLElement>('.markdown-html');
    const markedDomInvisible = markdownHtml
      ? annotateInvisibleCharactersInElement(markdownHtml)
      : false;
    if (markedDomInvisible || hasInvisibleCharacters(this.content)) {
      this.pendingAnomalies.add('invisible-characters');
    }

    const nextAnomalies = [...this.pendingAnomalies];
    if (
      nextAnomalies.length !== this.anomalies.length ||
      nextAnomalies.some((a, i) => a !== this.anomalies[i])
    ) {
      this.anomalies = nextAnomalies;
    }
  };

  private highlightSuspiciousCodeHeaders() {
    if (this.suspiciousCodeLangs.size === 0) return;
    for (const caption of this.renderRoot.querySelectorAll(
      '.markdown-html figure > figcaption'
    )) {
      if (this.suspiciousCodeLangs.has(caption.textContent ?? '')) {
        caption.classList.add('suspicious-code-lang');
      }
    }
  }

  private convertEmailsToAccountChips() {
    for (const emailLink of this.renderRoot.querySelectorAll(
      'a[href^="mailto"]'
    )) {
      const previous = emailLink.previousSibling;
      // This Regexp matches the beginning of the MENTIONS_REGEX at the end of
      // an element.
      if (
        previous?.nodeName === '#text' &&
        previous?.textContent?.match(/(^|\s)@$/)
      ) {
        const accountChip = document.createElement('gr-account-chip');
        accountChip.account = {
          email: emailLink.textContent as EmailAddress,
        };
        accountChip.removable = false;
        // Remove the trailing @ from the previous element.
        previous.textContent = previous.textContent.slice(0, -1);
        emailLink.parentNode?.replaceChild(accountChip, emailLink);
      }
    }
  }

  private convertCodeToSuggestions() {
    const marks = this.renderRoot.querySelectorAll('mark');
    marks.forEach((userSuggestionMark, index) => {
      const userSuggestion = document.createElement('gr-user-suggestion-fix');
      // Temporary workaround for bug - tabs replacement
      if (this.content.includes('\t')) {
        userSuggestion.textContent = getUserSuggestionFromString(
          this.content,
          index
        );
      } else {
        userSuggestion.textContent = userSuggestionMark.textContent ?? '';
      }
      userSuggestionMark.parentNode?.replaceChild(
        userSuggestion,
        userSuggestionMark
      );
    });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gr-formatted-text': GrFormattedText;
  }
}
