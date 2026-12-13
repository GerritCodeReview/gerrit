/**
 * @license
 * Copyright 2022 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../../test/common-test-setup';
import {fixture, html} from '@open-wc/testing';
// Until https://github.com/modernweb-dev/web/issues/2804 is fixed
// @ts-ignore
import {visualDiff} from '@web/test-runner-visual-regression';
import {visualDiffDarkTheme} from '../../../test/test-utils';
import {GrCommentThread} from './gr-comment-thread';
import './gr-comment-thread';
import {
  CommentInfo,
  DraftInfo,
  NumericChangeId,
  RepoName,
  SavingState,
  Timestamp,
  UrlEncodedCommentId,
} from '../../../types/common';
import {
  createAccountDetailWithId,
  createThread,
} from '../../../test/test-data-generators';
import {
  ChangeChildView,
  changeViewModelToken,
} from '../../../models/views/change';
import {GerritView} from '../../../services/router/router-model';
import {testResolver} from '../../../test/common-test-setup';

const c1: CommentInfo = {
  author: createAccountDetailWithId(1),
  id: 'the-root' as UrlEncodedCommentId,
  message: 'start the conversation',
  updated: '2021-11-01 10:11:12.000000000' as Timestamp,
};

const c2: CommentInfo = {
  author: createAccountDetailWithId(2),
  id: 'the-reply' as UrlEncodedCommentId,
  message: 'keep it going',
  updated: '2021-11-02 10:11:12.000000000' as Timestamp,
  in_reply_to: 'the-root' as UrlEncodedCommentId,
};

const c3: DraftInfo = {
  author: createAccountDetailWithId(1),
  id: 'the-draft' as UrlEncodedCommentId,
  message: 'stop it',
  updated: '2021-11-03 10:11:12.000000000' as Timestamp,
  in_reply_to: 'the-reply' as UrlEncodedCommentId,
  savingState: SavingState.OK,
};

const c_ai: CommentInfo = {
  author: createAccountDetailWithId(3),
  id: 'the-ai-comment' as UrlEncodedCommentId,
  message: 'I am an AI assistant, here to help!',
  updated: '2021-11-04 10:11:12.000000000' as Timestamp,
  in_reply_to: 'the-reply' as UrlEncodedCommentId,
  is_ai: true,
};

const c_long_inline_code: CommentInfo = {
  author: createAccountDetailWithId(3),
  id: 'the-long-inline-code-comment' as UrlEncodedCommentId,
  message:
    'Sources:\n' +
    '`vendor/unbundled_google/packages/SystemUIGoogle/src/com/google/android/systemui/qs/launcher/LauncherTileService.kt:951-957`, ' +
    '`vendor/unbundled_google/packages/NexusLauncher/src/com/google/android/apps/nexuslauncher/allapps/SearchResultQSTile.java:400-404`\n\n' +
    'Unbroken token: `super_long_unbroken_identifier_without_spaces_or_slashes_that_must_wrap_cleanly_inside_comment_box` and short `b/<id>`.',
  updated: '2021-11-05 10:11:12.000000000' as Timestamp,
  is_ai: true,
};

suite('gr-comment-thread screenshot tests', () => {
  let element: GrCommentThread;

  setup(async () => {
    testResolver(changeViewModelToken).setState({
      view: GerritView.CHANGE,
      childView: ChangeChildView.OVERVIEW,
      changeNum: 1 as NumericChangeId,
      repo: 'test-repo-name' as RepoName,
    });
    element = await fixture(html`<gr-comment-thread></gr-comment-thread>`);
    element.changeNum = 1 as NumericChangeId;
    element.showFileName = true;
    element.showFilePath = true;
    element.repoName = 'test-repo-name' as RepoName;
    await element.updateComplete;
  });

  test('unresolved', async () => {
    element.thread = createThread(c1, {...c2, unresolved: true});
    await element.updateComplete;

    await visualDiff(element, 'gr-comment-thread-unresolved');
    await visualDiffDarkTheme(element, 'gr-comment-thread-unresolved');
  });

  test('resolved', async () => {
    element.thread = createThread(c1, c2);
    await element.updateComplete;

    await visualDiff(element, 'gr-comment-thread-resolved');
    await visualDiffDarkTheme(element, 'gr-comment-thread-resolved');
  });

  test('with draft', async () => {
    element.thread = createThread(c1, c2, c3);
    await element.updateComplete;

    await visualDiff(element, 'gr-comment-thread-with-draft');
    await visualDiffDarkTheme(element, 'gr-comment-thread-with-draft');
  });

  test('with AI comment', async () => {
    element.thread = createThread(c1, c2, c_ai);
    await element.updateComplete;

    await visualDiff(element, 'gr-comment-thread-with-ai');
    await visualDiffDarkTheme(element, 'gr-comment-thread-with-ai');
  });

  test('with AI comment author disagree', async () => {
    element.isOwner = true;
    element.thread = createThread({...c_ai, unresolved: true});
    await element.updateComplete;

    await visualDiff(element, 'gr-comment-thread-with-ai-disagree');
    await visualDiffDarkTheme(element, 'gr-comment-thread-with-ai-disagree');
  });

  test('unresolved inline code review', async () => {
    // Simulate inline context by setting custom properties
    element.style.setProperty('--gr-comment-thread-width', '100%');
    element.style.setProperty('--gr-comment-thread-diff-max-width', '100%');

    element.thread = createThread(c1, {...c2, unresolved: true});
    await element.updateComplete;

    await visualDiff(element, 'gr-comment-thread-unresolved-inline');
    await visualDiffDarkTheme(element, 'gr-comment-thread-unresolved-inline');
  });

  test('wraps long inline code inside comment box', async () => {
    // Also verify no leakage when overflow-x is overridden to visible.
    element.style.setProperty(
      '--gr-formatted-text-markdown-html-overflow-x',
      'visible'
    );
    element.thread = createThread({...c_long_inline_code, unresolved: true});
    await element.updateComplete;

    await visualDiff(element, 'gr-comment-thread-long-inline-code');
    await visualDiffDarkTheme(element, 'gr-comment-thread-long-inline-code');
  });
});
