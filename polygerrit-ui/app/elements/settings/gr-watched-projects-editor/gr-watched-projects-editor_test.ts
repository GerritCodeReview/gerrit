/**
 * @license
 * Copyright 2016 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import * as sinon from 'sinon';
import '../../../test/common-test-setup';
import './gr-watched-projects-editor';
import {GrWatchedProjectsEditor} from './gr-watched-projects-editor';
import {queryAndAssert, stubRestApi, waitUntil} from '../../../test/test-utils';
import {
  NameToProjectInfoMap,
  ProjectWatchInfo,
  UrlEncodedRepoName,
} from '../../../types/common';
import {RepoState} from '../../../constants/constants';
import {assertIsDefined} from '../../../utils/common-util';
import {assert, fixture, html} from '@open-wc/testing';
import {GrAutocomplete} from '../../shared/gr-autocomplete/gr-autocomplete';
import {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import {MdOutlinedIconButton} from '@material/web/iconbutton/outlined-icon-button';
import {MdFilledButton} from '@material/web/button/filled-button';
import {MdCheckbox} from '@material/web/checkbox/checkbox';

const FILTER_DESCRIPTION =
  'Leave the filter empty to watch all changes in the repository.';

suite('gr-watched-projects-editor tests', () => {
  let element: GrWatchedProjectsEditor;
  let suggestionStub: sinon.SinonStub;

  function notification(row: number, key: string) {
    return queryAndAssert<MdCheckbox>(
      element,
      `tbody tr:nth-child(${row}) md-checkbox[data-key="${key}"]`
    );
  }

  function removeButton(row: number) {
    return queryAndAssert<MdOutlinedIconButton>(
      element,
      `tbody tr:nth-child(${row}) .remove-button`
    );
  }

  function watchChanges() {
    const spy = sinon.spy();
    element.addEventListener('has-unsaved-changes-changed', spy);
    return spy;
  }

  function enterWatch(name: string, filter = '') {
    assertIsDefined(element.newProject, 'newProject');
    assertIsDefined(element.newFilter, 'newFilter');
    element.newProject.setText(name);
    element.newFilter.value = filter;
    element.handleAddProject();
  }

  setup(async () => {
    const projects = [
      {
        project: 'project a',
        notify_submitted_changes: true,
        notify_abandoned_changes: true,
      },
      {
        project: 'project b',
        filter: 'filter 1',
        notify_new_changes: true,
      },
      {project: 'project b', filter: 'filter 2'},
      {
        project: 'project c',
        notify_new_changes: true,
        notify_new_patch_sets: true,
        notify_all_comments: true,
      },
    ] as ProjectWatchInfo[];
    stubRestApi('getWatchedProjects').returns(Promise.resolve(projects));
    suggestionStub = stubRestApi('getSuggestedRepos').callsFake(
      (input: string) =>
        Promise.resolve<NameToProjectInfoMap>(
          input.startsWith('th')
            ? {
                'the project': {
                  id: 'the%20project' as UrlEncodedRepoName,
                  state: RepoState.ACTIVE,
                  web_links: [],
                },
              }
            : {}
        )
    );
    element = await fixture<GrWatchedProjectsEditor>(
      html`<gr-watched-projects-editor></gr-watched-projects-editor>`
    );
    element.style.width = '1000px';
    await element.loadData();
    await element.updateComplete;
  });

  test('renders', async () => {
    element.projects = [element.projects![1]];
    await element.updateComplete;
    assert.shadowDom.equal(
      element,
      /* HTML */ `
        <div class="table-container">
          <table
            id="watchedProjects"
            role="table"
            aria-label="Watched repositories"
          >
            <thead role="rowgroup">
              <tr role="row">
                <th role="columnheader" scope="col">Repository</th>
                <th role="columnheader" scope="col" class="notifType">
                  Changes
                </th>
                <th role="columnheader" scope="col" class="notifType">
                  Patches
                </th>
                <th role="columnheader" scope="col" class="notifType">
                  Comments
                </th>
                <th role="columnheader" scope="col" class="notifType">
                  Submits
                </th>
                <th role="columnheader" scope="col" class="notifType">
                  Abandons
                </th>
                <th role="columnheader" scope="col" class="actionsCell">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              <tr role="row">
                <td class="projectCell" role="cell">
                  <div class="projectName">project b</div>
                  <div class="projectFilter">filter 1</div>
                </td>
                <td class="notifControl" role="cell">
                  <label class="notificationOption">
                    <md-checkbox
                      checked=""
                      data-key="notify_new_changes"
                      data-aria-label="Changes notifications for project b (filter 1)"
                    ></md-checkbox>
                    <span class="mobileLabel" aria-hidden="true">Changes</span>
                  </label>
                </td>
                <td class="notifControl" role="cell">
                  <label class="notificationOption">
                    <md-checkbox
                      data-key="notify_new_patch_sets"
                      data-aria-label="Patches notifications for project b (filter 1)"
                    ></md-checkbox>
                    <span class="mobileLabel" aria-hidden="true">Patches</span>
                  </label>
                </td>
                <td class="notifControl" role="cell">
                  <label class="notificationOption">
                    <md-checkbox
                      data-key="notify_all_comments"
                      data-aria-label="Comments notifications for project b (filter 1)"
                    ></md-checkbox>
                    <span class="mobileLabel" aria-hidden="true">Comments</span>
                  </label>
                </td>
                <td class="notifControl" role="cell">
                  <label class="notificationOption">
                    <md-checkbox
                      data-key="notify_submitted_changes"
                      data-aria-label="Submits notifications for project b (filter 1)"
                    ></md-checkbox>
                    <span class="mobileLabel" aria-hidden="true">Submits</span>
                  </label>
                </td>
                <td class="notifControl" role="cell">
                  <label class="notificationOption">
                    <md-checkbox
                      data-key="notify_abandoned_changes"
                      data-aria-label="Abandons notifications for project b (filter 1)"
                    ></md-checkbox>
                    <span class="mobileLabel" aria-hidden="true">Abandons</span>
                  </label>
                </td>
                <td class="actionsCell" role="cell">
                  <md-outlined-icon-button
                    class="remove-button"
                    data-aria-label="Remove watch for project b (filter 1)"
                    title="Remove watched repository"
                    value=""
                  >
                    <gr-icon aria-hidden="true" icon="delete"></gr-icon>
                  </md-outlined-icon-button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="addForm">
          <h3 class="addTitle">Add watched repository</h3>
          <div class="addFields">
            <div class="addField">
              <span class="addFieldLabel">Repository</span>
              <gr-autocomplete
                id="newProject"
                threshold="1"
                allow-non-suggested-values=""
                tab-complete=""
                placeholder="Repository name"
              ></gr-autocomplete>
            </div>
            <div class="addField">
              <label class="addFieldLabel" for="newFilter"
                >Filter <span>(optional)</span></label
              >
              <md-outlined-text-field
                id="newFilter"
                class="showBlueFocusBorder"
                data-aria-label="Filter (optional)"
                autocomplete=""
                inputmode=""
                placeholder="branch:name, or other search expression"
                type="text"
              ></md-outlined-text-field>
            </div>
            <md-filled-button id="add" disabled="" value="" has-icon="">
              <gr-icon aria-hidden="true" icon="add" slot="icon"></gr-icon>
              Add
            </md-filled-button>
          </div>
          <p class="addHelp">${FILTER_DESCRIPTION}</p>
        </div>
      `
    );
  });

  test('getProjectSuggestions empty', async () => {
    assert.lengthOf(await element.getProjectSuggestions('nonexistent'), 0);
  });

  test('getProjectSuggestions non-empty', async () => {
    const projects = await element.getProjectSuggestions('the project');
    assert.lengthOf(projects, 1);
    assert.equal(projects[0].name, 'the project');
  });

  test('getProjectSuggestions with two letters', async () => {
    const projects = await element.getProjectSuggestions('th');
    assert.lengthOf(projects, 1);
    assert.equal(projects[0].name, 'the project');
  });

  test('autocompletes repository input', async () => {
    const autocomplete = queryAndAssert<GrAutocomplete>(element, '#newProject');
    const input = queryAndAssert<MdOutlinedTextField>(autocomplete, '#input');
    input.focus();
    autocomplete.debounceWait = 10;
    autocomplete.text = 'the';
    await waitUntil(() => suggestionStub.calledWith('the'));
    await autocomplete.updateComplete;
    assert.isTrue(suggestionStub.calledWith('the'));
  });

  test('canAddProject validates the repository and filter combination', () => {
    assert.isFalse(element.canAddProject(null, null, null));
    assert.isFalse(element.canAddProject('', '', ''));
    assert.isFalse(element.canAddProject(null, '   ', null));
    assert.isTrue(element.canAddProject('project d', null, null));
    assert.isTrue(element.canAddProject('project d', null, 'filter 3'));
    assert.isFalse(element.canAddProject('project a', null, null));
    assert.isFalse(element.canAddProject(null, 'project a', ''));
    assert.isTrue(element.canAddProject('project a', null, 'filter 4'));
    assert.isFalse(element.canAddProject('project b', null, 'filter 1'));
    assert.isFalse(element.canAddProject('project b', null, 'filter 2'));
    assert.isFalse(element.canAddProject(null, 'project b', 'filter 1'));
    assert.isTrue(element.canAddProject('project b', null, 'filter 3'));
    assert.isTrue(element.canAddProject(null, 'test', null));
  });

  test('getNewProjectIndex maintains repository and filter order', () => {
    assert.equal(element.getNewProjectIndex('project A', 'filter'), 0);
    assert.equal(element.getNewProjectIndex('project a', 'filter'), 1);
    assert.equal(element.getNewProjectIndex('project b', 'filter 0'), 1);
    assert.equal(element.getNewProjectIndex('project b', 'filter 1.5'), 2);
    assert.equal(element.getNewProjectIndex('project b', 'filter 3'), 3);
    assert.equal(element.getNewProjectIndex('project c', 'filter'), 4);
    assert.equal(element.getNewProjectIndex('project b', ''), 1);
  });

  test('handleAddProject adds a repository without enabling notifications', () => {
    const spy = watchChanges();
    enterWatch('project d');
    const projects = element.projects!;
    assert.lengthOf(projects, 5);
    assert.equal(projects[4].project, 'project d');
    assert.isNotOk(projects[4].filter);
    assert.isTrue(projects[4]._is_local);
    assert.isNotOk(projects[4].notify_new_changes);
    assert.isTrue(spy.lastCall.args[0].detail.value);
  });

  test('rejects duplicate and blank repository names', () => {
    enterWatch('project b', 'filter 1');
    enterWatch('project a');
    enterWatch('   ');
    assert.lengthOf(element.projects!, 4);
  });

  test('Add enables when a repository is entered', async () => {
    const add = queryAndAssert<MdFilledButton>(element, '#add');
    assert.isTrue(add.disabled);
    element.newProject!.setText('project d');
    await element.newProject!.updateComplete;
    await element.updateComplete;
    assert.isFalse(add.disabled);
    add.click();
    await element.updateComplete;
    assert.lengthOf(element.projects!, 5);
    assert.isTrue(add.disabled);
  });

  test('notification change sets and clears has unsaved changes', async () => {
    const spy = watchChanges();
    const checkbox = notification(2, 'notify_new_changes');
    await checkbox.updateComplete;
    assert.isTrue(checkbox.checked);
    checkbox.click();
    await element.updateComplete;
    assert.isFalse(checkbox.checked);
    assert.isTrue(element.originalProjects![1].notify_new_changes);
    assert.isFalse(element.projects![1].notify_new_changes);
    assert.isTrue(spy.lastCall.args[0].detail.value);
    checkbox.click();
    await element.updateComplete;
    assert.isTrue(checkbox.checked);
    assert.isFalse(spy.lastCall.args[0].detail.value);
  });

  test('omitted notification flag is unchanged after toggling twice', async () => {
    const spy = watchChanges();
    const checkbox = notification(1, 'notify_new_changes');
    await checkbox.updateComplete;
    checkbox.click();
    await element.updateComplete;
    assert.isTrue(spy.lastCall.args[0].detail.value);
    checkbox.click();
    await element.updateComplete;
    assert.isFalse(spy.lastCall.args[0].detail.value);
  });

  test('remove queues only the matching saved watch', async () => {
    const spy = watchChanges();
    assert.deepEqual(element.projectsToRemove, []);
    removeButton(2).click();
    await element.updateComplete;
    assert.lengthOf(element.projects!, 3);
    assert.lengthOf(element.projectsToRemove, 1);
    assert.equal(element.projectsToRemove[0].project, 'project b');
    assert.equal(element.projectsToRemove[0].filter, 'filter 1');
    assert.isTrue(spy.lastCall.args[0].detail.value);
  });

  test('adding then removing an unsaved watch clears changes', async () => {
    const spy = watchChanges();
    enterWatch('project d');
    await element.updateComplete;
    removeButton(5).click();
    await element.updateComplete;
    assert.lengthOf(element.projects!, 4);
    assert.isEmpty(element.projectsToRemove);
    assert.isFalse(spy.lastCall.args[0].detail.value);
  });

  test('re-adding a removed watch cancels its pending deletion', async () => {
    const spy = watchChanges();
    removeButton(3).click();
    await element.updateComplete;
    assert.lengthOf(element.projectsToRemove, 1);
    enterWatch('project b', 'filter 2');
    await element.updateComplete;
    assert.isEmpty(element.projectsToRemove);
    assert.isFalse(spy.lastCall.args[0].detail.value);
  });

  test('reset restores saved watches and discards pending removals', async () => {
    const spy = watchChanges();
    removeButton(2).click();
    enterWatch('project d');
    element.reset();
    await element.updateComplete;
    assert.deepEqual(element.projects, element.originalProjects);
    assert.isEmpty(element.projectsToRemove);
    assert.isFalse(spy.lastCall.args[0].detail.value);
  });

  test('save deletes removed watches and saves remaining entries', async () => {
    const spy = watchChanges();
    removeButton(2).click();
    await element.updateComplete;
    const removed = [...element.projectsToRemove];
    const remaining = element.projects!.map(project => {
      return {...project};
    });
    const deleteStub = stubRestApi('deleteWatchedProjects').returns(
      Promise.resolve(new Response(null, {status: 204}))
    );
    const saveStub = stubRestApi('saveWatchedProjects').returns(
      Promise.resolve(remaining)
    );
    await element.save();
    assert.isTrue(deleteStub.calledOnceWithExactly(removed));
    assert.isTrue(saveStub.calledOnceWithExactly(remaining));
    assert.isEmpty(element.projectsToRemove);
    assert.isFalse(spy.lastCall.args[0].detail.value);
  });

  test('empty state keeps the add form available', async () => {
    element.projects = [];
    await element.updateComplete;
    assert.include(
      queryAndAssert(element, '.emptyState').textContent ?? '',
      'No watched repositories'
    );
    assert.isNotNull(element.shadowRoot!.querySelector('#newProject'));
    assert.isNull(element.shadowRoot!.querySelector('table'));
  });

  test('mobile notification controls have labels', async () => {
    const label = queryAndAssert<HTMLElement>(element, '.mobileLabel');
    const row = queryAndAssert<HTMLElement>(element, 'tbody tr');
    assert.equal(getComputedStyle(label).display, 'none');
    assert.equal(getComputedStyle(row).display, 'table-row');
    element.style.width = '330px';
    await element.updateComplete;
    assert.equal(getComputedStyle(row).display, 'grid');
    assert.equal(getComputedStyle(label).display, 'block');
    assert.lengthOf(row.querySelectorAll('md-checkbox'), 5);
    const option = queryAndAssert<HTMLLabelElement>(
      element,
      '.notificationOption'
    );
    assert.isNotNull(option.querySelector('md-checkbox'));
    assert.isNotNull(option.querySelector('.mobileLabel'));
  });
});
