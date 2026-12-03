/**
 * @license
 * Copyright 2023 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../shared/gr-button/gr-button';
import '../../shared/gr-icon/gr-icon';
import '../../shared/gr-copy-clipboard/gr-copy-clipboard';
import '../gr-suggestion-diff-preview/gr-suggestion-diff-preview';
import {css, html, LitElement, nothing, PropertyValues} from 'lit';
import {customElement, query, state} from 'lit/decorators.js';
import {fire} from '../../../utils/event-util';
import {getDocUrl} from '../../../utils/url-util';
import {subscribe} from '../../lit/subscription-controller';
import {resolve} from '../../../models/dependency';
import {configModelToken} from '../../../models/config/config-model';
import {GrSuggestionDiffPreview} from '../gr-suggestion-diff-preview/gr-suggestion-diff-preview';
import {changeModelToken} from '../../../models/change/change-model';
import {Comment, PatchSetNumber} from '../../../types/common';
import {commentModelToken} from '../gr-comment-model/gr-comment-model';
import {createUserFixSuggestion} from '../../../utils/comment-util';
import {ChangeStatus} from '../../../api/rest-api';
import {userModelToken} from '../../../models/user/user-model';
import {SpecialFilePath} from '../../../constants/constants';
import {
  INVISIBLE_CHAR_BADGE_CLASS,
  splitTextByInvisibleCharRuns,
  TextSegment,
} from '../gr-formatted-text/invisible-char-util';

declare global {
  interface HTMLElementEventMap {
    'open-user-suggest-preview': OpenUserSuggestionPreviewEvent;
  }
}

export type OpenUserSuggestionPreviewEvent =
  CustomEvent<OpenUserSuggestionPreviewEventDetail>;
export interface OpenUserSuggestionPreviewEventDetail {
  code: string;
}

@customElement('gr-user-suggestion-fix')
export class GrUserSuggestionsFix extends LitElement {
  @query('gr-suggestion-diff-preview')
  suggestionDiffPreview?: GrSuggestionDiffPreview;

  @state() private docsBaseUrl = '';

  @state() private applyingFix = false;

  @state() latestPatchNum?: PatchSetNumber;

  @state() comment?: Comment;

  @state() private previewLoaded = false;

  @state() commentedText?: string;

  @state() isChangeMerged = false;

  @state() isChangeAbandoned = false;

  @state() loggedIn = false;

  private readonly getConfigModel = resolve(this, configModelToken);

  private readonly getChangeModel = resolve(this, changeModelToken);

  private readonly getCommentModel = resolve(this, commentModelToken);

  private readonly getUserModel = resolve(this, userModelToken);

  private cachedCode?: string;

  private cachedCodeSegments: TextSegment[] = [];

  private cachedCodeHasInvisible = false;

  constructor() {
    super();
    subscribe(
      this,
      () => this.getConfigModel().docsBaseUrl$,
      docsBaseUrl => (this.docsBaseUrl = docsBaseUrl)
    );
    subscribe(
      this,
      () => this.getChangeModel().latestPatchNum$,
      x => (this.latestPatchNum = x)
    );
    subscribe(
      this,
      () => this.getCommentModel().comment$,
      comment => (this.comment = comment)
    );
    subscribe(
      this,
      () => this.getCommentModel().commentedText$,
      commentedText => (this.commentedText = commentedText)
    );
    subscribe(
      this,
      () => this.getChangeModel().status$,
      status => (this.isChangeMerged = status === ChangeStatus.MERGED)
    );
    subscribe(
      this,
      () => this.getChangeModel().status$,
      status => (this.isChangeAbandoned = status === ChangeStatus.ABANDONED)
    );
    subscribe(
      this,
      () => this.getUserModel().loggedIn$,
      loggedIn => (this.loggedIn = loggedIn)
    );
  }

  static override get styles() {
    return [
      css`
        .header {
          background-color: var(--background-color-primary);
          border: 1px solid var(--border-color);
          padding: var(--spacing-xs) var(--spacing-xl);
          display: flex;
          align-items: center;
          border-top-left-radius: var(--border-radius);
          border-top-right-radius: var(--border-radius);
        }
        .header .title {
          flex: 1;
        }
        .copyButton {
          margin-right: var(--spacing-l);
        }
        figure.fallback-code {
          margin: 0;
        }
        figure.fallback-code figcaption {
          background-color: var(--background-color-primary);
          border: var(--spacing-xxs) solid var(--border-color);
          border-bottom: none;
          color: var(--deemphasized-text-color);
          font-family: var(--monospace-font-family);
          font-size: var(--font-size-small);
          padding: var(--spacing-xxs) var(--spacing-s);
        }
        figure.fallback-code pre {
          margin: 0;
        }
        figure.fallback-code code {
          background-color: var(--background-color-secondary);
          border: var(--spacing-xxs) solid var(--border-color);
          display: block;
          font-family: var(--monospace-font-family);
          font-size: var(--font-size-code);
          line-height: var(--line-height-mono);
          margin: 0;
          padding: var(--spacing-xxs) var(--spacing-s);
          overflow-x: auto;
          white-space: pre;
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
        .invisible-char-preview {
          background-color: var(--warning-background);
          border: 1px solid var(--warning-foreground);
          border-top: none;
          padding: var(--spacing-xxs) var(--spacing-s);
        }
        .invisible-char-preview pre {
          margin: 0;
        }
        .invisible-char-preview code {
          display: block;
          font-family: var(--monospace-font-family);
          font-size: var(--font-size-code);
          line-height: var(--line-height-mono);
          overflow-x: auto;
          white-space: pre;
        }
      `,
    ];
  }

  override willUpdate(changedProperties: PropertyValues) {
    super.willUpdate(changedProperties);
    const code = this.textContent ?? '';
    if (code !== this.cachedCode) {
      this.cachedCode = code;
      this.cachedCodeSegments = code ? splitTextByInvisibleCharRuns(code) : [];
      this.cachedCodeHasInvisible = this.cachedCodeSegments.some(
        seg => seg.type === 'badge'
      );
    }
  }

  private renderAnnotatedCode() {
    return this.cachedCodeSegments.map(seg =>
      seg.type === 'badge'
        ? html`<span class=${INVISIBLE_CHAR_BADGE_CLASS} title=${seg.title}
            >${seg.label}</span
          >`
        : seg.text
    );
  }

  override render() {
    if (!this.textContent) return nothing;
    const code = this.textContent;
    if (!this.comment || !this.commentedText) {
      return html`<figure class="fallback-code">
        <figcaption>suggestion</figcaption>
        <pre><code>${this.renderAnnotatedCode()}</code></pre>
      </figure>`;
    }
    const fixSuggestions = createUserFixSuggestion(
      this.comment,
      this.commentedText,
      code
    );
    return html`<div class="header">
        <div class="title">
          <span>Suggested edit</span>
          <a
            href=${getDocUrl(this.docsBaseUrl, 'user-suggest-edits.html')}
            target="_blank"
            rel="noopener noreferrer"
            ><gr-icon icon="help" title="read documentation"></gr-icon
          ></a>
        </div>
        <div class="copyButton">
          <gr-copy-clipboard
            hideInput=""
            text=${code}
            multiline
            copyTargetName="Suggested edit"
            buttonTitle="Copy Suggested edit to clipboard"
          ></gr-copy-clipboard>
        </div>
        <div>
          <gr-button
            secondary
            flatten
            class="action show-fix"
            @click=${this.handleShowFix}
          >
            Show Edit
          </gr-button>
          <gr-button
            secondary
            flatten
            .loading=${this.applyingFix}
            .disabled=${this.isApplyEditDisabled()}
            class="action show-fix"
            @click=${this.handleApplyFix}
            .title=${this.computeApplyEditTooltip()}
          >
            Apply Edit
          </gr-button>
        </div>
      </div>
      ${this.cachedCodeHasInvisible
        ? html`<div class="invisible-char-preview">
            <pre><code>${this.renderAnnotatedCode()}</code></pre>
          </div>`
        : nothing}
      <gr-suggestion-diff-preview
        .patchSet=${this.comment?.patch_set}
        .commentId=${this.comment?.id}
        .fixSuggestionInfo=${fixSuggestions[0]}
        .codeText=${code}
        @preview-loaded=${() => (this.previewLoaded = true)}
      ></gr-suggestion-diff-preview>`;
  }

  override updated(changedProperties: PropertyValues) {
    super.updated(changedProperties);
    if (changedProperties.has('commentedText') && this.commentedText) {
      this.previewLoaded = false;
    }
  }

  handleShowFix() {
    if (!this.textContent) return;
    fire(this, 'open-user-suggest-preview', {code: this.textContent});
  }

  async handleApplyFix() {
    if (!this.textContent) return;
    this.applyingFix = true;
    await this.suggestionDiffPreview?.applyFix();
    this.applyingFix = false;
  }

  private isApplyEditDisabled() {
    if (this.comment?.patch_set === undefined) return true;
    if (this.isChangeMerged) return true;
    if (this.isChangeAbandoned) return true;
    if (!this.loggedIn) return true;
    if (
      this.comment?.path === SpecialFilePath.COMMIT_MESSAGE &&
      this.comment?.patch_set !== this.latestPatchNum
    )
      return true;
    return !this.previewLoaded;
  }

  private computeApplyEditTooltip() {
    if (this.comment?.patch_set === undefined) return '';
    if (this.isChangeMerged) return 'Change is already merged';
    if (this.isChangeAbandoned) return 'Change is abandoned';
    if (!this.previewLoaded) return 'Fix is still loading ...';
    if (!this.loggedIn) return 'You must be logged in to apply a fix';
    if (
      this.comment?.path === SpecialFilePath.COMMIT_MESSAGE &&
      this.comment?.patch_set !== this.latestPatchNum
    )
      return 'You cannot apply a commit message edit from a previous patch set';
    return '';
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gr-user-suggestion-fix': GrUserSuggestionsFix;
  }
}
