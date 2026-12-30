/**
 * @license
 * Copyright 2018 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {MdIconButton} from '@material/web/iconbutton/icon-button';
import * as sinon from 'sinon';
import '../../../test/common-test-setup';
import './gr-repo-branch-picker';
import {GrRepoBranchPicker} from './gr-repo-branch-picker';
import {
  mockPromise,
  queryAndAssert,
  stubRestApi,
} from '../../../test/test-utils';
import {
  BranchInfo,
  BranchName,
  GitRef,
  ProjectInfoWithName,
  RepoName,
} from '../../../types/common';
import {assert, fixture, html, waitUntil} from '@open-wc/testing';

import {setViewport} from '@web/test-runner-commands';
import {GrLabeledAutocomplete} from '../gr-labeled-autocomplete/gr-labeled-autocomplete';
import {GrAutocomplete} from '../gr-autocomplete/gr-autocomplete';
import {fire} from '../../../utils/event-util';

suite('gr-repo-branch-picker tests', () => {
  let element: GrRepoBranchPicker;

  setup(async () => {
    element = await fixture(
      html`<gr-repo-branch-picker></gr-repo-branch-picker>`
    );
  });

  suite('admin layout', () => {
    let viewport: {width: number; height: number};

    setup(async () => {
      viewport = {width: window.innerWidth, height: window.innerHeight};
      element.adminLayout = true;
      await element.updateComplete;
    });

    teardown(async () => {
      await setViewport(viewport);
    });

    function input(id: string) {
      return queryAndAssert<GrAutocomplete>(element, id);
    }

    test('initial selection is incomplete and branch is disabled', () => {
      assert.isFalse(element.selectionComplete);
      assert.isTrue(input('#branchInput').disabled);
      assert.equal(input('#repoInput').placeholder, 'Search repositories');
      assert.equal(input('#branchInput').placeholder, 'Search branches');
    });

    test('restores a preselected repository and branch', async () => {
      element.repo = 'gerrit' as RepoName;
      element.branch = 'master' as BranchName;
      await waitUntil(() => element.selectionComplete);
      assert.equal(input('#repoInput').text, 'gerrit');
      assert.equal(input('#branchInput').text, 'master');
      assert.isFalse(input('#branchInput').disabled);
    });

    test('requires a committed branch and invalidates edited selections', async () => {
      const repo = input('#repoInput');
      const branch = input('#branchInput');
      await Promise.all([repo.updateComplete, branch.updateComplete]);
      fire(repo, 'commit', {value: 'gerrit'});
      await waitUntil(() => !branch.disabled);
      assert.isFalse(element.selectionComplete);
      fire(branch, 'commit', {value: 'master'});
      await waitUntil(() => element.selectionComplete);

      branch.text = 'stable';
      await waitUntil(() => !element.selectionComplete);
      fire(branch, 'commit', {value: 'stable'});
      await waitUntil(() => element.selectionComplete);

      repo.text = 'another';
      await waitUntil(() => branch.disabled);
      assert.isFalse(element.selectionComplete);
      fire(repo, 'commit', {value: 'another'});
      await waitUntil(() => !branch.disabled);
      assert.equal(branch.text, '');
      assert.isFalse(element.selectionComplete);
    });

    test('ignores branch suggestions from a previous repository', async () => {
      const pending = mockPromise<BranchInfo[]>();
      stubRestApi('getRepoBranches').returns(pending);
      element.repo = 'gerrit' as RepoName;
      const suggestions = element.getRepoBranchesSuggestions('master');
      element.repo = 'another' as RepoName;
      pending.resolve([{ref: 'refs/heads/master' as GitRef, revision: 'abc'}]);
      assert.deepEqual(await suggestions, []);
    });

    test('shows loading and long branch suggestions within the mobile viewport', async () => {
      await setViewport({width: 390, height: 844});
      const pending = mockPromise<BranchInfo[]>();
      stubRestApi('getRepoBranches').returns(pending);
      element.repo = 'gerrit' as RepoName;
      const branch = input('#branchInput');
      await waitUntil(() => !branch.disabled);
      const autocomplete = branch;
      autocomplete.setFocus(true);
      autocomplete.text = 'master';
      await autocomplete.updateComplete;
      await waitUntil(() => autocomplete.queryStatus?.message === 'Loading...');
      const dropdown = autocomplete.suggestionsDropdown!;
      assert.isFalse(dropdown.isHidden);
      await dropdown.updateComplete;
      assert.equal(getComputedStyle(dropdown).position, 'fixed');
      assert.closeTo(
        dropdown.getBoundingClientRect().width,
        Math.min(
          autocomplete.input!.getBoundingClientRect().width,
          window.innerWidth - 16
        ),
        1
      );

      const name = 'master-integration-' + 'very-long-branch-name'.repeat(12);
      pending.resolve([{ref: `refs/heads/${name}` as GitRef, revision: 'abc'}]);
      await autocomplete.latestSuggestionUpdateComplete;
      await waitUntil(() => autocomplete.suggestions.length === 1);
      await dropdown.updateComplete;
      assert.equal(autocomplete.suggestions[0].name, name);
      assert.isAtMost(
        dropdown.getBoundingClientRect().right,
        window.innerWidth
      );
      assert.isAtMost(dropdown.scrollWidth, dropdown.clientWidth + 1);
      autocomplete.setFocus(false);
    });

    test('renders outlined autocomplete fields and a disabled branch trigger', async () => {
      const repo = input('#repoInput');
      const branch = input('#branchInput');
      assert.equal(repo.threshold, 0);
      assert.equal(branch.threshold, 0);
      assert.isFalse(repo.borderless);
      assert.isFalse(branch.borderless);
      assert.isNull(
        element.shadowRoot!.querySelector('gr-labeled-autocomplete')
      );
      assert.isTrue(repo.floatingSuggestions);
      assert.isTrue(branch.floatingSuggestions);
      assert.equal(repo.suggestionIcon, 'folder');
      assert.equal(branch.suggestionIcon, 'alt_route');
      await Promise.all([repo.updateComplete, branch.updateComplete]);
      const repoTrigger = queryAndAssert<MdIconButton>(
        repo,
        '.suggestionsTrigger'
      );
      const branchTrigger = queryAndAssert<MdIconButton>(
        branch,
        '.suggestionsTrigger'
      );
      await Promise.all([
        repoTrigger.updateComplete,
        branchTrigger.updateComplete,
      ]);
      assert.isTrue(branchTrigger.disabled);
      const focus = sinon.stub(repo, 'focus');
      repoTrigger.click();
      assert.isTrue(focus.calledOnce);
      focus.restore();
      fire(repo, 'commit', {value: 'gerrit'});
      await waitUntil(() => !branchTrigger.disabled);
    });

    test('uses equal columns on desktop and full-width fields at phone widths', async () => {
      const repo = input('#repoInput');
      const branch = input('#branchInput');
      await Promise.all([repo.updateComplete, branch.updateComplete]);
      await setViewport({width: 1280, height: 800});
      assert.isBelow(
        repo.getBoundingClientRect().right,
        branch.getBoundingClientRect().left
      );
      assert.closeTo(
        repo.getBoundingClientRect().width,
        branch.getBoundingClientRect().width,
        1
      );
      assert.closeTo(
        repo.getBoundingClientRect().height,
        branch.getBoundingClientRect().height,
        1
      );

      // The reported mobile screenshot is 499 CSS pixels wide, so testing
      // only a 390px viewport would miss the previous 480px breakpoint.
      await setViewport({width: 499, height: 931});
      assert.isAtMost(
        repo.getBoundingClientRect().bottom,
        branch.getBoundingClientRect().top
      );
      assert.closeTo(
        repo.getBoundingClientRect().width,
        branch.getBoundingClientRect().width,
        1
      );
      assert.closeTo(
        repo.getBoundingClientRect().left,
        branch.getBoundingClientRect().left,
        1
      );
      assert.closeTo(
        repo.getBoundingClientRect().height,
        branch.getBoundingClientRect().height,
        1
      );
      assert.isAtMost(branch.getBoundingClientRect().right, window.innerWidth);

      await setViewport({width: 390, height: 844});
      assert.isAtMost(branch.getBoundingClientRect().right, window.innerWidth);
    });

    test('restores the committed values when the layout changes', async () => {
      element.repo = 'gerrit' as RepoName;
      element.branch = 'master' as BranchName;
      await waitUntil(() => element.selectionComplete);
      element.adminLayout = false;
      await element.updateComplete;
      const repo = queryAndAssert<GrLabeledAutocomplete>(element, '#repoInput');
      const branch = queryAndAssert<GrLabeledAutocomplete>(
        element,
        '#branchInput'
      );
      await waitUntil(
        () =>
          repo.autocomplete?.text === 'gerrit' &&
          branch.autocomplete?.text === 'master'
      );
      assert.isFalse(repo.autocomplete!.floatingSuggestions);
      assert.isFalse(branch.autocomplete!.floatingSuggestions);
      element.adminLayout = true;
      await element.updateComplete;
      await waitUntil(
        () =>
          input('#repoInput').text === 'gerrit' &&
          input('#branchInput').text === 'master'
      );
    });
  });

  test('render', () => {
    assert.shadowDom.equal(
      element,
      /* HTML */ `
        <div>
          <gr-labeled-autocomplete
            id="repoInput"
            label="Repository"
            placeholder="Select repo"
          >
          </gr-labeled-autocomplete>
          <gr-icon icon="chevron_right"></gr-icon>
          <gr-labeled-autocomplete
            disabled=""
            id="branchInput"
            label="Branch"
            placeholder="Select branch"
          >
          </gr-labeled-autocomplete>
        </div>
      `
    );
  });

  suite('getRepoSuggestions', () => {
    let getReposStub: sinon.SinonStub;
    setup(() => {
      getReposStub = stubRestApi('getRepos').returns(
        Promise.resolve([
          {
            id: 'plugins%2Favatars-external',
            name: 'plugins/avatars-external' as RepoName,
          },
          {
            id: 'plugins%2Favatars-gravatar',
            name: 'plugins/avatars-gravatar' as RepoName,
          },
          {
            id: 'plugins%2Favatars%2Fexternal',
            name: 'plugins/avatars/external',
          },
          {
            id: 'plugins%2Favatars%2Fgravatar',
            name: 'plugins/avatars/gravatar' as RepoName,
          },
        ] as ProjectInfoWithName[])
      );
    });

    test('converts to suggestion objects', async () => {
      const input = 'plugins/avatars';
      const suggestions = await element.getRepoSuggestions(input);
      assert.isTrue(getReposStub.calledWith(input));
      const unencodedNames = [
        'plugins/avatars-external',
        'plugins/avatars-gravatar',
        'plugins/avatars/external',
        'plugins/avatars/gravatar',
      ];
      assert.deepEqual(
        suggestions.map(s => s.name),
        unencodedNames
      );
      assert.deepEqual(
        suggestions.map(s => s.value),
        unencodedNames
      );
    });
  });

  suite('getRepoBranchesSuggestions', () => {
    let getRepoBranchesStub: sinon.SinonStub;
    setup(() => {
      getRepoBranchesStub = stubRestApi('getRepoBranches').returns(
        Promise.resolve([
          {ref: 'HEAD' as GitRef, revision: 'main'},
          {ref: 'refs/heads/stable-2.10' as GitRef, revision: '123af'},
          {ref: 'refs/heads/stable-2.11' as GitRef, revision: '1234b'},
          {ref: 'refs/heads/stable-2.12' as GitRef, revision: '12345'},
          {ref: 'refs/heads/stable-2.13' as GitRef, revision: '123456'},
          {ref: 'refs/heads/stable-2.14' as GitRef, revision: '1234567'},
          {ref: 'refs/heads/stable-2.15' as GitRef, revision: '12345678'},
        ])
      );
    });

    test('converts to suggestion objects', async () => {
      const repo = 'gerrit';
      const branchInput = 'stable-2.1';
      element.repo = repo as RepoName;
      const suggestions = await element.getRepoBranchesSuggestions(branchInput);
      assert.isTrue(getRepoBranchesStub.calledWith(branchInput, repo, 15));
      const refNames = [
        'stable-2.10',
        'stable-2.11',
        'stable-2.12',
        'stable-2.13',
        'stable-2.14',
        'stable-2.15',
      ];
      assert.deepEqual(
        suggestions.map(s => s.name),
        refNames
      );
      assert.deepEqual(
        suggestions.map(s => s.value),
        refNames
      );
    });

    test('filters out ref prefix', async () => {
      const repo = 'gerrit' as RepoName;
      const branchInput = 'refs/heads/stable-2.1';
      element.repo = repo;
      await element.getRepoBranchesSuggestions(branchInput);
      assert.isTrue(getRepoBranchesStub.calledWith('stable-2.1', repo, 15));
    });

    test('does not query when repo is unset', async () => {
      await element.getRepoBranchesSuggestions('');
      assert.isFalse(getRepoBranchesStub.called);
      element.repo = 'gerrit' as RepoName;
      await element.getRepoBranchesSuggestions('');
      assert.isTrue(getRepoBranchesStub.called);
    });
  });
});
