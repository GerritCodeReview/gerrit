/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import * as sinon from 'sinon';
import '../../../test/common-test-setup';
import './gr-create-change-dialog';
import {GrCreateChangeDialog} from './gr-create-change-dialog';
import {BranchName, GitRef, RepoName} from '../../../types/common';
import {InheritedBooleanInfoConfiguredValue} from '../../../constants/constants';
import {createChange, createConfig} from '../../../test/test-data-generators';
import {queryAndAssert, stubRestApi} from '../../../test/test-utils';
import {assert, fixture, html} from '@open-wc/testing';
import {GrAutogrowTextarea} from '../../shared/gr-autogrow-textarea/gr-autogrow-textarea';
import {GrAutocomplete} from '../../shared/gr-autocomplete/gr-autocomplete';
import {setViewport} from '@web/test-runner-commands';

suite('gr-create-change-dialog tests', () => {
  let element: GrCreateChangeDialog;

  setup(async () => {
    stubRestApi('getRepoBranches').callsFake((input: string) => {
      if (input.startsWith('test')) {
        return Promise.resolve([
          {
            ref: 'refs/heads/test-branch' as GitRef,
            revision: '67ebf73496383c6777035e374d2d664009e2aa5c',
            can_delete: true,
          },
        ]);
      } else {
        return Promise.resolve([]);
      }
    });
    element = await fixture(
      html`<gr-create-change-dialog></gr-create-change-dialog>`
    );
    element.repoName = 'test-repo' as RepoName;
  });

  test('admin layout tokens do not affect default callers', () => {
    const control = queryAndAssert<HTMLElement>(element, '#description');
    const original = getComputedStyle(control).flexDirection;
    element.style.setProperty('--admin-dialog-section-direction', 'column');
    assert.equal(getComputedStyle(control).flexDirection, original);
    element.setAttribute('admin-layout', '');
    assert.equal(getComputedStyle(control).flexDirection, 'column');
    element.removeAttribute('admin-layout');
    assert.equal(getComputedStyle(control).flexDirection, original);
  });

  test('admin layout uses the branch search and optional field copy', async () => {
    element.adminLayout = true;
    await element.updateComplete;
    assert.equal(
      queryAndAssert(element, '#branchInput').getAttribute('placeholder'),
      'Search branches'
    );
    assert.equal(
      queryAndAssert(element, '#baseCommitInput').getAttribute('placeholder'),
      'Optional'
    );
    assert.equal(
      queryAndAssert(element, '#tagNameInput').getAttribute('placeholder'),
      'Optional'
    );
  });

  test('admin layout aligns field outlines and stacks both optional fields on mobile', async () => {
    const viewport = {width: window.innerWidth, height: window.innerHeight};
    element.adminLayout = true;
    await element.updateComplete;
    const branch = queryAndAssert<GrAutocomplete>(element, '#branchInput');
    await branch.updateComplete;
    assert.isTrue(branch.floatingSuggestions);
    const base = queryAndAssert<HTMLElement>(element, '#baseCommitInput');
    const topic = queryAndAssert<HTMLElement>(element, '#tagNameInput');
    const message = queryAndAssert<GrAutogrowTextarea>(
      element,
      '#messageInput'
    );
    await message.updateComplete;

    function outline(field: HTMLElement) {
      return queryAndAssert<HTMLElement>(
        queryAndAssert<HTMLElement>(field, 'md-outlined-field'),
        '.container'
      );
    }

    try {
      await setViewport({width: 1280, height: 800});
      assert.closeTo(
        outline(branch.input!).getBoundingClientRect().height,
        40,
        1
      );
      assert.closeTo(outline(base).getBoundingClientRect().height, 40, 1);
      assert.closeTo(outline(topic).getBoundingClientRect().height, 40, 1);
      assert.isBelow(
        base.getBoundingClientRect().right,
        topic.getBoundingClientRect().left
      );

      await setViewport({width: 499, height: 931});
      assert.closeTo(
        outline(branch.input!).getBoundingClientRect().height,
        42,
        1
      );
      assert.closeTo(outline(base).getBoundingClientRect().height, 42, 1);
      assert.closeTo(outline(topic).getBoundingClientRect().height, 42, 1);
      assert.isAtMost(
        base.getBoundingClientRect().bottom,
        topic.getBoundingClientRect().top
      );
      const textarea = queryAndAssert<HTMLTextAreaElement>(message, 'textarea');
      assert.equal(getComputedStyle(textarea).paddingInlineStart, '8px');
      assert.equal(getComputedStyle(textarea).paddingTop, '10px');
      assert.equal(getComputedStyle(message).borderRadius, '7px');
      assert.isAtLeast(message.getBoundingClientRect().height, 84);
    } finally {
      await setViewport(viewport);
    }
  });

  test('render', () => {
    assert.shadowDom.equal(
      element,
      /* HTML */ `
        <div class="gr-form-styles">
          <section>
            <span class="title"> Select branch for new change </span>
            <span class="value">
              <gr-autocomplete
                id="branchInput"
                placeholder="Destination branch"
              >
              </gr-autocomplete>
            </span>
          </section>
          <section>
            <span class="title"> Provide base commit sha1 for change </span>
            <span class="value">
              <md-outlined-text-field
                autocomplete=""
                class="showBlueFocusBorder"
                id="baseCommitInput"
                inputmode=""
                maxlength="40"
                placeholder="(optional)"
                type="text"
              >
              </md-outlined-text-field>
            </span>
          </section>
          <section>
            <span class="title"> Enter topic for new change </span>
            <span class="value">
              <md-outlined-text-field
                autocomplete=""
                class="showBlueFocusBorder"
                id="tagNameInput"
                inputmode=""
                maxlength="1024"
                placeholder="(optional)"
                type="text"
              >
              </md-outlined-text-field>
            </span>
          </section>
          <section id="description">
            <span class="title"> Description </span>
            <span class="value">
              <gr-autogrow-textarea
                autocomplete="on"
                class="message"
                id="messageInput"
                placeholder="Insert the description of the change."
              >
              </gr-autogrow-textarea>
            </span>
          </section>
          <section>
            <label class="title" for="privateChangeCheckBox">
              Private change
            </label>
            <span class="value">
              <md-checkbox id="privateChangeCheckBox"> </md-checkbox>
            </span>
          </section>
        </div>
      `
    );
  });

  test('new change created with default', async () => {
    const configInputObj = {
      branch: 'test-branch',
      subject: 'first change created with polygerrit ui',
      topic: 'test-topic',
      is_private: false,
      work_in_progress: true,
    };

    const saveStub = stubRestApi('createChange').returns(
      Promise.resolve(createChange())
    );

    element.branch = 'test-branch' as BranchName;
    element.topic = 'test-topic';
    element.subject = 'first change created with polygerrit ui';
    assert.isFalse(element.privateChangeCheckBox.checked);

    const messageInput = queryAndAssert<GrAutogrowTextarea>(
      element,
      '#messageInput'
    );
    messageInput.value = configInputObj.subject;
    messageInput.dispatchEvent(
      new Event('input', {bubbles: true, composed: true})
    );

    await element.handleCreateChange();
    // Private change
    assert.isFalse(saveStub.lastCall.args[4]);
    // WIP Change
    assert.isTrue(saveStub.lastCall.args[5]);
    assert.isTrue(saveStub.called);
  });

  test('new change created with private', async () => {
    element.repoConfig = {
      ...createConfig(),
      private_by_default: {
        configured_value: InheritedBooleanInfoConfiguredValue.TRUE,
        inherited_value: false,
        value: true,
      },
    };
    sinon.stub(element, 'formatPrivateByDefaultBoolean').callsFake(() => true);
    await element.updateComplete;

    const configInputObj = {
      branch: 'test-branch',
      subject: 'first change created with polygerrit ui',
      topic: 'test-topic',
      is_private: true,
      work_in_progress: true,
    };

    const saveStub = stubRestApi('createChange').returns(
      Promise.resolve(createChange())
    );

    element.branch = 'test-branch' as BranchName;
    element.topic = 'test-topic';
    element.subject = 'first change created with polygerrit ui';
    assert.isTrue(element.privateChangeCheckBox.checked);

    const messageInput = queryAndAssert<GrAutogrowTextarea>(
      element,
      '#messageInput'
    );
    messageInput.value = configInputObj.subject;
    messageInput.dispatchEvent(
      new Event('input', {bubbles: true, composed: true})
    );

    await element.handleCreateChange();
    // Private change
    assert.isTrue(saveStub.lastCall.args[4]);
    // WIP Change
    assert.isTrue(saveStub.lastCall.args[5]);
    assert.isTrue(saveStub.called);
  });

  test('getRepoBranchesSuggestions empty', async () => {
    const branches = await element.getRepoBranchesSuggestions('nonexistent');
    assert.equal(branches.length, 0);
  });

  test('getRepoBranchesSuggestions non-empty', async () => {
    const branches = await element.getRepoBranchesSuggestions('test-branch');
    assert.equal(branches.length, 1);
    assert.equal(branches[0].name, 'test-branch');
  });
  test('admin layout shows the repository and allows fields to shrink', async () => {
    element.adminLayout = true;
    await element.updateComplete;
    const context = queryAndAssert<HTMLElement>(element, '.repositoryContext');
    assert.include(context.textContent, 'test-repo');
    assert.equal(
      queryAndAssert(context, 'gr-icon').getAttribute('icon'),
      'folder'
    );
    const form = queryAndAssert<HTMLElement>(element, '.gr-form-styles');
    assert.equal(getComputedStyle(form).display, 'grid');
    const message = queryAndAssert<HTMLElement>(element, '#messageInput');
    assert.equal(getComputedStyle(message).minWidth, '0px');
    element.adminLayout = false;
    await element.updateComplete;
    assert.isNull(element.shadowRoot!.querySelector('.repositoryContext'));
  });
});
