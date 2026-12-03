/**
 * @license
 * Copyright 2023 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../../test/common-test-setup';
import './gr-user-suggestion-fix';
import {assert, fixture, html} from '@open-wc/testing';
import {GrUserSuggestionsFix} from './gr-user-suggestion-fix';
import {
  CommentModel,
  commentModelToken,
} from '../gr-comment-model/gr-comment-model';
import {wrapInProvider} from '../../../models/di-provider-element';
import {createComment} from '../../../test/test-data-generators';
import {getAppContext} from '../../../services/app-context';
import {queryAndAssert} from '../../../test/test-utils';

suite('gr-user-suggestion-fix tests', () => {
  let element: GrUserSuggestionsFix;

  setup(async () => {
    const commentModel = new CommentModel(getAppContext().restApiService);
    commentModel.updateState({
      comment: createComment(),
      commentedText: 'Hello World',
    });
    element = (
      await fixture<GrUserSuggestionsFix>(
        wrapInProvider(
          html` <gr-user-suggestion-fix>Hello World</gr-user-suggestion-fix> `,
          commentModelToken,
          commentModel
        )
      )
    ).querySelector<GrUserSuggestionsFix>('gr-user-suggestion-fix')!;
    await element.updateComplete;
  });

  test('render', async () => {
    await element.updateComplete;

    assert.shadowDom.equal(
      element,
      /* HTML */ `<div class="header">
          <div class="title">
            <span>Suggested edit</span>
            <a
              href="/Documentation/user-suggest-edits.html"
              rel="noopener noreferrer"
              target="_blank"
              ><gr-icon icon="help" title="read documentation"></gr-icon
            ></a>
          </div>
          <div class="copyButton">
            <gr-copy-clipboard
              buttontitle="Copy Suggested edit to clipboard"
              hideinput=""
              multiline=""
              text="Hello World"
              copytargetname="Suggested edit"
            ></gr-copy-clipboard>
          </div>
          <div>
            <gr-button
              aria-disabled="false"
              class="action show-fix"
              secondary=""
              role="button"
              tabindex="0"
              flatten=""
              >Show Edit</gr-button
            ><gr-button
              aria-disabled="true"
              disabled=""
              class="action show-fix"
              secondary=""
              role="button"
              tabindex="-1"
              flatten=""
              title="Fix is still loading ..."
              >Apply Edit</gr-button
            >
          </div>
        </div>
        <gr-suggestion-diff-preview></gr-suggestion-diff-preview>`
    );
  });

  test('renders fallback code block when commentedText is missing', async () => {
    const commentModel = new CommentModel(getAppContext().restApiService);
    commentModel.updateState({
      comment: createComment(),
      commentedText: undefined,
    });
    const fallbackEl = (
      await fixture<GrUserSuggestionsFix>(
        wrapInProvider(
          html`<gr-user-suggestion-fix
            >const hidden = 1;</gr-user-suggestion-fix
          >`,
          commentModelToken,
          commentModel
        )
      )
    ).querySelector<GrUserSuggestionsFix>('gr-user-suggestion-fix')!;
    await fallbackEl.updateComplete;

    assert.shadowDom.equal(
      fallbackEl,
      /* HTML */ `<figure class="fallback-code">
        <figcaption>suggestion</figcaption>
        <pre><code>const hidden = 1;</code></pre>
      </figure>`
    );
  });

  test('renders inline invisible character preview alongside diff preview', async () => {
    const commentModel = new CommentModel(getAppContext().restApiService);
    commentModel.updateState({
      comment: createComment(),
      commentedText: 'Hello World',
    });
    const code = 'Hello\u200BWorld';
    const suggestionEl = (
      await fixture<GrUserSuggestionsFix>(
        wrapInProvider(
          html`<gr-user-suggestion-fix>${code}</gr-user-suggestion-fix>`,
          commentModelToken,
          commentModel
        )
      )
    ).querySelector<GrUserSuggestionsFix>('gr-user-suggestion-fix')!;
    await suggestionEl.updateComplete;

    const badge = queryAndAssert<HTMLElement>(
      suggestionEl,
      '.invisible-char-preview .invisible-char-badge'
    );
    assert.equal(badge.textContent, 'U+200B');
    queryAndAssert(suggestionEl, 'gr-suggestion-diff-preview');
  });
});
