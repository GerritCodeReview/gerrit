/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../../test/common-test-setup';
import './gr-repo-labels';
import {GrRepoLabels} from './gr-repo-labels';
import {
  mockPromise,
  query,
  queryAll,
  queryAndAssert,
  stubRestApi,
} from '../../../test/test-utils';
import {RepoName} from '../../../types/common';
import {assert, fixture, html, waitUntil} from '@open-wc/testing';
import {GrButton} from '../../shared/gr-button/gr-button';
import {
  LabelDefinitionInfo,
  LabelDefinitionInfoFunction,
} from '../../../api/rest-api';
import {GrDropdownList} from '../../shared/gr-dropdown-list/gr-dropdown-list';
import {GrListView} from '../../shared/gr-list-view/gr-list-view';
import {MdCheckbox} from '@material/web/checkbox/checkbox';
import type {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import {setViewport} from '@web/test-runner-commands';
import type {LitElement} from 'lit';
import {GerritView} from '../../../services/router/router-model';
import {RepoDetailView} from '../../../models/views/repo';

const repo = 'test' as RepoName;

function createLabel(name = 'Code-Review'): LabelDefinitionInfo {
  return {
    name,
    project_name: repo,
    description: 'This is a cool label',
    function: LabelDefinitionInfoFunction.MaxWithBlock,
    values: {'+1': 'Looks good', '-1': 'Needs work', ' 0': 'No score'},
    default_value: 0,
    copy_condition: 'is:MIN',
    allow_post_submit: true,
    can_override: true,
    ignore_self_approval: false,
    branches: ['refs/heads/main'],
  };
}

suite('gr-repo-labels tests', () => {
  let element: GrRepoLabels;
  let previousViewport: {width: number; height: number};

  setup(async () => {
    previousViewport = {width: window.innerWidth, height: window.innerHeight};
    await setViewport({width: 1280, height: 800});
    element = await fixture(html`<gr-repo-labels></gr-repo-labels>`);
  });

  teardown(async () => {
    await setViewport(previousViewport);
  });

  async function settle() {
    await element.updateComplete;
    await Promise.all(
      Array.from(
        element.shadowRoot!.querySelectorAll<LitElement>(
          'gr-list-view, gr-button, gr-dialog, gr-copy-clipboard, ' +
            'gr-dropdown-list, md-outlined-text-field, md-checkbox'
        ),
        child => child.updateComplete
      )
    );
  }

  async function loadLabels(labels = [createLabel()]) {
    const stub = stubRestApi('getRepoLabels').resolves(labels);
    stubRestApi('getRepoAccessRights').resolves(undefined);
    element.repo = repo;
    await element.updateComplete;
    await waitUntil(() => !element.loading);
    await settle();
    return stub;
  }

  async function makeOwner() {
    element.isProjectOwner = true;
    element.disableSaveWithoutReview = false;
    element.showSaveForReviewButton = true;
    await settle();
  }

  async function openCreate() {
    queryAndAssert<GrListView>(element, 'gr-list-view').dispatchEvent(
      new CustomEvent('create-clicked', {bubbles: true, composed: true})
    );
    await settle();
  }

  async function openEdit() {
    queryAndAssert<GrButton>(element, '.editBtn').click();
    await settle();
  }

  async function input(selector: string, value: string) {
    const field = queryAndAssert<MdOutlinedTextField | HTMLTextAreaElement>(
      element,
      selector
    );
    field.value = value;
    field.dispatchEvent(new Event('input', {bubbles: true, composed: true}));
    await settle();
  }

  function saveButton() {
    return queryAndAssert<GrButton>(element, '#createDialog .save-button');
  }

  function reviewButton() {
    return queryAndAssert<GrButton>(element, '#createDialog .save-for-review');
  }

  suite('loading', () => {
    let pending: ReturnType<typeof mockPromise<LabelDefinitionInfo[]>>;

    setup(async () => {
      pending = mockPromise<LabelDefinitionInfo[]>();
      stubRestApi('getRepoLabels').returns(pending);
      stubRestApi('getRepoAccessRights').resolves(undefined);
      element.repo = repo;
      await settle();
    });

    teardown(async () => {
      pending.resolve([]);
      await waitUntil(() => !element.loading);
    });

    test('render loading', () => {
      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <gr-list-view
            modern-layout=""
            desktop-layout=""
            local-filter=""
            data-no-actions=""
          >
            <slot name="admin-heading" slot="mobile-heading"></slot>
            <slot name="admin-tabs" slot="after-heading"></slot>
            <div class="pageHeading" slot="heading">
              <gr-icon icon="label" aria-hidden="true"></gr-icon>
              <h1>Labels</h1>
              <p>Manage voting labels, scores and review options.</p>
            </div>
            <div id="loadingContainer" class="listMessage" role="status">
              Loading...
            </div>
          </gr-list-view>
        `
      );
    });
  });

  suite('labels list', () => {
    setup(async () => {
      await loadLabels();
    });

    test('render', () => {
      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <gr-list-view
            modern-layout=""
            data-no-actions=""
            desktop-layout=""
            local-filter=""
          >
            <slot name="admin-heading" slot="mobile-heading"> </slot>
            <slot name="admin-tabs" slot="after-heading"> </slot>
            <div class="pageHeading" slot="heading">
              <gr-icon aria-hidden="true" icon="label"> </gr-icon>
              <h1>Labels</h1>
              <p>Manage voting labels, scores and review options.</p>
            </div>
            <div class="configList" id="labels">
              <article aria-label="Code-Review" class="configCard">
                <header class="cardHeading">
                  <h2 class="name">Code-Review</h2>
                  <p class="cardDescription">This is a cool label</p>
                </header>
                <div class="cardBody">
                  <div class="labelDetails">
                    <section class="labelConfiguration">
                      <div class="sectionHeading">
                        <h3>Configuration</h3>
                      </div>
                      <dl class="configFields">
                        <dt>Function</dt>
                        <dd class="function">
                          MaxWithBlock
                          <span
                            class="deprecatedLabel"
                            title="This label function is deprecated."
                          >
                            (Deprecated)
                          </span>
                        </dd>
                        <dt>Default value</dt>
                        <dd class="defaultValue">0</dd>
                      </dl>
                      <div class="desktopSettings">
                        <dl class="configFields">
                          <dt>Copy condition</dt>
                          <dd class="copyCondition">
                            <code class="expressionValue"> is:MIN </code>
                          </dd>
                          <dt>Branches</dt>
                          <dd class="branches">
                            <div class="branchList">
                              <span class="branchValue"> refs/heads/main </span>
                            </div>
                          </dd>
                          <dt>Allow post submit</dt>
                          <dd class="allowPostSubmit">
                            <span class="booleanValue enabled"> Yes </span>
                          </dd>
                          <dt>Can override</dt>
                          <dd class="canOverride">
                            <span class="booleanValue enabled"> Yes </span>
                          </dd>
                          <dt>Ignore self approval</dt>
                          <dd class="ignoreSelfApproval">
                            <span class="booleanValue"> No </span>
                          </dd>
                        </dl>
                      </div>
                    </section>
                    <section class="labelValues">
                      <div class="valuesHeader">
                        <h3>Voting values</h3>
                        <div class="valuesControls">
                          <div
                            aria-label="Display format for Code-Review"
                            class="viewSwitcher"
                            role="group"
                          >
                            <button aria-pressed="true" type="button">
                              Formatted
                            </button>
                            <button aria-pressed="false" type="button">
                              JSON
                            </button>
                          </div>
                          <gr-copy-clipboard
                            class="copyValues"
                            copytargetname="Voting values"
                            hideinput=""
                          >
                          </gr-copy-clipboard>
                        </div>
                      </div>
                      <div class="valuesSurface">
                        <table
                          aria-label="Voting values for Code-Review"
                          class="valuesTable"
                        >
                          <thead>
                            <tr>
                              <th class="scoreColumn" scope="col">Value</th>
                              <th scope="col">Description</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr>
                              <td>
                                <span class="voteScore"> -1 </span>
                              </td>
                              <td>
                                <div class="voteDescription">
                                  <span> Needs work </span>
                                </div>
                              </td>
                            </tr>
                            <tr>
                              <td>
                                <span class="voteScore"> 0 </span>
                              </td>
                              <td>
                                <div class="voteDescription">
                                  <span> No score </span>
                                  <span class="defaultVote"> Default </span>
                                </div>
                              </td>
                            </tr>
                            <tr>
                              <td>
                                <span class="voteScore"> +1 </span>
                              </td>
                              <td>
                                <div class="voteDescription">
                                  <span> Looks good </span>
                                </div>
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </section>
                    <details class="mobileSettings">
                      <summary>
                        Additional configuration
                        <gr-icon aria-hidden="true" icon="expand_more">
                        </gr-icon>
                      </summary>
                      <dl class="configFields">
                        <dt>Copy condition</dt>
                        <dd class="copyCondition">
                          <code class="expressionValue"> is:MIN </code>
                        </dd>
                        <dt>Branches</dt>
                        <dd class="branches">
                          <div class="branchList">
                            <span class="branchValue"> refs/heads/main </span>
                          </div>
                        </dd>
                        <dt>Allow post submit</dt>
                        <dd class="allowPostSubmit">
                          <span class="booleanValue enabled"> Yes </span>
                        </dd>
                        <dt>Can override</dt>
                        <dd class="canOverride">
                          <span class="booleanValue enabled"> Yes </span>
                        </dd>
                        <dt>Ignore self approval</dt>
                        <dd class="ignoreSelfApproval">
                          <span class="booleanValue"> No </span>
                        </dd>
                      </dl>
                    </details>
                  </div>
                </div>
              </article>
            </div>
          </gr-list-view>
        `
      );
    });

    suite('as admin', () => {
      setup(async () => {
        await makeOwner();
      });

      test('render as admin', () => {
        // prettier-ignore
        assert.shadowDom.equal(
          element,
          /* HTML */ `
       <gr-list-view modern-layout=""
         desktop-layout=""
         local-filter=""
       >
         <slot
           name="admin-heading"
           slot="mobile-heading"
         >
         </slot>
         <slot
           name="admin-tabs"
           slot="after-heading"
         >
         </slot>
         <div
           class="pageHeading"
           slot="heading"
         >
           <gr-icon
             aria-hidden="true"
             icon="label"
           >
           </gr-icon>
           <h1>
             Labels
           </h1>
           <p>
             Manage voting labels, scores and review options.
           </p>
         </div>
         <div
           class="configList"
           id="labels"
         >
           <article
             aria-label="Code-Review"
             class="configCard"
             data-editable=""
           >
             <header class="cardHeading">
               <h2 class="name">
                 Code-Review
               </h2>
               <p class="cardDescription">
                 This is a cool label
               </p>
             </header>
             <div class="cardBody">
               <div class="labelDetails">
                 <section class="labelConfiguration">
                   <div class="sectionHeading">
                     <h3>
                       Configuration
                     </h3>
                   </div>
                   <dl class="configFields">
                     <dt>
                       Function
                     </dt>
                     <dd class="function">
                       MaxWithBlock
                       <span
                         class="deprecatedLabel"
                         title="This label function is deprecated."
                       >
                         (Deprecated)
                       </span>
                     </dd>
                     <dt>
                       Default value
                     </dt>
                     <dd class="defaultValue">
                       0
                     </dd>
                   </dl>
                   <div class="desktopSettings">
                     <dl class="configFields">
                       <dt>
                         Copy condition
                       </dt>
                       <dd class="copyCondition">
                         <code class="expressionValue">
                           is:MIN
                         </code>
                       </dd>
                       <dt>
                         Branches
                       </dt>
                       <dd class="branches">
                         <div class="branchList">
                           <span class="branchValue">
                             refs/heads/main
                           </span>
                         </div>
                       </dd>
                       <dt>
                         Allow post submit
                       </dt>
                       <dd class="allowPostSubmit">
                         <span class="booleanValue enabled">
                           Yes
                         </span>
                       </dd>
                       <dt>
                         Can override
                       </dt>
                       <dd class="canOverride">
                         <span class="booleanValue enabled">
                           Yes
                         </span>
                       </dd>
                       <dt>
                         Ignore self approval
                       </dt>
                       <dd class="ignoreSelfApproval">
                         <span class="booleanValue">
                           No
                         </span>
                       </dd>
                     </dl>
                   </div>
                 </section>
                 <section class="labelValues">
                   <div class="valuesHeader">
                     <h3>
                       Voting values
                     </h3>
                     <div class="valuesControls">
                       <div
                         aria-label="Display format for Code-Review"
                         class="viewSwitcher"
                         role="group"
                       >
                         <button
                           aria-pressed="true"
                           type="button"
                         >
                           Formatted
                         </button>
                         <button
                           aria-pressed="false"
                           type="button"
                         >
                           JSON
                         </button>
                       </div>
                       <gr-copy-clipboard
                         class="copyValues"
                         copytargetname="Voting values"
                         hideinput=""
                       >
                       </gr-copy-clipboard>
                     </div>
                   </div>
                   <div class="valuesSurface">
                     <table
                       aria-label="Voting values for Code-Review"
                       class="valuesTable"
                     >
                       <thead>
                         <tr>
                           <th
                             class="scoreColumn"
                             scope="col"
                           >
                             Value
                           </th>
                           <th scope="col">
                             Description
                           </th>
                         </tr>
                       </thead>
                       <tbody>
                         <tr>
                           <td>
                             <span class="voteScore">
                                -1
                             </span>
                           </td>
                           <td>
                             <div class="voteDescription">
                               <span>
                                 Needs work
                               </span>
                             </div>
                           </td>
                         </tr>
                         <tr>
                           <td>
                             <span class="voteScore">
                               0
                             </span>
                           </td>
                           <td>
                             <div class="voteDescription">
                               <span>
                                 No score
                               </span>
                               <span class="defaultVote">
                                 Default
                               </span>
                             </div>
                           </td>
                         </tr>
                         <tr>
                           <td>
                             <span class="voteScore">
                               +1
                             </span>
                           </td>
                           <td>
                             <div class="voteDescription">
                               <span>
                                 Looks good
                               </span>
                             </div>
                           </td>
                         </tr>
                       </tbody>
                     </table>
                   </div>
                 </section>
                 <details class="mobileSettings">
                   <summary>
                     Additional configuration
                     <gr-icon
                       aria-hidden="true"
                       icon="expand_more"
                     >
                     </gr-icon>
                   </summary>
                   <dl class="configFields">
                     <dt>
                       Copy condition
                     </dt>
                     <dd class="copyCondition">
                       <code class="expressionValue">
                         is:MIN
                       </code>
                     </dd>
                     <dt>
                       Branches
                     </dt>
                     <dd class="branches">
                       <div class="branchList">
                         <span class="branchValue">
                           refs/heads/main
                         </span>
                       </div>
                     </dd>
                     <dt>
                       Allow post submit
                     </dt>
                     <dd class="allowPostSubmit">
                       <span class="booleanValue enabled">
                         Yes
                       </span>
                     </dd>
                     <dt>
                       Can override
                     </dt>
                     <dd class="canOverride">
                       <span class="booleanValue enabled">
                         Yes
                       </span>
                     </dd>
                     <dt>
                       Ignore self approval
                     </dt>
                     <dd class="ignoreSelfApproval">
                       <span class="booleanValue">
                         No
                       </span>
                     </dd>
                   </dl>
                 </details>
               </div>
             </div>
             <div class="cardActions">
               <gr-button
                 aria-disabled="false"
                 aria-label="Edit Code-Review"
                 class="editBtn"
                 link=""
                 role="button"
                 tabindex="0"
               >
                 Edit
               </gr-button>
               <gr-button
                 aria-disabled="false"
                 aria-label="Delete Code-Review"
                 class="deleteBtn"
                 link=""
                 role="button"
                 tabindex="0"
               >
                 Delete
               </gr-button>
             </div>
           </article>
         </div>
       </gr-list-view>
       <dialog
         id="createDialog"
         tabindex="-1"
       >
         <gr-dialog role="dialog">
           <div
             class="header"
             slot="header"
           >
             Create Label
           </div>
           <div
             class="main"
             slot="main"
           >
             <div class="gr-form-styles">
               <div id="form">
                 <section>
                   <div class="title-flex">
                     <span class="title">
                       Name
                     </span>
                   </div>
                   <div class="value-flex">
                     <span class="value">
                       <md-outlined-text-field
                         autocomplete=""
                         class="showBlueFocusBorder"
                         data-aria-label="Name"
                         id="name"
                         inputmode=""
                         required=""
                         type="text"
                       >
                       </md-outlined-text-field>
                     </span>
                   </div>
                 </section>
                 <section>
                   <div class="title-flex">
                     <span class="title">
                       Description
                     </span>
                   </div>
                   <div class="value-flex">
                     <span class="value">
                       <md-outlined-text-field
                         autocomplete=""
                         class="showBlueFocusBorder"
                         data-aria-label="Description"
                         id="description"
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
                       Function
                     </span>
                   </div>
                   <div class="value-flex">
                     <span class="value">
                       <gr-dropdown-list>
                       </gr-dropdown-list>
                     </span>
                   </div>
                 </section>
                 <section>
                   <div class="title-flex">
                     <span class="title">
                       Default Value
                     </span>
                   </div>
                   <div class="value-flex">
                     <span class="value">
                       <md-outlined-text-field
                         autocomplete=""
                         class="showBlueFocusBorder"
                         data-aria-label="Default value"
                         id="defaultValue"
                         inputmode=""
                         max="32767"
                         min="-32768"
                         step="1"
                         type="number"
                       >
                       </md-outlined-text-field>
                     </span>
                   </div>
                 </section>
                 <section>
                   <div class="title-flex">
                     <span class="title">
                       Copy Condition
                     </span>
                   </div>
                   <div class="value-flex">
                     <span class="value">
                       <md-outlined-text-field
                         autocomplete=""
                         class="showBlueFocusBorder"
                         data-aria-label="Copy Condition"
                         id="copyCondition"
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
                       Can Override
                     </span>
                   </div>
                   <div class="value-flex">
                     <span class="value">
                       <md-checkbox
                         checked=""
                         data-aria-label="Can Override"
                         id="canOverride"
                       >
                       </md-checkbox>
                     </span>
                   </div>
                 </section>
                 <section>
                   <div class="title-flex">
                     <span class="title">
                       Allow Post Submit
                     </span>
                   </div>
                   <div class="value-flex">
                     <span class="value">
                       <md-checkbox
                         data-aria-label="Allow Post Submit"
                         id="allowPostSubmit"
                       >
                       </md-checkbox>
                     </span>
                   </div>
                 </section>
                 <section>
                   <div class="title-flex">
                     <span class="title">
                       Ignore Self Approval
                     </span>
                   </div>
                   <div class="value-flex">
                     <span class="value">
                       <md-checkbox
                         data-aria-label="Ignore Self Approval"
                         id="ignoreSelfApproval"
                       >
                       </md-checkbox>
                     </span>
                   </div>
                 </section>
                 <section>
                   <div class="title-flex">
                     <span class="title">
                       Branches
                     </span>
                   </div>
                   <div class="value-flex">
                     <span class="value">
                       <textarea
                         aria-label="Branches"
                         id="branches"
                         placeholder="One branch pattern per line"
                         rows="2"
                       >
                       </textarea>
                     </span>
                   </div>
                 </section>
                 <section>
                   <div class="title-flex">
                     <label
                       class="title"
                       for="values"
                     >
                       Values
                     </label>
                   </div>
                   <div class="value-flex">
                     <span class="value">
                       <textarea
                         aria-describedby="valuesHelp valuesError"
                         aria-invalid="false"
                         aria-label="Voting values as JSON"
                         id="values"
                         spellcheck="false"
                       >
                       </textarea>
                       <div
                         class="fieldHelp"
                         id="valuesHelp"
                       >
                         Enter a JSON object mapping whole-number scores to descriptions.
              Positive scores may include a leading +.
                       </div>
                       <div
                         aria-live="polite"
                         class="validationError"
                         hidden=""
                         id="valuesError"
                         role="status"
                       >
                       </div>
                     </span>
                   </div>
                 </section>
               </div>
             </div>
           </div>
           <div
             class="footer"
             slot="footer"
           >
             <gr-button
               aria-disabled="false"
               link=""
               role="button"
               tabindex="0"
             >
               Cancel
             </gr-button>
             <gr-button
               aria-disabled="true"
               class="action save-button"
               disabled=""
               link=""
               primary=""
               role="button"
               tabindex="-1"
             >
               Create
             </gr-button>
             <gr-button
               aria-disabled="true"
               class="action save-for-review"
               disabled=""
               link=""
               primary=""
               role="button"
               tabindex="-1"
             >
               Save for review
             </gr-button>
           </div>
         </gr-dialog>
       </dialog>
       <dialog
         id="deleteDialog"
         tabindex="-1"
       >
         <gr-dialog role="dialog">
           <div
             class="header"
             slot="header"
           >
             Delete Label
           </div>
           <div
             class="main"
             slot="main"
           >
             Are you sure you want to delete the label
            ""?
           </div>
           <div
             class="footer"
             slot="footer"
           >
             <gr-button
               aria-disabled="false"
               link=""
               role="button"
               tabindex="0"
             >
               Cancel
             </gr-button>
             <gr-button
               aria-disabled="false"
               class="action"
               link=""
               role="button"
               tabindex="0"
             >
               Delete
             </gr-button>
             <gr-button
               aria-disabled="false"
               class="action"
               link=""
               primary=""
               role="button"
               tabindex="0"
             >
               Delete for review
             </gr-button>
           </div>
         </gr-dialog>
       </dialog>
          `
        );
      });

      test('open edit dialog', async () => {
        await openEdit();

        // Verify dialog is open and has correct title
        const dialog = queryAndAssert<HTMLDialogElement>(
          element,
          '#createDialog'
        );
        assert.isTrue(dialog.open);

        const dialogTitle = queryAndAssert<HTMLElement>(element, '.header');
        assert.equal(dialogTitle.textContent?.trim(), 'Edit Label');

        // Verify form is populated with correct data
        const nameInput = queryAndAssert<MdOutlinedTextField>(element, '#name');
        assert.equal(nameInput.value, 'Code-Review');
        assert.isTrue(nameInput.disabled);

        const descriptionInput = queryAndAssert<MdOutlinedTextField>(
          element,
          '#description'
        );
        assert.equal(descriptionInput.value, 'This is a cool label');

        const functionDropdown = queryAndAssert<GrDropdownList>(
          element,
          'gr-dropdown-list'
        );
        assert.equal(functionDropdown.value, 'MaxWithBlock');
        assert.deepEqual(
          functionDropdown.items,
          Object.values(LabelDefinitionInfoFunction).map(fun => {
            return {
              text: fun,
              value: fun,
            };
          })
        );

        const copyConditionInput = queryAndAssert<MdOutlinedTextField>(
          element,
          '#copyCondition'
        );
        assert.equal(copyConditionInput.value, 'is:MIN');

        const canOverrideInput = queryAndAssert<MdCheckbox>(
          element,
          '#canOverride'
        );
        assert.isTrue(canOverrideInput.checked);

        const allowPostSubmitInput = queryAndAssert<MdCheckbox>(
          element,
          '#allowPostSubmit'
        );
        assert.isTrue(allowPostSubmitInput.checked);

        const ignoreSelfApprovalInput = queryAndAssert<MdCheckbox>(
          element,
          '#ignoreSelfApproval'
        );
        assert.isFalse(ignoreSelfApprovalInput.checked);

        const branchesTextarea = queryAndAssert<HTMLTextAreaElement>(
          element,
          '#branches'
        );
        assert.equal(branchesTextarea.value, 'refs/heads/main');

        // Verify save button is enabled
        assert.isFalse(saveButton().disabled);
      });

      test('open create dialog', async () => {
        await openCreate();

        // Verify dialog is open and has correct title
        const dialog = queryAndAssert<HTMLDialogElement>(
          element,
          '#createDialog'
        );
        assert.isTrue(dialog.open);

        const dialogTitle = queryAndAssert<HTMLElement>(element, '.header');
        assert.equal(dialogTitle.textContent?.trim(), 'Create Label');

        const copyConditionInput = queryAndAssert<MdOutlinedTextField>(
          element,
          '#copyCondition'
        );
        assert.equal(copyConditionInput.value, '');
      });

      test('unset_copy_condition is set when copy_condition is cleared', async () => {
        const updateLabelStub = stubRestApi('updateRepoLabel').returns(
          Promise.resolve(undefined)
        );

        await openEdit();

        const copyConditionInput = queryAndAssert<MdOutlinedTextField>(
          element,
          '#copyCondition'
        );
        copyConditionInput.value = '';
        copyConditionInput.dispatchEvent(
          new CustomEvent('input', {
            bubbles: true,
            composed: true,
          })
        );
        await element.updateComplete;

        const saveButton = queryAndAssert<GrButton>(
          element,
          'gr-dialog gr-button.action.save-button'
        );
        saveButton.click();
        await element.updateComplete;

        await waitUntil(() => updateLabelStub.calledOnce);
        assert.isTrue(updateLabelStub.calledOnce);
        assert.isTrue(updateLabelStub.firstCall.args[2].unset_copy_condition);
      });
    });
  });

  suite('filtering and voting values', () => {
    test('filters locally across label configuration and voting descriptions', async () => {
      const getLabels = await loadLabels([
        createLabel(),
        {
          ...createLabel('Verified'),
          description: 'Build results',
          values: {' 0': 'No score', '+1': 'Build passed'},
        },
      ]);
      const list = queryAndAssert<GrListView>(element, 'gr-list-view');
      list.dispatchEvent(
        new CustomEvent('local-filter-changed', {detail: 'BUILD passed'})
      );
      await settle();
      assert.deepEqual(
        Array.from(queryAll<HTMLElement>(element, '.configCard h2'), name =>
          name.textContent?.trim()
        ),
        ['Verified']
      );
      assert.isTrue(getLabels.calledOnce);
      assert.lengthOf(element.labels ?? [], 2);
      list.dispatchEvent(
        new CustomEvent('local-filter-changed', {detail: 'missing'})
      );
      await settle();
      assert.include(
        queryAndAssert(element, '.listMessage').textContent ?? '',
        'No matching labels found.'
      );
      list.dispatchEvent(new CustomEvent('local-filter-changed', {detail: ''}));
      await settle();
      assert.lengthOf(queryAll(element, '.configCard'), 2);
      assert.isTrue(getLabels.calledOnce);
    });

    test('route filter changes do not reload labels', async () => {
      const getLabels = await loadLabels();
      element.params = {
        view: GerritView.REPO,
        repo,
        detail: RepoDetailView.LABELS,
        filter: 'is:MIN',
      };
      await settle();
      assert.equal(element.filter, 'is:MIN');
      assert.lengthOf(queryAll(element, '.configCard'), 1);
      assert.isTrue(getLabels.calledOnce);
    });

    test('renders all labels without server pagination', async () => {
      await loadLabels(
        Array.from({length: 26}, (_, i) => createLabel(`Label-${i}`))
      );
      assert.lengthOf(queryAll(element, '.configCard'), 26);
    });

    test('sorts numeric scores, marks the default and preserves JSON keys', async () => {
      const label = createLabel();
      await loadLabels([label, createLabel('Verified')]);
      const cards = queryAll<HTMLElement>(element, '.configCard');
      assert.deepEqual(
        Array.from(cards[0].querySelectorAll('.voteScore'), score =>
          score.textContent?.trim()
        ),
        ['-1', '0', '+1']
      );
      assert.equal(
        cards[0].querySelector('.defaultVote')?.textContent?.trim(),
        'Default'
      );
      queryAndAssert<HTMLButtonElement>(
        cards[0],
        '.viewSwitcher button:last-child'
      ).click();
      await settle();
      assert.equal(
        queryAndAssert(cards[0], '.valuesJson code').textContent,
        JSON.stringify(label.values, null, 2)
      );
      assert.exists(query(cards[1], '.valuesTable'));
      assert.deepEqual(element.labels![0].values, label.values);
      queryAndAssert<HTMLButtonElement>(
        cards[0],
        '.viewSwitcher button:first-child'
      ).click();
      await settle();
      assert.exists(query(cards[0], '.valuesTable'));
    });

    test('shows empty state when no labels are configured', async () => {
      await loadLabels([]);
      assert.include(
        queryAndAssert(element, '.listMessage').textContent ?? '',
        'No labels configured.'
      );
    });

    test('shows a retry action after loading fails', async () => {
      const getLabels = stubRestApi('getRepoLabels').resolves(undefined);
      stubRestApi('getRepoAccessRights').resolves(undefined);
      element.repo = repo;
      await element.updateComplete;
      await waitUntil(() => !element.loading);
      await settle();
      assert.include(
        queryAndAssert(element, '.listMessage').textContent ?? '',
        'Unable to load repository labels.'
      );
      getLabels.resolves([createLabel()]);
      queryAndAssert<GrButton>(element, '.listMessage gr-button').click();
      await waitUntil(() => !element.loading);
      await settle();
      assert.lengthOf(queryAll(element, '.configCard'), 1);
      assert.isTrue(getLabels.calledTwice);
    });

    test('ignores an outdated repository response', async () => {
      const oldLabels = mockPromise<LabelDefinitionInfo[]>();
      const newLabels = mockPromise<LabelDefinitionInfo[]>();
      const otherRepo = 'other' as RepoName;
      const getLabels = stubRestApi('getRepoLabels');
      getLabels.withArgs(repo).returns(oldLabels);
      getLabels.withArgs(otherRepo).returns(newLabels);
      stubRestApi('getRepoAccessRights').resolves(undefined);
      element.repo = repo;
      await element.updateComplete;
      element.repo = otherRepo;
      await element.updateComplete;
      newLabels.resolve([createLabel('New')]);
      await waitUntil(() => !element.loading);
      oldLabels.resolve([createLabel('Old')]);
      await oldLabels;
      await settle();
      assert.deepEqual(
        element.labels?.map(label => label.name),
        ['New']
      );
    });
  });

  suite('admin', () => {
    setup(async () => {
      await loadLabels();
      await makeOwner();
      await openCreate();
    });

    test('save button is disabled when require_change_for_config_update is set', async () => {
      await input('#name', 'Test');
      element.disableSaveWithoutReview = true;
      await settle();
      assert.isTrue(saveButton().disabled);
      assert.isFalse(reviewButton().disabled);
    });

    test('requires a non-blank name', async () => {
      assert.isTrue(saveButton().disabled);
      await input('#name', '   ');
      assert.isTrue(saveButton().disabled);
      assert.isTrue(reviewButton().disabled);
      await input('#name', 'Verified');
      assert.isFalse(saveButton().disabled);
      assert.isFalse(reviewButton().disabled);
    });

    test('rejects invalid voting values and preserves the entered text', async () => {
      await input('#name', 'Verified');
      const original = element.newLabel.values;
      for (const [value, error] of [
        ['{', 'Invalid JSON syntax.'],
        ['[]', 'Values must be a JSON object'],
        ['{}', 'At least one voting value is required.'],
        ['{"0.5":"Fraction"}', 'Invalid voting value'],
        ['{"1e2":"Scientific"}', 'Invalid voting value'],
        ['{"32768":"Too large"}', 'out of range'],
        ['{"-32769":"Too small"}', 'out of range'],
        ['{"+1":"First","1":"Duplicate"}', 'Duplicate voting value'],
        ['{"0":2}', 'must be a string'],
        ['{"0":"   "}', 'cannot be empty'],
      ]) {
        await input('#values', value);
        assert.equal(
          queryAndAssert<HTMLTextAreaElement>(element, '#values').value,
          value
        );
        assert.include(
          queryAndAssert(element, '#valuesError').textContent ?? '',
          error
        );
        assert.deepEqual(element.newLabel.values, original);
        assert.isTrue(saveButton().disabled);
        assert.isTrue(reviewButton().disabled);
      }
      const valid = {'-32768': 'Minimum', ' 0': 'Neutral', '+32767': 'Maximum'};
      await input('#values', JSON.stringify(valid));
      assert.deepEqual(element.newLabel.values, valid);
      assert.isTrue(
        queryAndAssert<HTMLElement>(element, '#valuesError').hidden
      );
      assert.isFalse(saveButton().disabled);
      assert.isFalse(reviewButton().disabled);
    });

    test('requires the default value to exist in the voting values', async () => {
      await input('#name', 'Verified');
      await input('#values', '{"-1":"Fail","+1":"Pass"}');
      const defaultValue = queryAndAssert<MdOutlinedTextField>(
        element,
        '#defaultValue'
      );
      assert.isTrue(defaultValue.error);
      assert.include(
        defaultValue.errorText,
        'must be defined in the voting values'
      );
      assert.isTrue(saveButton().disabled);
      assert.isTrue(reviewButton().disabled);
      await input('#defaultValue', '1');
      assert.isFalse(defaultValue.error);
      assert.isFalse(saveButton().disabled);
      assert.isFalse(reviewButton().disabled);
      await input('#defaultValue', '0.5');
      assert.isTrue(defaultValue.error);
      assert.isTrue(saveButton().disabled);
      await input('#defaultValue', '32768');
      assert.isTrue(defaultValue.error);
      assert.isTrue(reviewButton().disabled);
    });

    test('creates a label with trimmed name and validated voting values', async () => {
      const create = stubRestApi('createRepoLabel').resolves(undefined);
      await input('#name', ' Verified ');
      await input('#values', '{" 0":"Neutral","+1":"Pass"}');
      await input('#defaultValue', '1');
      saveButton().click();
      await waitUntil(
        () => !queryAndAssert<HTMLDialogElement>(element, '#createDialog').open
      );
      assert.isTrue(create.calledOnce);
      assert.equal(create.firstCall.args[0], repo);
      assert.equal(create.firstCall.args[1], 'Verified');
      assert.equal(create.firstCall.args[2].default_value, 1);
      assert.deepEqual(create.firstCall.args[2].values, {
        ' 0': 'Neutral',
        '+1': 'Pass',
      });
    });

    test('submits the validated label for review', async () => {
      const review = stubRestApi('saveRepoLabelsForReview').resolves(undefined);
      await input('#name', ' Verified ');
      await input('#values', '{" 0":"Neutral","+1":"Pass"}');
      element.disableSaveWithoutReview = true;
      await settle();
      reviewButton().click();
      await waitUntil(() => review.calledOnce && !reviewButton().disabled);
      assert.equal(review.firstCall.args[0], repo);
      const created = review.firstCall.args[1].create;
      assert.lengthOf(created ?? [], 1);
      assert.equal(created?.[0].name, 'Verified');
      assert.deepEqual(created?.[0].values, {' 0': 'Neutral', '+1': 'Pass'});
    });

    test('keeps the editor open if saving fails', async () => {
      const create = stubRestApi('createRepoLabel').rejects(
        new Error('Save failed')
      );
      await input('#name', 'Verified');
      saveButton().click();
      await waitUntil(() => create.calledOnce && !saveButton().disabled);
      assert.isTrue(
        queryAndAssert<HTMLDialogElement>(element, '#createDialog').open
      );
      assert.equal(element.newLabel.name, 'Verified');
    });

    test('cancelling resets the validation state', async () => {
      await input('#name', 'Verified');
      await input('#values', '{');
      queryAndAssert<GrButton>(
        element,
        '#createDialog .footer gr-button:first-child'
      ).click();
      await settle();
      await openCreate();
      assert.equal(
        queryAndAssert<MdOutlinedTextField>(element, '#name').value,
        ''
      );
      assert.isTrue(
        queryAndAssert<HTMLElement>(element, '#valuesError').hidden
      );
      assert.isTrue(saveButton().disabled);
    });

    test('delete dialog respects review-only permissions', async () => {
      queryAndAssert<GrButton>(
        element,
        '#createDialog .footer gr-button:first-child'
      ).click();
      element.disableSaveWithoutReview = true;
      await settle();
      queryAndAssert<GrButton>(element, '.deleteBtn').click();
      await settle();
      const dialog = queryAndAssert<HTMLDialogElement>(
        element,
        '#deleteDialog'
      );
      assert.isTrue(dialog.open);
      assert.include(dialog.textContent ?? '', 'Code-Review');
      const buttons = dialog.querySelectorAll<GrButton>('.footer .action');
      assert.isTrue(buttons[0].disabled);
      assert.isFalse(buttons[1].disabled);
    });
  });
});
