/**
 * @license
 * Copyright 2015 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import * as sinon from 'sinon';
import '../../../test/common-test-setup';
import './gr-comment';
import {
  AUTO_SAVE_DEBOUNCE_DELAY_MS,
  ENABLE_GENERATE_SUGGESTION_STORAGE_KEY,
  GrComment,
} from './gr-comment';
import {
  dispatch,
  MockPromise,
  mockPromise,
  pressKey,
  query,
  queryAndAssert,
  stubFlags,
  stubRestApi,
  waitUntil,
  waitUntilCalled,
} from '../../../test/test-utils';
import {
  AccountId,
  DraftInfo,
  EmailAddress,
  FixId,
  NumericChangeId,
  SavingState,
  Timestamp,
  UrlEncodedCommentId,
} from '../../../types/common';
import {RevisionPatchSetNum} from '../../../api/rest-api';
import {
  createComment,
  createDraft,
  createNewDraft,
} from '../../../test/test-data-generators';
import {GrConfirmDeleteCommentDialog} from '../gr-confirm-delete-comment-dialog/gr-confirm-delete-comment-dialog';
import {assertIsDefined} from '../../../utils/common-util';
import {Key, Modifier} from '../../../utils/dom-util';
import {SinonStub, SinonStubbedMember} from 'sinon';
import {assert, fixture, html} from '@open-wc/testing';
import {GrButton} from '../gr-button/gr-button';
import {GrTooltipContent} from '../gr-tooltip-content/gr-tooltip-content';
import {testResolver} from '../../../test/common-test-setup';
import {
  CommentsModel,
  commentsModelToken,
} from '../../../models/comments/comments-model';
import {KnownExperimentId} from '../../../services/flags/flags';
import {GrSuggestionDiffPreview} from '../gr-suggestion-diff-preview/gr-suggestion-diff-preview';
import {ResponseCode} from '../../../api/suggestions';
import {suggestionsServiceToken} from '../../../services/suggestions/suggestions-service';
import {AutocompletionContext} from '../../../utils/autocomplete-cache';
import {FixSuggestionInfo} from '../../../api/rest-api';
import {GrSuggestionTextarea} from '../gr-suggestion-textarea/gr-suggestion-textarea';
import {SpecialFilePath} from '../../../constants/constants';
import {storageServiceToken} from '../../../services/storage/gr-storage_impl';

suite('gr-comment tests', () => {
  let element: GrComment;
  let commentsModel: CommentsModel;
  const account = {
    email: 'dhruvsri@google.com' as EmailAddress,
    name: 'Dhruv Srivastava',
    _account_id: 1083225 as AccountId,
    avatars: [{url: 'abc', height: 32, width: 32}],
    registered_on: '123' as Timestamp,
  };
  const comment = {
    ...createComment(),
    author: {
      name: 'Mr. Peanutbutter',
      email: 'tenn1sballchaser@aol.com' as EmailAddress,
    },
    id: 'baf0414d_60047215' as UrlEncodedCommentId,
    line: 5,
    message: 'This is the test comment message.',
    updated: '2015-12-08 19:48:33.843000000' as Timestamp,
  };

  setup(async () => {
    element = await fixture(
      html`<gr-comment
        .account=${account}
        .showPatchset=${true}
        .comment=${comment}
      ></gr-comment>`
    );
    commentsModel = testResolver(commentsModelToken);
  });

  suite('DOM rendering', () => {
    test('renders collapsed', async () => {
      const initiallyCollapsedElement = await fixture(
        html`<gr-comment
          .account=${account}
          .showPatchset=${true}
          .comment=${comment}
          .initiallyCollapsed=${true}
        ></gr-comment>`
      );
      assert.shadowDom.equal(
        initiallyCollapsedElement,
        /* HTML */ `
          <gr-endpoint-decorator name="comment">
            <gr-endpoint-param name="comment"> </gr-endpoint-param>
            <gr-endpoint-param name="editing"> </gr-endpoint-param>
            <gr-endpoint-param name="message"> </gr-endpoint-param>
            <gr-endpoint-param name="isDraft"> </gr-endpoint-param>
            <div class="container" id="container">
              <div class="header" id="header">
                <div class="headerLeft">
                  <gr-account-label deselected=""> </gr-account-label>
                </div>
                <div class="headerMiddle">
                  <span class="collapsedContent">
                    This is the test comment message.
                  </span>
                </div>
                <span class="patchset-text"> Patchset 1 </span>
                <div class="show-hide" tabindex="0">
                  <label aria-label="Expand" class="show-hide">
                    <md-checkbox checked="" class="show-hide"> </md-checkbox>
                    <gr-icon icon="expand_more" id="icon"> </gr-icon>
                  </label>
                </div>
              </div>
              <div class="body">
                <gr-endpoint-slot name="above-actions"> </gr-endpoint-slot>
              </div>
            </div>
          </gr-endpoint-decorator>
          <dialog id="confirmDeleteModal" tabindex="-1">
            <gr-confirm-delete-comment-dialog id="confirmDeleteCommentDialog">
            </gr-confirm-delete-comment-dialog>
          </dialog>
        `
      );
    });

    test('renders expanded', async () => {
      element.initiallyCollapsed = false;
      await element.updateComplete;
      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <gr-endpoint-decorator name="comment">
            <gr-endpoint-param name="comment"> </gr-endpoint-param>
            <gr-endpoint-param name="editing"> </gr-endpoint-param>
            <gr-endpoint-param name="message"> </gr-endpoint-param>
            <gr-endpoint-param name="isDraft"> </gr-endpoint-param>
            <div class="container" id="container">
              <div class="header" id="header">
                <div class="headerLeft">
                  <gr-account-label deselected=""> </gr-account-label>
                </div>
                <div class="headerMiddle"></div>
                <span class="patchset-text"> Patchset 1 </span>
                <span class="separator"> </span>
                <span class="date" tabindex="0">
                  <gr-date-formatter withtooltip=""> </gr-date-formatter>
                </span>
                <div class="show-hide" tabindex="0">
                  <label aria-label="Collapse" class="show-hide">
                    <md-checkbox class="show-hide"> </md-checkbox>
                    <gr-icon icon="expand_less" id="icon"> </gr-icon>
                  </label>
                </div>
              </div>
              <div class="body">
                <gr-formatted-text class="message"> </gr-formatted-text>
                <gr-endpoint-slot name="above-actions"> </gr-endpoint-slot>
              </div>
            </div>
          </gr-endpoint-decorator>
          <dialog id="confirmDeleteModal" tabindex="-1">
            <gr-confirm-delete-comment-dialog id="confirmDeleteCommentDialog">
            </gr-confirm-delete-comment-dialog>
          </dialog>
        `
      );
    });

    test('renders expanded admin', async () => {
      element.initiallyCollapsed = false;
      element.isAdmin = true;
      await element.updateComplete;
      assert.dom.equal(
        queryAndAssert(element, 'gr-button.delete'),
        /* HTML */ `
          <gr-button
            aria-disabled="false"
            class="action delete"
            id="deleteBtn"
            link=""
            role="button"
            tabindex="0"
            title="Delete Comment"
          >
            <gr-icon id="icon" icon="delete" filled></gr-icon>
          </gr-button>
        `
      );
    });

    test('renders draft', async () => {
      element.initiallyCollapsed = false;
      element.comment = {...comment, savingState: SavingState.OK};
      await element.updateComplete;
      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <gr-endpoint-decorator name="comment">
            <gr-endpoint-param name="comment"> </gr-endpoint-param>
            <gr-endpoint-param name="editing"> </gr-endpoint-param>
            <gr-endpoint-param name="message"> </gr-endpoint-param>
            <gr-endpoint-param name="isDraft"> </gr-endpoint-param>
            <div class="container draft" id="container">
              <div class="header" id="header">
                <div class="headerLeft">
                  <gr-tooltip-content
                    class="draftTooltip"
                    has-tooltip=""
                    max-width="20em"
                    title="This draft is only visible to you. To publish drafts, click the 'Reply' or 'Start review' button at the top of the change or press the 'a' key."
                  >
                    <gr-icon filled="" icon="rate_review"> </gr-icon>
                    <span class="draftLabel"> Draft </span>
                  </gr-tooltip-content>
                </div>
                <div class="headerMiddle"></div>
                <span class="patchset-text"> Patchset 1 </span>
                <span class="separator"> </span>
                <span class="date" tabindex="0">
                  <gr-date-formatter withtooltip=""> </gr-date-formatter>
                </span>
                <div class="show-hide" tabindex="0">
                  <label aria-label="Collapse" class="show-hide">
                    <md-checkbox class="show-hide"> </md-checkbox>
                    <gr-icon icon="expand_less" id="icon"> </gr-icon>
                  </label>
                </div>
              </div>
              <div class="body">
                <gr-formatted-text class="message"> </gr-formatted-text>
                <gr-endpoint-slot name="above-actions"> </gr-endpoint-slot>
                <div class="actions">
                  <div class="leftActions">
                    <div class="action resolve">
                      <label>
                        <md-checkbox checked="" id="resolvedCheckbox">
                        </md-checkbox>
                        Resolved
                      </label>
                    </div>
                  </div>
                  <div class="rightActions">
                    <gr-button
                      aria-disabled="false"
                      class="action discard"
                      link=""
                      role="button"
                      tabindex="0"
                    >
                      Discard
                    </gr-button>
                    <gr-button
                      aria-disabled="false"
                      class="action edit"
                      link=""
                      role="button"
                      tabindex="0"
                    >
                      Edit
                    </gr-button>
                    <gr-endpoint-slot name="draft-actions-end">
                    </gr-endpoint-slot>
                  </div>
                </div>
              </div>
            </div>
          </gr-endpoint-decorator>
          <dialog id="confirmDeleteModal" tabindex="-1">
            <gr-confirm-delete-comment-dialog id="confirmDeleteCommentDialog">
            </gr-confirm-delete-comment-dialog>
          </dialog>
        `
      );
    });

    test('renders AI spark icon on AI draft', async () => {
      element.initiallyCollapsed = false;
      element.comment = {
        ...createDraft(),
        is_ai: true,
      };
      await element.updateComplete;
      assert.dom.equal(
        queryAndAssert(element, '.headerLeft'),
        /* HTML */ `
          <div class="headerLeft">
            <gr-tooltip-content
              class="draftTooltip"
              has-tooltip=""
              max-width="20em"
              title="This draft is only visible to you. To publish drafts, click the 'Reply' or 'Start review' button at the top of the change or press the 'a' key."
            >
              <gr-icon filled="" icon="rate_review"> </gr-icon>
              <span class="draftLabel"> Draft </span>
            </gr-tooltip-content>
            <gr-icon
              class="ai-icon"
              custom=""
              icon="spark"
              title="AI designation"
            ></gr-icon>
          </div>
        `,
        {
          ignoreAttributes: [
            {tags: ['gr-tooltip-content'], attributes: ['title']},
          ],
        }
      );

      const tooltip = queryAndAssert<GrTooltipContent>(
        element,
        '.draftTooltip'
      );
      assert.equal(
        tooltip.getAttribute('title') ||
          (tooltip as unknown as {originalTitle: string}).originalTitle,
        "This draft is only visible to you. To publish drafts, click the 'Reply' or 'Start review' button at the top of the change or press the 'a' key."
      );
    });

    test('does not render AI spark icon on non-AI draft', async () => {
      element.initiallyCollapsed = false;
      element.comment = {
        ...createDraft(),
        is_ai: false,
      };
      await element.updateComplete;
      assert.isUndefined(query(element, '.headerLeft gr-icon.ai-icon'));

      element.comment = {
        ...createDraft(),
        is_ai: undefined,
      };
      await element.updateComplete;
      assert.isUndefined(query(element, '.headerLeft gr-icon.ai-icon'));
    });

    test('renders draft in editing mode', async () => {
      element.initiallyCollapsed = false;
      element.comment = {...comment, savingState: SavingState.OK};
      element.editing = true;
      await element.updateComplete;
      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <gr-endpoint-decorator name="comment">
            <gr-endpoint-param name="comment"> </gr-endpoint-param>
            <gr-endpoint-param name="editing"> </gr-endpoint-param>
            <gr-endpoint-param name="message"> </gr-endpoint-param>
            <gr-endpoint-param name="isDraft"> </gr-endpoint-param>
            <div class="container draft" id="container">
              <div class="header" id="header">
                <div class="headerLeft">
                  <gr-tooltip-content
                    class="draftTooltip"
                    has-tooltip=""
                    max-width="20em"
                    title="This draft is only visible to you. To publish drafts, click the 'Reply' or 'Start review' button at the top of the change or press the 'a' key."
                  >
                    <gr-icon filled="" icon="rate_review"> </gr-icon>
                    <span class="draftLabel"> Draft </span>
                  </gr-tooltip-content>
                </div>
                <div class="headerMiddle"></div>
                <gr-button
                  aria-disabled="false"
                  class="action suggestEdit"
                  link=""
                  role="button"
                  tabindex="0"
                  title="This button copies the text to make a suggestion"
                >
                  <gr-icon filled="" icon="edit" id="icon"> </gr-icon>
                  Suggest Edit
                </gr-button>
                <span class="patchset-text"> Patchset 1 </span>
                <span class="separator"> </span>
                <span class="date" tabindex="0">
                  <gr-date-formatter withtooltip=""> </gr-date-formatter>
                </span>
                <div class="show-hide" tabindex="0">
                  <label aria-label="Collapse" class="show-hide">
                    <md-checkbox class="show-hide"> </md-checkbox>
                    <gr-icon icon="expand_less" id="icon"> </gr-icon>
                  </label>
                </div>
              </div>
              <div class="body">
                <gr-suggestion-textarea
                  autocomplete="on"
                  autocompletehint=""
                  class="code editMessage"
                  code=""
                  id="editTextarea"
                  rows="4"
                >
                </gr-suggestion-textarea>
                <gr-endpoint-slot name="above-actions"> </gr-endpoint-slot>
                <div class="actions">
                  <div class="leftActions">
                    <div class="action resolve">
                      <label>
                        <md-checkbox checked="" id="resolvedCheckbox">
                        </md-checkbox>
                        Resolved
                      </label>
                    </div>
                  </div>
                  <div class="rightActions">
                    <gr-button
                      aria-disabled="false"
                      class="action cancel"
                      link=""
                      role="button"
                      tabindex="0"
                    >
                      Cancel
                    </gr-button>
                    <gr-button
                      aria-disabled="false"
                      class="action save"
                      link=""
                      role="button"
                      tabindex="0"
                    >
                      Save
                    </gr-button>
                    <gr-endpoint-slot name="draft-actions-end">
                    </gr-endpoint-slot>
                  </div>
                </div>
              </div>
            </div>
          </gr-endpoint-decorator>
          <dialog id="confirmDeleteModal" tabindex="-1">
            <gr-confirm-delete-comment-dialog id="confirmDeleteCommentDialog">
            </gr-confirm-delete-comment-dialog>
          </dialog>
        `,
        {ignoreAttributes: ['title']}
      );

      const tooltip = queryAndAssert<GrTooltipContent>(
        element,
        '.draftTooltip'
      );
      assert.equal(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        tooltip.getAttribute('title') || (tooltip as any).originalTitle,
        "This draft is only visible to you. To publish drafts, click the 'Reply' or 'Start review' button at the top of the change or press the 'a' key."
      );
    });
  });

  test('clicking on date link fires event', async () => {
    const stub = sinon.stub();
    element.addEventListener('comment-anchor-tap', stub);
    await element.updateComplete;

    const dateEl = queryAndAssert<HTMLSpanElement>(element, '.date');
    dateEl.click();

    assert.isTrue(stub.called);
    assert.deepEqual(stub.lastCall.args[0].detail, {
      side: 'REVISION',
      number: element.comment!.line,
    });
  });

  test('comment message sets messageText only when empty', async () => {
    element.changeNum = 1 as NumericChangeId;
    element.messageText = '';
    element.comment = {
      ...createComment(),
      author: {
        name: 'Mr. Peanutbutter',
        email: 'tenn1sballchaser@aol.com' as EmailAddress,
      },
      line: 5,
      path: 'test',
      savingState: SavingState.OK,
      message: 'hello world',
    };
    element.editing = true;
    await element.updateComplete;
    // messageText was empty so overwrite the message now
    assert.equal(element.messageText, 'hello world');

    element.comment.message = 'new message';
    await element.updateComplete;
    // messageText was already set so do not overwrite it
    assert.equal(element.messageText, 'hello world');
  });

  test('comment message sets messageText when not edited', async () => {
    element.changeNum = 1 as NumericChangeId;
    element.messageText = 'Some text';
    element.comment = {
      ...createComment(),
      author: {
        name: 'Mr. Peanutbutter',
        email: 'tenn1sballchaser@aol.com' as EmailAddress,
      },
      line: 5,
      path: 'test',
      savingState: SavingState.OK,
      message: 'hello world',
    };
    element.editing = true;
    await element.updateComplete;
    // messageText was empty so overwrite the message now
    assert.equal(element.messageText, 'hello world');

    element.comment.message = 'new message';
    await element.updateComplete;
    // messageText was already set so do not overwrite it
    assert.equal(element.messageText, 'hello world');
  });

  test('delete comment', async () => {
    element.changeNum = 42 as NumericChangeId;
    element.isAdmin = true;
    await element.updateComplete;

    const deleteButton = queryAndAssert<GrButton>(element, '.action.delete');
    deleteButton.click();
    await element.updateComplete;

    assertIsDefined(element.confirmDeleteModal, 'confirmDeleteModal');
    const dialog = queryAndAssert<GrConfirmDeleteCommentDialog>(
      element.confirmDeleteModal,
      '#confirmDeleteCommentDialog'
    );
    dialog.message = 'removal reason';
    await element.updateComplete;

    const stub = stubRestApi('deleteComment').returns(
      Promise.resolve(createComment())
    );
    element.handleConfirmDeleteComment();
    assert.isTrue(
      stub.calledWith(42, 1, 'baf0414d_60047215', 'removal reason')
    );
  });

  suite('gr-comment draft tests', () => {
    setup(async () => {
      element.changeNum = 42 as NumericChangeId;
      element.comment = {
        ...createComment(),
        savingState: SavingState.OK,
        path: '/path/to/file',
        line: 5,
      };
    });

    test('isSaveDisabled', async () => {
      element.unresolved = true;
      element.comment = {...createComment(), unresolved: true};
      element.messageText = 'asdf';
      await element.updateComplete;
      assert.isFalse(element.isSaveDisabled());

      element.messageText = '';
      await element.updateComplete;
      assert.isTrue(element.isSaveDisabled());

      // After changing the 'resolved' state of the comment the 'Save' button
      // should stay disabled, if the message is empty.
      element.unresolved = false;
      await element.updateComplete;
      assert.isTrue(element.isSaveDisabled());

      element.comment = {...element.comment, savingState: SavingState.SAVING};
      await element.updateComplete;
      assert.isTrue(element.isSaveDisabled());
    });

    test('focuses textarea when editing is set to true', async () => {
      const spy = sinon.spy(GrSuggestionTextarea.prototype, 'putCursorAtEnd');
      try {
        element.comment = createDraft();
        element.editing = false;
        await element.updateComplete;

        element.editing = true;
        await element.updateComplete;
        // focusTextarea is async, wait for it to complete.
        await new Promise(resolve => setTimeout(resolve, 0));

        assert.isTrue(spy.called);
      } finally {
        spy.restore();
      }
    });

    test('ctrl+s saves comment', async () => {
      const spy = sinon.stub(element, 'save');
      element.messageText = 'is that the horse from horsing around??';
      element.editing = true;
      await element.updateComplete;
      pressKey(element.textarea!, 's', Modifier.CTRL_KEY);
      assert.isTrue(spy.called);
    });

    suite('ctrl+ENTER  ', () => {
      test('saves comment', async () => {
        const spy = sinon.stub(element, 'save');
        element.messageText = 'is that the horse from horsing around??';
        element.editing = true;
        await element.updateComplete;
        pressKey(element.textarea!, Key.ENTER, Modifier.CTRL_KEY);
        assert.isTrue(spy.called);
      });
      test('propagates on patchset comment', async () => {
        const event = new KeyboardEvent('keydown', {
          key: Key.ENTER,
          ctrlKey: true,
        });
        const stopPropagationStub = sinon.stub(event, 'stopPropagation');
        element.permanentEditingMode = true;
        element.messageText = 'is that the horse from horsing around??';
        element.editing = true;
        await element.updateComplete;
        element.dispatchEvent(event);
        assert.isFalse(stopPropagationStub.called);
      });
      test('does not propagate on normal comment', async () => {
        const event = new KeyboardEvent('keydown', {
          key: Key.ENTER,
          ctrlKey: true,
        });
        const stopPropagationStub = sinon.stub(event, 'stopPropagation');
        element.messageText = 'is that the horse from horsing around??';
        element.editing = true;
        await element.updateComplete;
        element.dispatchEvent(event);
        assert.isTrue(stopPropagationStub.called);
      });
    });

    test('save', async () => {
      const savePromise = mockPromise<DraftInfo>();
      const stub = sinon.stub(commentsModel, 'saveDraft').returns(savePromise);

      element.comment = createDraft();
      element.editing = true;
      await element.updateComplete;
      const textToSave = 'something, not important';
      element.messageText = textToSave;
      element.unresolved = true;
      await element.updateComplete;

      element.save();

      await element.updateComplete;
      waitUntilCalled(stub, 'saveDraft()');
      assert.equal(stub.lastCall.firstArg.message, textToSave);
      assert.equal(stub.lastCall.firstArg.unresolved, true);
      assert.isFalse(element.editing);

      savePromise.resolve();
      await element.updateComplete;

      assert.isFalse(element.editing);
    });

    test('previewing formatting triggers save', async () => {
      element.permanentEditingMode = true;

      const saveStub = sinon.stub(element, 'save').returns(Promise.resolve());

      element.comment = createDraft();
      element.editing = true;
      element.messageText = 'something, not important';
      await element.updateComplete;

      assert.isFalse(saveStub.called);

      queryAndAssert<GrButton>(element, '.save').click();

      assert.isTrue(saveStub.called);
    });

    test('save failed', async () => {
      sinon.stub(commentsModel, 'saveDraft').returns(
        Promise.resolve({
          ...createNewDraft(),
          message: 'something, not important',
          unresolved: true,
          savingState: SavingState.ERROR,
        })
      );

      element.comment = createNewDraft({
        message: '',
        unresolved: true,
      });
      element.unresolved = true;
      element.editing = true;
      await element.updateComplete;
      element.messageText = 'something, not important';
      await element.updateComplete;

      element.save();
      assert.isFalse(element.editing);

      await waitUntil(() => element.hasAttribute('error'));
      assert.isTrue(element.editing);
    });

    test('discard', async () => {
      const discardPromise = mockPromise<void>();
      const stub = sinon
        .stub(commentsModel, 'discardDraft')
        .returns(discardPromise);

      element.comment = createDraft();
      element.editing = true;
      await element.updateComplete;

      element.discard();

      await element.updateComplete;
      waitUntilCalled(stub, 'discardDraft()');
      assert.equal(stub.lastCall.firstArg, element.comment.id);
      assert.isFalse(element.editing);

      discardPromise.resolve();
      await element.updateComplete;

      assert.isFalse(element.editing);
    });

    test('resolved comment state indicated by checkbox', async () => {
      const saveStub = sinon.stub(commentsModel, 'saveDraft');
      element.comment = {
        ...createComment(),
        savingState: SavingState.OK,
        unresolved: false,
      };
      await element.updateComplete;

      let checkbox = queryAndAssert<HTMLInputElement>(
        element,
        '#resolvedCheckbox'
      );
      assert.isTrue(checkbox.checked);

      checkbox.click();
      await element.updateComplete;

      checkbox = queryAndAssert<HTMLInputElement>(element, '#resolvedCheckbox');
      assert.isFalse(checkbox.checked);

      assert.isTrue(saveStub.called);
    });

    test('clicking resolved checkbox fills message text', async () => {
      element.comment = {
        ...createComment(),
        savingState: SavingState.OK,
        unresolved: false,
      };
      element.editing = true;
      await element.updateComplete;

      element.messageText = '';
      await element.updateComplete;

      let checkbox = queryAndAssert<HTMLInputElement>(
        element,
        '#resolvedCheckbox'
      );
      assert.isTrue(checkbox.checked);
      assert.equal(element.messageText, '');

      checkbox.click();
      await element.updateComplete;

      checkbox = queryAndAssert<HTMLInputElement>(element, '#resolvedCheckbox');
      assert.isFalse(checkbox.checked);
      assert.equal(element.messageText, 'Marked as unresolved.');
    });

    test('saving empty text calls discard()', async () => {
      const saveStub = sinon.stub(commentsModel, 'saveDraft');
      const discardStub = sinon.stub(commentsModel, 'discardDraft');
      element.comment = createDraft();
      element.editing = true;
      await element.updateComplete;

      element.messageText = '';
      await element.updateComplete;

      await element.save();
      assert.isTrue(discardStub.called);
      assert.isFalse(saveStub.called);
    });

    test('converting to input for empty text calls discard()', async () => {
      const saveStub = sinon.stub(commentsModel, 'saveDraft');
      const discardStub = sinon.stub(commentsModel, 'discardDraft');
      element.comment = createDraft();
      element.editing = true;
      await element.updateComplete;

      element.messageText = '';
      await element.updateComplete;

      await element.convertToCommentInputAndOrDiscard();
      assert.isTrue(discardStub.called);
      assert.isFalse(saveStub.called);
    });

    test('save clears is_ai for AI draft', async () => {
      const savePromise = mockPromise<DraftInfo>();
      const saveStub = sinon
        .stub(commentsModel, 'saveDraft')
        .returns(savePromise);
      element.comment = {
        ...createDraft(),
        is_ai: true,
      };
      element.editing = true;
      await element.updateComplete;
      queryAndAssert(element, '.headerLeft gr-icon.ai-icon');
      element.messageText = 'human edited message';
      await element.updateComplete;

      const saveDone = element.save();
      await element.updateComplete;
      await waitUntilCalled(saveStub, 'saveDraft()');
      assert.isFalse(saveStub.lastCall.firstArg.is_ai);

      savePromise.resolve({...createDraft(), message: 'human edited message'});
      await saveDone;
      await element.updateComplete;
      assert.isUndefined(element.comment?.is_ai);
      assert.isUndefined(query(element, '.headerLeft gr-icon.ai-icon'));
    });

    test('toggling resolved on unedited AI draft preserves is_ai', async () => {
      const savePromise = mockPromise<DraftInfo>();
      const saveStub = sinon
        .stub(commentsModel, 'saveDraft')
        .returns(savePromise);
      element.comment = {
        ...createDraft(),
        unresolved: false,
        is_ai: true,
      };
      await element.updateComplete;
      queryAndAssert(element, '.headerLeft gr-icon.ai-icon');

      const checkbox = queryAndAssert<HTMLInputElement>(
        element,
        '#resolvedCheckbox'
      );
      checkbox.click();
      await element.updateComplete;
      await waitUntilCalled(saveStub, 'saveDraft()');
      assert.isTrue(saveStub.lastCall.firstArg.unresolved);
      assert.isTrue(saveStub.lastCall.firstArg.is_ai);

      savePromise.resolve({
        ...createDraft(),
        unresolved: true,
        is_ai: true,
      });
      await waitUntil(() => element.comment?.unresolved === true);
      await element.updateComplete;
      assert.isTrue(element.comment?.is_ai);
      queryAndAssert(element, '.headerLeft gr-icon.ai-icon');
    });

    test('retry save after failure still clears is_ai', async () => {
      const saveStub = sinon.stub(commentsModel, 'saveDraft');
      saveStub.onFirstCall().returns(
        Promise.resolve({
          ...createDraft(),
          message: 'human edited message',
          is_ai: true,
          savingState: SavingState.ERROR,
        })
      );
      saveStub.onSecondCall().returns(
        Promise.resolve({
          ...createDraft(),
          message: 'human edited message',
          savingState: SavingState.OK,
        })
      );
      element.comment = {
        ...createDraft(),
        is_ai: true,
      };
      element.editing = true;
      await element.updateComplete;
      element.messageText = 'human edited message';
      await element.updateComplete;

      await element.save();
      await element.updateComplete;
      assert.isFalse(saveStub.firstCall.firstArg.is_ai);
      assert.isTrue(element.editing);

      await element.save();
      await element.updateComplete;
      assert.isFalse(saveStub.secondCall.firstArg.is_ai);
      assert.isFalse(element.editing);
    });

    test('cancel after autoSave restores is_ai on AI draft', async () => {
      const saveStub = sinon.stub(commentsModel, 'saveDraft');
      saveStub.onFirstCall().returns(
        Promise.resolve({
          ...createDraft(),
          message: 'human edited message',
          savingState: SavingState.OK,
        })
      );
      saveStub.onSecondCall().returns(
        Promise.resolve({
          ...createDraft(),
          is_ai: true,
          savingState: SavingState.OK,
        })
      );
      element.comment = {
        ...createDraft(),
        is_ai: true,
      };
      element.editing = true;
      await element.updateComplete;
      element.messageText = 'human edited message';
      await element.updateComplete;

      await element.autoSave();
      assert.isFalse(saveStub.firstCall.firstArg.is_ai);
      element.comment = {
        ...createDraft(),
        message: 'human edited message',
        savingState: SavingState.OK,
      };
      await element.updateComplete;

      element.cancel();
      await waitUntil(() => saveStub.calledTwice);
      assert.equal(saveStub.secondCall.firstArg.message, createDraft().message);
      assert.isTrue(saveStub.secondCall.firstArg.is_ai);
    });

    test('convertToCommentInputAndOrDiscard clears is_ai for AI draft', async () => {
      element.comment = {
        ...createDraft(),
        is_ai: true,
      };
      element.editing = true;
      await element.updateComplete;
      element.messageText = 'human edited message';
      await element.updateComplete;

      const input = await element.convertToCommentInputAndOrDiscard();
      assert.isDefined(input);
      assert.isFalse(input?.is_ai);
    });

    async function setupEditDuringInFlightSave() {
      const savePromise1 = mockPromise<DraftInfo>();
      const savePromise2 = mockPromise<DraftInfo>();
      const saveStub = sinon.stub(commentsModel, 'saveDraft');
      saveStub.onFirstCall().returns(savePromise1);
      saveStub.onSecondCall().returns(savePromise2);

      element.comment = {
        ...createDraft(),
        message: 'AI draft',
        is_ai: true,
      };
      element.editing = true;
      await element.updateComplete;
      element.messageText = 'human edited message';
      await element.updateComplete;

      const saveDone = element.save();
      await waitUntilCalled(saveStub, 'saveDraft()');
      assert.isFalse(saveStub.firstCall.firstArg.is_ai);
      assert.isFalse(element.editing);

      // Simulate commentsModel's optimistic SAVING state and clicking Edit
      // before the in-flight save resolves.
      element.comment = {
        ...createDraft(),
        message: 'human edited message',
        savingState: SavingState.SAVING,
      };
      await element.updateComplete;
      element.edit();
      await element.updateComplete;
      assert.isTrue(element.editing);

      savePromise1.resolve({
        ...createDraft(),
        message: 'human edited message',
        savingState: SavingState.OK,
      });
      await saveDone;
      await element.updateComplete;
      return {saveStub, savePromise2};
    }

    test('clicking edit during in-flight save refreshes editingBaseline', async () => {
      const {saveStub, savePromise2} = await setupEditDuringInFlightSave();

      // Saving the old AI text while still in edit mode must not resurrect is_ai.
      element.messageText = 'AI draft';
      await element.updateComplete;
      const saveDone2 = element.save();
      await waitUntil(() => saveStub.calledTwice);
      assert.isUndefined(saveStub.secondCall.firstArg.is_ai);

      savePromise2.resolve({
        ...createDraft(),
        message: 'AI draft',
        savingState: SavingState.OK,
      });
      await saveDone2;
    });

    test('reverting to AI text during in-flight save does not resurrect is_ai', async () => {
      const savePromise1 = mockPromise<DraftInfo>();
      const savePromise2 = mockPromise<DraftInfo>();
      const saveStub = sinon.stub(commentsModel, 'saveDraft');
      saveStub.onFirstCall().returns(savePromise1);
      saveStub.onSecondCall().returns(savePromise2);

      element.comment = {
        ...createDraft(),
        message: 'AI draft',
        is_ai: true,
      };
      element.editing = true;
      await element.updateComplete;
      element.messageText = 'human edited message';
      await element.updateComplete;

      const saveDone = element.save();
      await waitUntilCalled(saveStub, 'saveDraft()');
      assert.isFalse(saveStub.firstCall.firstArg.is_ai);
      assert.isFalse(element.editing);

      // Click Edit and revert messageText back to 'AI draft' before the first
      // rawSave() resolves so the while loop runs a second rawSave().
      element.comment = {
        ...createDraft(),
        message: 'human edited message',
        savingState: SavingState.SAVING,
      };
      await element.updateComplete;
      element.edit();
      await element.updateComplete;
      element.messageText = 'AI draft';
      await element.updateComplete;

      savePromise1.resolve({
        ...createDraft(),
        message: 'human edited message',
        savingState: SavingState.OK,
      });
      await waitUntil(() => saveStub.calledTwice);
      assert.equal(saveStub.secondCall.firstArg.message, 'AI draft');
      assert.isUndefined(saveStub.secondCall.firstArg.is_ai);

      savePromise2.resolve({
        ...createDraft(),
        message: 'AI draft',
        savingState: SavingState.OK,
      });
      await saveDone;
    });

    test('clicking edit during in-flight save refreshes originalMessage', async () => {
      await setupEditDuringInFlightSave();

      // Verify originalMessage was synced to the completed save ('human edited message').
      element.messageText = 'temporary edit';
      await element.updateComplete;
      element.cancel();
      await element.updateComplete;
      assert.equal(element.messageText, 'human edited message');
    });

    test('swapping comment id in permanentEditingMode resets editingBaseline', async () => {
      const permanentElement = await fixture<GrComment>(
        html`<gr-comment
          permanent-editing-mode
          .account=${account}
          .comment=${{
            ...createDraft(),
            id: 'ai-patchset-draft' as UrlEncodedCommentId,
            path: SpecialFilePath.PATCHSET_LEVEL_COMMENTS,
            message: 'AI review summary',
            is_ai: true,
          }}
        ></gr-comment>`
      );
      await permanentElement.updateComplete;
      assert.isTrue(permanentElement.editing);

      // Simulate discarding the patchset-level AI draft and replacing it with
      // a fresh empty draft while editing remains true.
      permanentElement.comment = {
        ...createNewDraft(),
        path: SpecialFilePath.PATCHSET_LEVEL_COMMENTS,
        message: '',
      };
      await permanentElement.updateComplete;
      permanentElement.messageText = 'AI review summary';
      await permanentElement.updateComplete;

      const input = await permanentElement.convertToCommentInputAndOrDiscard();
      assert.isDefined(input);
      assert.isUndefined(input?.is_ai);
    });

    test('toggling resolved on AI draft with fix_suggestions preserves is_ai when ML_SUGGESTED_EDIT_V2 is off', async () => {
      stubFlags('isEnabled')
        .withArgs(KnownExperimentId.ML_SUGGESTED_EDIT_V2)
        .returns(false);
      const fixSuggestion: FixSuggestionInfo = {
        description: 'AI fix',
        fix_id: 'fix-1' as FixId,
        replacements: [
          {
            path: 'abc.txt',
            range: {
              start_line: 1,
              start_character: 0,
              end_line: 1,
              end_character: 4,
            },
            replacement: 'fixed',
          },
        ],
      };
      const savePromise = mockPromise<DraftInfo>();
      const saveStub = sinon
        .stub(commentsModel, 'saveDraft')
        .returns(savePromise);
      element.comment = {
        ...createDraft(),
        unresolved: false,
        is_ai: true,
        fix_suggestions: [fixSuggestion],
      };
      await element.updateComplete;

      const checkbox = queryAndAssert<HTMLInputElement>(
        element,
        '#resolvedCheckbox'
      );
      checkbox.click();
      await element.updateComplete;
      await waitUntilCalled(saveStub, 'saveDraft()');
      assert.isTrue(saveStub.lastCall.firstArg.unresolved);
      assert.isTrue(saveStub.lastCall.firstArg.is_ai);
      assert.deepEqual(saveStub.lastCall.firstArg.fix_suggestions, [
        fixSuggestion,
      ]);

      savePromise.resolve({
        ...createDraft(),
        unresolved: true,
        is_ai: true,
        fix_suggestions: [fixSuggestion],
      });
      await waitUntil(() => element.comment?.unresolved === true);
      await element.updateComplete;
      assert.isTrue(element.comment?.is_ai);
      queryAndAssert(element, '.headerLeft gr-icon.ai-icon');
    });

    function createTestFixSuggestions(): {
      originalFix: FixSuggestionInfo;
      editedFix: FixSuggestionInfo;
    } {
      const originalFix: FixSuggestionInfo = {
        description: 'AI fix',
        fix_id: 'fix-1' as FixId,
        replacements: [
          {
            path: 'abc.txt',
            range: {
              start_line: 1,
              start_character: 0,
              end_line: 1,
              end_character: 4,
            },
            replacement: 'ai_code',
          },
        ],
      };
      const editedFix: FixSuggestionInfo = {
        ...originalFix,
        replacements: [
          {
            ...originalFix.replacements[0],
            replacement: 'human_code',
          },
        ],
      };
      return {originalFix, editedFix};
    }

    test('editing fix suggestion via generated-suggestion-changed clears is_ai', async () => {
      const {originalFix, editedFix} = createTestFixSuggestions();
      const saveStub = sinon.stub(commentsModel, 'saveDraft').resolves({
        ...createDraft(),
        fix_suggestions: [editedFix],
        savingState: SavingState.OK,
      });
      element.initiallyCollapsed = false;
      element.comment = {
        ...createDraft(),
        is_ai: true,
        fix_suggestions: [originalFix],
      };
      await element.updateComplete;

      const fixSuggestionsEl = queryAndAssert(element, 'gr-fix-suggestions');
      // gr-fix-suggestions mutates comment.fix_suggestions in place before firing.
      element.comment.fix_suggestions = [editedFix];
      fixSuggestionsEl.dispatchEvent(
        new CustomEvent('generated-suggestion-changed', {
          bubbles: true,
          detail: {suggestions: [editedFix]},
        })
      );
      await waitUntilCalled(saveStub, 'saveDraft()');
      assert.equal(saveStub.lastCall.firstArg.message, createDraft().message);
      assert.isFalse(saveStub.lastCall.firstArg.unresolved);
      assert.isFalse(saveStub.lastCall.firstArg.is_ai);
      assert.deepEqual(saveStub.lastCall.firstArg.fix_suggestions, [editedFix]);
    });

    test('editing fix suggestion via generated-suggestion-changed is ignored while saving', async () => {
      const {originalFix, editedFix} = createTestFixSuggestions();
      const saveStub = sinon.stub(commentsModel, 'saveDraft');
      element.initiallyCollapsed = false;
      element.comment = {
        ...createDraft(),
        is_ai: true,
        fix_suggestions: [originalFix],
        savingState: SavingState.SAVING,
      };
      await element.updateComplete;

      const fixSuggestionsEl = queryAndAssert(element, 'gr-fix-suggestions');
      fixSuggestionsEl.dispatchEvent(
        new CustomEvent('generated-suggestion-changed', {
          bubbles: true,
          detail: {suggestions: [editedFix]},
        })
      );
      await element.updateComplete;
      assert.isFalse(saveStub.called);
    });

    test('retry save after failed fix-suggestion edit still clears is_ai', async () => {
      stubFlags('isEnabled')
        .withArgs(KnownExperimentId.ML_SUGGESTED_EDIT_V2)
        .returns(true);
      const {originalFix, editedFix} = createTestFixSuggestions();
      const saveStub = sinon.stub(commentsModel, 'saveDraft');
      saveStub.onFirstCall().resolves({
        ...createDraft(),
        fix_suggestions: [editedFix],
        is_ai: true,
        savingState: SavingState.ERROR,
      });
      saveStub.onSecondCall().resolves({
        ...createDraft(),
        fix_suggestions: [editedFix],
        savingState: SavingState.OK,
      });

      element.comment = {
        ...createDraft(),
        is_ai: true,
        fix_suggestions: [originalFix],
      };
      element.editing = true;
      await element.updateComplete;
      element.generatedFixSuggestion = editedFix;
      element.previewedGeneratedFixSuggestion = editedFix;

      await element.save();
      assert.isFalse(saveStub.firstCall.firstArg.is_ai);
      assert.isTrue(element.editing);

      await element.save();
      assert.isFalse(saveStub.secondCall.firstArg.is_ai);
      assert.isFalse(element.editing);
    });

    test('unchecking generateSuggestCheckbox and canceling before autoSave preserves fix_suggestions and is_ai', async () => {
      const clock = sinon.useFakeTimers();
      try {
        stubFlags('isEnabled')
          .withArgs(KnownExperimentId.ML_SUGGESTED_EDIT_V2)
          .returns(true);
        const {originalFix} = createTestFixSuggestions();
        const saveStub = sinon.stub(commentsModel, 'saveDraft');
        const storage = testResolver(storageServiceToken);

        element.comment = {
          ...createDraft(),
          is_ai: true,
          fix_suggestions: [originalFix],
        };
        sinon.stub(element, 'showGeneratedSuggestion').returns(true);
        element.generateSuggestion = true;
        element.generatedFixSuggestion = originalFix;
        element.previewedGeneratedFixSuggestion = originalFix;
        element.editing = true;
        await element.updateComplete;

        const checkbox = queryAndAssert<HTMLElement>(
          element,
          '#generateSuggestCheckbox'
        );
        checkbox.click();
        await element.updateComplete;
        assert.isFalse(element.generateSuggestion);
        assert.equal(
          storage.getEditableContentItem(
            ENABLE_GENERATE_SUGGESTION_STORAGE_KEY + element.comment.id
          )?.message,
          'false'
        );

        queryAndAssert<HTMLElement>(element, '.cancel').click();
        await element.updateComplete;
        clock.tick(2 * AUTO_SAVE_DEBOUNCE_DELAY_MS);
        await element.updateComplete;

        assert.isFalse(saveStub.called);
        assert.isFalse(element.editing);
        assert.isTrue(element.generateSuggestion);
        assert.equal(
          storage.getEditableContentItem(
            ENABLE_GENERATE_SUGGESTION_STORAGE_KEY + element.comment.id
          )?.message,
          'true'
        );
        assert.isTrue(element.comment?.is_ai);
        assert.deepEqual(element.comment?.fix_suggestions, [originalFix]);
      } finally {
        clock.restore();
      }
    });

    test('no-op Edit then Cancel on AI draft with multiple fix_suggestions preserves all fix_suggestions and is_ai', async () => {
      stubFlags('isEnabled')
        .withArgs(KnownExperimentId.ML_SUGGESTED_EDIT_V2)
        .returns(true);
      const {originalFix, editedFix} = createTestFixSuggestions();
      const secondFix: FixSuggestionInfo = {
        ...editedFix,
        fix_id: 'fix-2' as FixId,
      };
      const saveStub = sinon.stub(commentsModel, 'saveDraft');

      element.comment = {
        ...createDraft(),
        is_ai: true,
        fix_suggestions: [originalFix, secondFix],
      };
      sinon.stub(element, 'showGeneratedSuggestion').returns(true);
      element.generateSuggestion = true;
      assert.isUndefined(element.generatedFixSuggestion);
      assert.isUndefined(element.previewedGeneratedFixSuggestion);
      element.editing = true;
      await element.updateComplete;

      queryAndAssert<HTMLElement>(element, '.cancel').click();
      await element.updateComplete;

      assert.isFalse(saveStub.called);
      assert.isFalse(element.editing);
      assert.isUndefined(element.generatedFixSuggestion);
      assert.isUndefined(element.previewedGeneratedFixSuggestion);
      assert.isTrue(element.comment?.is_ai);
      assert.deepEqual(element.comment?.fix_suggestions, [
        originalFix,
        secondFix,
      ]);
    });

    test('edited fix suggestion is not overwritten by generateSuggestEdit after resolved toggle, cancel, or typo save', async () => {
      stubFlags('isEnabled')
        .withArgs(KnownExperimentId.ML_SUGGESTED_EDIT_V2)
        .returns(true);
      const suggestionsService = testResolver(suggestionsServiceToken);
      const generateStub = sinon.stub(
        suggestionsService,
        'generateSuggestedFixForComment'
      );
      const {originalFix, editedFix} = createTestFixSuggestions();
      const saveStub = sinon
        .stub(commentsModel, 'saveDraft')
        .callsFake(async draft => {
          return {
            ...draft,
            savingState: SavingState.OK,
          };
        });

      element.initiallyCollapsed = false;
      element.comment = {
        ...createDraft(),
        is_ai: true,
        fix_suggestions: [originalFix],
      };
      await element.updateComplete;

      const fixSuggestionsEl = queryAndAssert(element, 'gr-fix-suggestions');
      element.comment.fix_suggestions = [editedFix];
      fixSuggestionsEl.dispatchEvent(
        new CustomEvent('generated-suggestion-changed', {
          bubbles: true,
          detail: {suggestions: [editedFix]},
        })
      );
      await waitUntilCalled(saveStub, 'saveDraft()');
      element.comment = {
        ...createDraft(),
        fix_suggestions: [editedFix],
        savingState: SavingState.OK,
      };
      await element.updateComplete;

      // Resolved toggle triggers save().
      queryAndAssert<HTMLInputElement>(element, '#resolvedCheckbox').click();
      await waitUntil(() => saveStub.callCount === 2);
      element.comment = {
        ...createDraft(),
        unresolved: true,
        fix_suggestions: [editedFix],
        savingState: SavingState.OK,
      };
      await element.updateComplete;

      // Cancel after editing message.
      element.editing = true;
      await element.updateComplete;
      element.messageText = 'temporary';
      await element.updateComplete;
      queryAndAssert<HTMLElement>(element, '.cancel').click();
      await element.updateComplete;

      // Typo save.
      element.editing = true;
      await element.updateComplete;
      element.messageText = 'fixed typo';
      await element.updateComplete;
      await element.save();
      await element.updateComplete;

      // Re-entering edit mode and editing text must not call generateSuggestEdit.
      sinon.stub(element, 'showGeneratedSuggestion').returns(true);
      element.generateSuggestion = true;
      element.editing = true;
      element.messageText = 'another edit';
      await element.updateComplete;
      await element.generateSuggestEdit();

      assert.isFalse(generateStub.called);
    });

    test('unchecking generateSuggestCheckbox during in-flight save is not dropped', async () => {
      stubFlags('isEnabled')
        .withArgs(KnownExperimentId.ML_SUGGESTED_EDIT_V2)
        .returns(true);
      const {originalFix} = createTestFixSuggestions();
      const savePromise1 = mockPromise<DraftInfo>();
      const savePromise2 = mockPromise<DraftInfo>();
      const saveStub = sinon.stub(commentsModel, 'saveDraft');
      saveStub.onFirstCall().returns(savePromise1);
      saveStub.onSecondCall().returns(savePromise2);

      element.comment = {
        ...createDraft(),
        is_ai: true,
        fix_suggestions: [originalFix],
      };
      sinon.stub(element, 'showGeneratedSuggestion').returns(true);
      element.generateSuggestion = true;
      element.generatedFixSuggestion = originalFix;
      element.previewedGeneratedFixSuggestion = originalFix;
      element.editing = true;
      await element.updateComplete;
      element.messageText = 'human edited message';
      await element.updateComplete;

      const saveDone = element.save();
      await waitUntilCalled(saveStub, 'saveDraft()');
      assert.isFalse(saveStub.firstCall.firstArg.is_ai);

      // Click Edit and uncheck generateSuggestCheckbox while first rawSave is in-flight.
      element.comment = {
        ...createDraft(),
        message: 'human edited message',
        fix_suggestions: [originalFix],
        savingState: SavingState.SAVING,
      };
      await element.updateComplete;
      element.edit();
      await element.updateComplete;
      assert.isTrue(element.editing);

      queryAndAssert<HTMLElement>(element, '#generateSuggestCheckbox').click();
      await element.updateComplete;
      assert.isFalse(element.generateSuggestion);

      savePromise1.resolve({
        ...createDraft(),
        message: 'human edited message',
        fix_suggestions: [originalFix],
        savingState: SavingState.OK,
      });
      await waitUntil(() => saveStub.calledTwice);
      assert.isUndefined(saveStub.secondCall.firstArg.fix_suggestions);

      savePromise2.resolve({
        ...createDraft(),
        message: 'human edited message',
        savingState: SavingState.OK,
      });
      await saveDone;
      assert.isUndefined(element.comment?.fix_suggestions);
    });
  });

  suite('auto saving', () => {
    let clock: sinon.SinonFakeTimers;
    let savePromise: MockPromise<DraftInfo>;
    let saveStub: SinonStubbedMember<CommentsModel['saveDraft']>;

    setup(async () => {
      clock = sinon.useFakeTimers();
      savePromise = mockPromise<DraftInfo>();
      saveStub = sinon.stub(commentsModel, 'saveDraft').returns(savePromise);

      element.comment = createNewDraft();
      element.editing = true;
      await element.updateComplete;
    });

    teardown(() => {
      clock.restore();
      sinon.restore();
    });

    test('basic auto saving', async () => {
      const textarea = queryAndAssert<HTMLElement>(element, '#editTextarea');
      dispatch(textarea, 'text-changed', {value: 'some new text  '});

      clock.tick(AUTO_SAVE_DEBOUNCE_DELAY_MS / 2);
      assert.isFalse(saveStub.called);

      clock.tick(AUTO_SAVE_DEBOUNCE_DELAY_MS);
      assert.isTrue(saveStub.called);
      assert.equal(
        saveStub.firstCall.firstArg.message,
        'some new text  '.trimEnd()
      );
    });

    test('saving while auto saving', async () => {
      saveStub.reset();
      const autoSavePromise = mockPromise<DraftInfo>();
      saveStub.onCall(0).returns(autoSavePromise);
      saveStub.onCall(1).returns(savePromise);

      const textarea = queryAndAssert<HTMLElement>(element, '#editTextarea');
      dispatch(textarea, 'text-changed', {value: 'auto save text'});

      clock.tick(2 * AUTO_SAVE_DEBOUNCE_DELAY_MS);
      assert.equal(saveStub.callCount, 1);
      assert.equal(saveStub.firstCall.firstArg.message, 'auto save text');

      element.messageText = 'actual save text';
      const save = element.save();
      await element.updateComplete;
      // First wait for the auto saving to finish.
      assert.equal(saveStub.callCount, 1);

      autoSavePromise.resolve({
        ...element.comment,
        savingState: SavingState.OK,
        message: 'auto save text',
        id: 'exp123' as UrlEncodedCommentId,
        updated: '2018-02-13 22:48:48.018000000' as Timestamp,
      });
      savePromise.resolve({
        ...element.comment,
        savingState: SavingState.OK,
        message: 'actual save text',
        id: 'exp123' as UrlEncodedCommentId,
        updated: '2018-02-13 22:48:49.018000000' as Timestamp,
      });
      await save;
      // Only then save.
      assert.equal(saveStub.callCount, 2);
      assert.equal(saveStub.lastCall.firstArg.message, 'actual save text');
      assert.equal(saveStub.lastCall.firstArg.id, 'exp123');
    });
  });

  suite('handleTextChangedForAutocomplete', () => {
    test('foo -> foo with asdf', async () => {
      const ctx = {draftContent: 'foo', commentCompletion: 'asdf'};
      element.autocompleteHint = ctx;
      element.autocompleteCache.set(ctx);
      element.messageText = 'foo';
      element.handleTextChangedForAutocomplete();
      assert.equal(element.autocompleteHint.commentCompletion, 'asdf');
    });

    test('foo -> bar with asdf', async () => {
      const ctx = {draftContent: 'foo', commentCompletion: 'asdf'};
      element.autocompleteHint = ctx;
      element.autocompleteCache.set(ctx);
      element.messageText = 'bar';
      element.handleTextChangedForAutocomplete();
      assert.isUndefined(element.autocompleteHint);
    });

    test('foo -> foofoo with asdf', async () => {
      const ctx = {draftContent: 'foo', commentCompletion: 'asdf'};
      element.autocompleteHint = ctx;
      element.autocompleteCache.set(ctx);
      element.messageText = 'foofoo';
      element.handleTextChangedForAutocomplete();
      assert.isUndefined(element.autocompleteHint);
    });

    test('foo -> foofoo with foomore', async () => {
      const ctx = {draftContent: 'foo', commentCompletion: 'foomore'};
      element.autocompleteHint = ctx;
      element.autocompleteCache.set(ctx);
      element.messageText = 'foofoo';
      element.handleTextChangedForAutocomplete();
      assert.equal(element.autocompleteHint.commentCompletion, 'more');
    });
  });

  suite('suggest edit', () => {
    let element: GrComment;
    setup(async () => {
      stubFlags('isEnabled').returns(true);
      const comment = {
        ...createComment(),
        author: {
          name: 'Mr. Peanutbutter',
          email: 'tenn1sballchaser@aol.com' as EmailAddress,
        },
        line: 5,
        path: 'test',
        savingState: SavingState.OK,
        message: 'hello world',
      };
      element = await fixture(
        html`<gr-comment
          .account=${account}
          .showPatchset=${true}
          .comment=${comment}
          .initiallyCollapsed=${false}
        ></gr-comment>`
      );
      element.editing = true;
    });
    test('renders suggest edit button', () => {
      assert.dom.equal(
        queryAndAssert(element, 'gr-button.suggestEdit'),
        /* HTML */ `<gr-button
          class="action suggestEdit"
          link=""
          role="button"
          tabindex="0"
          title="This button copies the text to make a suggestion"
        >
          <gr-icon icon="edit" id="icon" filled></gr-icon> Suggest Edit
        </gr-button> `
      );
    });
  });

  suite('suggested fix', () => {
    let element: GrComment;
    const generatedFixSuggestion = {
      description: 'prompt_to_edit',
      fix_id: 'ml' as FixId,
      replacements: [
        {
          path: 'google3/ts',
          range: {
            start_line: 83,
            start_character: 0,
            end_line: 83,
            end_character: 0,
          },
          replacement: "import {useUtil} from '../../../utils/use_util';\n",
        },
        {
          path: 'google3/ts',
          range: {
            start_line: 985,
            start_character: 0,
            end_line: 988,
            end_character: 0,
          },
          replacement:
            '        this.suggestionsProvider.supportedFileExtensions.includes(useUtil.getExtension(this.comment.path))) &&\n',
        },
      ],
    };
    setup(async () => {
      stubFlags('isEnabled')
        .withArgs(KnownExperimentId.ML_SUGGESTED_EDIT_V2)
        .returns(true);
    });

    test('shows suggestion count when unchecked', async () => {
      const comment: DraftInfo = {
        ...createDraft(),
        author: {
          name: 'Mr. Peanutbutter',
          email: 'tenn1sballchaser@aol.com' as EmailAddress,
        },
        line: 5,
        path: 'test',
        savingState: SavingState.OK,
        message: 'hello world',
      };
      element = await fixture(
        html`<gr-comment
          .account=${account}
          .showPatchset=${true}
          .comment=${comment}
          .initiallyCollapsed=${false}
        ></gr-comment>`
      );
      element.editing = true;
      sinon.stub(element, 'showGeneratedSuggestion').returns(true);
      element.generateSuggestion = false;
      element.generatedFixSuggestion = generatedFixSuggestion;
      await element.updateComplete;

      const label = queryAndAssert<HTMLLabelElement>(
        element,
        'label.suggestEdit'
      );
      assert.include(label.textContent, '(1)');
    });

    test('does not show spinner when loading but unchecked', async () => {
      const comment: DraftInfo = {
        ...createDraft(),
        author: {
          name: 'Mr. Peanutbutter',
          email: 'tenn1sballchaser@aol.com' as EmailAddress,
        },
        line: 5,
        path: 'test',
        savingState: SavingState.OK,
        message: 'hello world',
      };
      element = await fixture(
        html`<gr-comment
          .account=${account}
          .showPatchset=${true}
          .comment=${comment}
          .initiallyCollapsed=${false}
        ></gr-comment>`
      );
      element.editing = true;
      sinon.stub(element, 'showGeneratedSuggestion').returns(true);
      element.generateSuggestion = false;
      element.suggestionLoading = true;
      await element.updateComplete;

      const label = queryAndAssert<HTMLLabelElement>(
        element,
        'label.suggestEdit'
      );
      assert.isFalse(!!query(label, '.loadingSpin'));
    });

    test('renders suggestions in comment', async () => {
      const comment = {
        ...createComment(),
        author: {
          name: 'MitoMr. Peanutbutter',
          email: 'tenn1sballchaser@aol.com' as EmailAddress,
        },
        line: 5,
        path: 'test',
        savingState: SavingState.OK,
        message: 'hello world',
        fix_suggestions: [generatedFixSuggestion],
      };
      element = await fixture(
        html`<gr-comment
          .account=${account}
          .showPatchset=${true}
          .comment=${comment}
          .initiallyCollapsed=${false}
        ></gr-comment>`
      );
      element.editing = false;
      await element.updateComplete;
      assert.dom.equal(
        queryAndAssert(element, 'gr-fix-suggestions'),
        /* HTML */ '<gr-fix-suggestions> </gr-fix-suggestions>'
      );
    });

    test('renders suggestions in draft', async () => {
      const comment: DraftInfo = {
        ...createDraft(),
        author: {
          name: 'Mr. Peanutbutter',
          email: 'tenn1sballchaser@aol.com' as EmailAddress,
        },
        line: 5,
        path: 'test',
        savingState: SavingState.OK,
        message: 'hello world',
        fix_suggestions: [generatedFixSuggestion],
      };
      element = await fixture(
        html`<gr-comment
          .account=${account}
          .showPatchset=${true}
          .comment=${comment}
          .initiallyCollapsed=${false}
        ></gr-comment>`
      );
      element.editing = false;
      await element.updateComplete;
      assert.dom.equal(
        queryAndAssert(element, 'gr-fix-suggestions'),
        /* HTML */ '<gr-fix-suggestions> </gr-fix-suggestions>'
      );
    });

    test('doesn`t render fix_suggestion when not in draft', async () => {
      const comment: DraftInfo = {
        ...createDraft(),
        author: {
          name: 'Mr. Peanutbutter',
          email: 'tenn1sballchaser@aol.com' as EmailAddress,
        },
        line: 5,
        path: 'test',
        savingState: SavingState.OK,
        message: 'hello world',
      };
      element = await fixture(
        html`<gr-comment
          .account=${account}
          .showPatchset=${true}
          .comment=${comment}
          .initiallyCollapsed=${false}
        ></gr-comment>`
      );
      element.editing = true;
      await element.updateComplete;
      assert.isUndefined(query(element, 'gr-suggestion-diff-preview'));
    });

    test('render suggestions in draft is in editing & generatedFixSuggestions is not empty', async () => {
      const comment: DraftInfo = {
        ...createDraft(),
        author: {
          name: 'Mr. Peanutbutter',
          email: 'tenn1sballchaser@aol.com' as EmailAddress,
        },
        line: 5,
        path: 'test',
        savingState: SavingState.OK,
        message: 'hello world',
      };
      element = await fixture(
        html`<gr-comment
          .account=${account}
          .showPatchset=${true}
          .comment=${comment}
          .initiallyCollapsed=${false}
        ></gr-comment>`
      );
      element.editing = true;
      sinon.stub(element, 'showGeneratedSuggestion').returns(true);
      element.generateSuggestion = true;
      element.generatedFixSuggestion = generatedFixSuggestion;
      await element.updateComplete;
      assert.dom.equal(
        queryAndAssert(element, 'gr-suggestion-diff-preview'),
        /* HTML */ '<gr-suggestion-diff-preview id="suggestionDiffPreview"> </gr-suggestion-diff-preview>'
      );
    });

    suite('save', () => {
      const savePromise = mockPromise<DraftInfo>();
      let saveDraftStub: SinonStub;
      const textToSave = 'something, not important';
      setup(async () => {
        const comment = createDraft();
        element = await fixture(
          html`<gr-comment
            .account=${account}
            .showPatchset=${true}
            .comment=${comment}
            .initiallyCollapsed=${false}
          ></gr-comment>`
        );
        saveDraftStub = sinon
          .stub(commentsModel, 'saveDraft')
          .returns(savePromise);
        sinon.stub(element, 'showGeneratedSuggestion').returns(true);
        element.editing = true;
        await element.updateComplete;
        element.messageText = textToSave;
        element.unresolved = true;
        element.generateSuggestion = true;
        element.generatedFixSuggestion = generatedFixSuggestion;
        await element.updateComplete;
      });

      test('save fix suggestion when previewed', async () => {
        const suggestionDiffPreview = queryAndAssert<GrSuggestionDiffPreview>(
          element,
          '#suggestionDiffPreview'
        );
        suggestionDiffPreview.previewed = true;
        suggestionDiffPreview.previewLoadedFor = {
          fixSuggestionInfo: generatedFixSuggestion,
          changeNum: 42 as NumericChangeId,
          patchSet: 1 as RevisionPatchSetNum,
        };
        await element.updateComplete;
        // trigger event preview-loaded on suggestionDiffPreview with detail
        suggestionDiffPreview.dispatchEvent(
          new CustomEvent('preview-loaded', {
            bubbles: true,
            detail: {previewLoadedFor: generatedFixSuggestion},
          })
        );
        // await element.waitPreviewForGeneratedSuggestion();
        await element.updateComplete;
        element.save();
        await element.updateComplete;
        waitUntilCalled(saveDraftStub, 'saveDraft()');
        assert.equal(
          saveDraftStub.lastCall.firstArg.fix_suggestions[0]?.fix_id,
          generatedFixSuggestion.fix_id
        );
        assert.isFalse(element.editing);

        savePromise.resolve();
      });

      test("don't save fix suggestion when not previewed", async () => {
        const suggestionDiffPreview = queryAndAssert<GrSuggestionDiffPreview>(
          element,
          '#suggestionDiffPreview'
        );
        suggestionDiffPreview.previewed = false;
        await element.updateComplete;
        element.save();
        await element.updateComplete;
        waitUntilCalled(saveDraftStub, 'saveDraft()');
        assert.equal(saveDraftStub.lastCall.firstArg.message, textToSave);
        assert.equal(
          saveDraftStub.lastCall.firstArg.fix_suggestions,
          undefined
        );
        assert.isFalse(element.editing);

        savePromise.resolve();
      });
    });
  });

  suite('autocompleteComment', () => {
    setup(async () => {
      element.autocompleteEnabled = true;
      element.comment = createDraft();
      element.messageText = 'test message';
    });

    test('sets cache when response code is OK', async () => {
      const setStub = sinon
        .stub(element.autocompleteCache, 'set')
        .callThrough();
      const suggestionsService = testResolver(suggestionsServiceToken);
      const ctx = {
        draftContent: 'test message',
        commentCompletion: 'suggested completion',
        responseCode: ResponseCode.OK,
      };
      sinon.stub(suggestionsService, 'autocompleteComment').resolves(ctx);
      element.messageText = 'test message';
      await element.updateComplete;
      await element.autocompleteComment();

      assert.isTrue(setStub.calledWith(ctx));
      assert.deepInclude(element.autocompleteHint, ctx);
    });

    test('does not set cache when response code is not OK', async () => {
      const setStub = sinon
        .stub(element.autocompleteCache, 'set')
        .callThrough();
      const suggestionsService = testResolver(suggestionsServiceToken);
      const ctx = {
        draftContent: 'test message',
        commentCompletion: 'suggested completion',
        responseCode: ResponseCode.OK_LOW_CONFIDENCE,
      };
      sinon.stub(suggestionsService, 'autocompleteComment').resolves(ctx);

      await element.autocompleteComment();

      assert.isFalse(setStub.called);
      assert.isUndefined(element.autocompleteHint);
    });

    test('drops concurrent request', async () => {
      const suggestionsService = testResolver(suggestionsServiceToken);
      const promise1 = mockPromise<AutocompletionContext>();
      const stub = sinon.stub(suggestionsService, 'autocompleteComment');
      stub.onCall(0).returns(promise1);

      const p1 = element.autocompleteComment();
      assert.isTrue(stub.calledOnce);

      await element.autocompleteComment();
      assert.isTrue(stub.calledOnce);

      promise1.resolve({
        draftContent: 'test',
        commentCompletion: ' completion 1',
        responseCode: ResponseCode.OK,
      });
      await p1;
    });
  });

  suite('generateSuggestEdit', () => {
    test('drops concurrent request', async () => {
      const suggestionsService = testResolver(suggestionsServiceToken);
      const promise1 = mockPromise<FixSuggestionInfo>();
      const stub = sinon.stub(
        suggestionsService,
        'generateSuggestedFixForComment'
      );
      stub.onCall(0).returns(promise1);

      element.generateSuggestion = true;
      stubFlags('isEnabled')
        .withArgs(KnownExperimentId.ML_SUGGESTED_EDIT_V2)
        .returns(true);
      sinon.stub(element, 'showGeneratedSuggestion').returns(true);
      element.messageText = 'test message';
      await element.updateComplete;

      const p1 = element.generateSuggestEdit();
      assert.isTrue(stub.calledOnce);

      await element.generateSuggestEdit();
      assert.isTrue(stub.calledOnce);

      promise1.resolve({
        description: 'suggestion 1',
        fix_id: '1' as FixId,
        replacements: [],
      });
      await p1;
    });

    test('calls service even when generateSuggestion is false', async () => {
      const suggestionsService = testResolver(suggestionsServiceToken);
      const stub = sinon.stub(
        suggestionsService,
        'generateSuggestedFixForComment'
      );

      element.generateSuggestion = false;
      stubFlags('isEnabled')
        .withArgs(KnownExperimentId.ML_SUGGESTED_EDIT_V2)
        .returns(true);
      sinon.stub(element, 'showGeneratedSuggestion').returns(true);
      element.messageText = 'test message';
      await element.updateComplete;

      await element.generateSuggestEdit();
      assert.isTrue(stub.called);
    });
  });
});
