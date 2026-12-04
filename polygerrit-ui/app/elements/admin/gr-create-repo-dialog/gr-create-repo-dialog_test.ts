/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../../test/common-test-setup';
import './gr-create-repo-dialog';
import {GrCreateRepoDialog} from './gr-create-repo-dialog';
import {
  mockPromise,
  queryAndAssert,
  stubRestApi,
} from '../../../test/test-utils';
import {BranchName, GroupId, RepoName} from '../../../types/common';
import {RefStorage} from '../../../constants/constants';
import {GrAutocomplete} from '../../shared/gr-autocomplete/gr-autocomplete';
import {assert, fixture, html} from '@open-wc/testing';
import {MdCheckbox} from '@material/web/checkbox/checkbox';

suite('gr-create-repo-dialog tests', () => {
  let element: GrCreateRepoDialog;

  setup(async () => {
    element = await fixture(
      html`<gr-create-repo-dialog></gr-create-repo-dialog>`
    );
  });

  test('admin layout tokens do not affect default callers', () => {
    const control = queryAndAssert<HTMLElement>(element, 'section');
    const original = getComputedStyle(control).flexDirection;
    element.style.setProperty('--admin-dialog-section-direction', 'column');
    assert.equal(getComputedStyle(control).flexDirection, original);
    element.setAttribute('admin-layout', '');
    assert.equal(getComputedStyle(control).flexDirection, 'column');
    element.removeAttribute('admin-layout');
    assert.equal(getComputedStyle(control).flexDirection, original);
  });

  test('admin layout keeps all repository help icons', async () => {
    element.adminLayout = true;
    await element.updateComplete;
    assert.equal(
      element.shadowRoot!.querySelectorAll('gr-tooltip-content').length,
      5
    );
    assert.include(
      queryAndAssert(element, '.title').textContent,
      'Repository name *'
    );
    assert.equal(
      getComputedStyle(queryAndAssert(element, '#repoNameInput'))
        .getPropertyValue('--md-outlined-text-field-top-space')
        .trim(),
      window.innerWidth <= 600 ? '11px' : '10px'
    );
  });

  test('admin layout gives both autocomplete fields the same geometry', async () => {
    element.adminLayout = true;
    await element.updateComplete;
    const name = queryAndAssert<HTMLElement>(element, '#repoNameInput');
    const parent = queryAndAssert<GrAutocomplete>(
      element,
      '#rightsInheritFromInput'
    );
    const owner = queryAndAssert<GrAutocomplete>(element, '#ownerInput');
    await Promise.all([parent.updateComplete, owner.updateComplete]);
    assert.isTrue(parent.floatingSuggestions);
    assert.isTrue(owner.floatingSuggestions);
    assert.equal(parent.suggestionIcon, 'folder');
    assert.equal(owner.suggestionIcon, 'group');
    function outline(field: HTMLElement) {
      return queryAndAssert<HTMLElement>(
        queryAndAssert<HTMLElement>(field, 'md-outlined-field'),
        '.container'
      );
    }
    const height = window.innerWidth <= 600 ? 42 : 40;
    assert.closeTo(outline(name).getBoundingClientRect().height, height, 1);
    assert.closeTo(
      outline(parent.input!).getBoundingClientRect().height,
      height,
      1
    );
    assert.closeTo(
      outline(owner.input!).getBoundingClientRect().height,
      height,
      1
    );
    assert.equal(getComputedStyle(parent.input!).borderRadius, '7px');
    assert.equal(getComputedStyle(owner.input!).borderRadius, '7px');
  });

  test('render', () => {
    assert.shadowDom.equal(
      element,
      /* HTML */ `
        <div class="gr-form-styles">
          <div id="form">
            <section>
              <div class="title-flex">
                <span class="title"> Repository Name </span>
              </div>
              <div class="value-flex">
                <span class="value">
                  <md-outlined-text-field
                    autocomplete="on"
                    class="showBlueFocusBorder"
                    id="repoNameInput"
                    inputmode=""
                    type="text"
                  >
                  </md-outlined-text-field>
                </span>
              </div>
            </section>
            <section>
              <div class="title-flex">
                <span class="title">
                  <gr-tooltip-content
                    has-tooltip=""
                    title="Only serve as a parent repository for other repositories
                  to inheright access rights and configs.
                  If 'true', then you cannot push code to this repo.
                  It will only have a 'refs/meta/config' branch."
                  >
                    Parent Repo Only
                    <gr-icon icon="info"> </gr-icon>
                  </gr-tooltip-content>
                </span>
              </div>
              <div class="value-flex">
                <span class="value">
                  <md-checkbox id="parentRepo"> </md-checkbox>
                </span>
              </div>
            </section>
            <section>
              <div class="title-flex">
                <span class="title"> Default Branch </span>
              </div>
              <div class="value-flex">
                <span class="value">
                  <md-outlined-text-field
                    autocomplete=""
                    class="showBlueFocusBorder"
                    id="defaultBranchNameInput"
                    inputmode=""
                    placeholder="Optional, defaults to 'master'"
                    type="text"
                  >
                  </md-outlined-text-field>
                </span>
              </div>
            </section>
            <section>
              <div class="title-flex">
                <span class="title">
                  <gr-tooltip-content
                    has-tooltip=""
                    title="For inheriting access rights and repository configuration"
                  >
                    Parent Repository
                    <gr-icon icon="info"> </gr-icon>
                  </gr-tooltip-content>
                </span>
              </div>
              <div class="value-flex">
                <span class="value">
                  <gr-autocomplete id="rightsInheritFromInput">
                  </gr-autocomplete>
                </span>
              </div>
            </section>
            <section>
              <div class="title-flex">
                <span class="title">
                  <gr-tooltip-content
                    has-tooltip=""
                    title="When the project is created, the 'Owner' access right is automatically assigned to this group."
                  >
                    Owner Group
                    <gr-icon icon="info"> </gr-icon>
                  </gr-tooltip-content>
                </span>
              </div>
              <div class="value-flex">
                <span class="value">
                  <gr-autocomplete id="ownerInput"> </gr-autocomplete>
                </span>
              </div>
            </section>
            <section>
              <div class="title-flex">
                <span class="title">
                  <gr-tooltip-content
                    has-tooltip=""
                    title="Choose 'false', if you want to import an existing repo, 'true' otherwise."
                  >
                    Create Empty Commit
                    <gr-icon icon="info"> </gr-icon>
                  </gr-tooltip-content>
                </span>
              </div>
              <div class="value-flex">
                <span class="value">
                  <md-checkbox checked="" id="initialCommit"> </md-checkbox>
                </span>
              </div>
            </section>
            <section>
              <div class="title-flex">
                <span class="title">
                  <gr-tooltip-content
                    has-tooltip=""
                    title="Store references using the reftable backend instead of the default files backend."
                  >
                    Reftable
                    <gr-icon icon="info"> </gr-icon>
                  </gr-tooltip-content>
                </span>
              </div>
              <div class="value-flex">
                <span class="value">
                  <md-checkbox id="reftable"> </md-checkbox>
                </span>
              </div>
            </section>
          </div>
        </div>
      `
    );
  });

  test('default values are populated', () => {
    assert.isTrue(
      queryAndAssert<MdCheckbox>(element, '#initialCommit').checked
    );
    assert.isFalse(queryAndAssert<MdCheckbox>(element, '#parentRepo').checked);
  });

  test('reftable checkbox shown and defaults to files', () => {
    const checkbox = queryAndAssert<MdCheckbox>(element, '#reftable');
    assert.isFalse(checkbox.checked);
    assert.equal(element.repoConfig.ref_storage, RefStorage.FILES);
  });

  test('reftable checkbox toggles ref storage', async () => {
    const checkbox = queryAndAssert<MdCheckbox>(element, '#reftable');
    checkbox.checked = true;
    checkbox.dispatchEvent(
      new Event('change', {bubbles: true, composed: true})
    );
    await element.updateComplete;
    assert.equal(element.repoConfig.ref_storage, RefStorage.REFTABLE);

    checkbox.checked = false;
    checkbox.dispatchEvent(
      new Event('change', {bubbles: true, composed: true})
    );
    await element.updateComplete;
    assert.equal(element.repoConfig.ref_storage, RefStorage.FILES);
  });

  test('repo created', async () => {
    const configInputObj = {
      name: 'test-repo-new' as RepoName,
      create_empty_commit: true,
      parent: 'All-Project' as RepoName,
      permissions_only: false,
      ref_storage: RefStorage.FILES,
    };

    const saveStub = stubRestApi('createRepo').returns(
      Promise.resolve(new Response())
    );

    const promise = mockPromise();
    element.addEventListener('new-repo-name', () => {
      promise.resolve();
    });

    element.repoConfig = {
      name: 'test-repo' as RepoName,
      create_empty_commit: true,
      parent: 'All-Project' as RepoName,
      permissions_only: false,
      ref_storage: RefStorage.FILES,
    };

    element.repoOwner = 'test';
    element.repoOwnerId = 'testId' as GroupId;
    element.selectedDefaultBranch = 'main' as BranchName;

    const repoNameInput = queryAndAssert<HTMLInputElement>(
      element,
      '#repoNameInput'
    );
    repoNameInput.value = configInputObj.name;
    repoNameInput.dispatchEvent(
      new Event('input', {bubbles: true, composed: true})
    );
    queryAndAssert<GrAutocomplete>(element, '#rightsInheritFromInput').value =
      configInputObj.parent;
    queryAndAssert<MdCheckbox>(element, '#initialCommit').checked =
      configInputObj.create_empty_commit;
    queryAndAssert<MdCheckbox>(element, '#parentRepo').checked =
      configInputObj.permissions_only;

    assert.deepEqual(element.repoConfig, configInputObj);

    await element.handleCreateRepo();
    assert.isTrue(
      saveStub.lastCall.calledWithExactly({
        ...configInputObj,
        owners: ['testId' as GroupId],
        branches: ['main' as BranchName],
      })
    );

    await promise;

    assert.equal(element.repoConfig.name, configInputObj.name);
    assert.equal(element.nameChanged, true);
  });
});
