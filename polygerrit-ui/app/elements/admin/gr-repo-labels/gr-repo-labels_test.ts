/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {MdFilterChip} from '@material/web/chips/filter-chip';
import '../../../test/common-test-setup';
import './gr-repo-labels';
import {GrRepoLabels} from './gr-repo-labels';
import {
  mockPromise,
  query,
  queryAll,
  queryAndAssert,
  stubFlags as stubExperimentFlags,
  stubRestApi,
  waitEventLoop,
} from '../../../test/test-utils';
import {RepoName} from '../../../types/common';
import {assert, fixture, html, waitUntil} from '@open-wc/testing';
import {GrButton} from '../../shared/gr-button/gr-button';
import {
  LabelDefinitionInfo,
  LabelDefinitionInfoFunction,
} from '../../../api/rest-api';
import {type MdOutlinedSelect} from '@material/web/select/outlined-select';
import {type MdSelectOption} from '@material/web/select/select-option';
import {GrListView} from '../../shared/gr-list-view/gr-list-view';
import {MdCheckbox} from '@material/web/checkbox/checkbox';
import {type MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import {setViewport} from '@web/test-runner-commands';
import {type LitElement} from 'lit';
import {GerritView} from '../../../services/router/router-model';
import {RepoDetailView} from '../../../models/views/repo';
import {KnownExperimentId} from '../../../services/flags/flags';
import {GrDropdownList} from '../../shared/gr-dropdown-list/gr-dropdown-list';

suite('gr-repo-labels tests', () => {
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

  let element: GrRepoLabels;
  let previousViewport: {width: number; height: number};

  suite('modern layout', () => {
    setup(async () => {
      stubExperimentFlags('isEnabled')
        .withArgs(KnownExperimentId.ADMIN_MODERN_LAYOUT)
        .returns(true);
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
              'md-outlined-select, md-select-option, ' +
              'md-outlined-text-field, md-checkbox'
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
      return queryAndAssert<GrButton>(
        element,
        '#createDialog .save-for-review'
      );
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
              local-pagination=""
              separate-cards=""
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
              local-pagination=""
              separate-cards=""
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
                    <div class="cardTitle">
                      <gr-icon aria-hidden="true" icon="label"></gr-icon>
                      <div class="cardName">
                        <h2 class="name">Code-Review</h2>
                        <p class="cardDescription">This is a cool label</p>
                      </div>
                    </div>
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
                              class="adminStatus deprecatedLabel"
                              data-tone="warning"
                              title="This label function is deprecated."
                            >
                              <gr-icon
                                class="adminStatusIcon"
                                icon="warning"
                                aria-hidden="true"
                              ></gr-icon>
                              (Deprecated)
                            </span>
                          </dd>
                          <dt>Default value</dt>
                          <dd class="defaultValue">0</dd>
                        </dl>
                        <dl class="configFields">
                          <dt>Copy condition</dt>
                          <dd class="copyCondition">
                            <code class="expressionValue"> is:MIN </code>
                            <gr-copy-clipboard
                              copytargetname="Copy condition"
                              hideinput=""
                            >
                            </gr-copy-clipboard>
                          </dd>
                          <dt>Branches</dt>
                          <dd class="branches">
                            <div class="branchList">
                              <span class="branchValue"> refs/heads/main </span>
                            </div>
                          </dd>
                          <dt>Allow post submit</dt>
                          <dd class="allowPostSubmit">
                            <span
                              class="adminStatus booleanValue enabled"
                              data-tone="positive"
                              ><gr-icon
                                class="adminStatusIcon"
                                icon="check"
                                aria-hidden="true"
                              ></gr-icon
                              >Yes</span
                            >
                          </dd>
                          <dt>Can override</dt>
                          <dd class="canOverride">
                            <span
                              class="adminStatus booleanValue enabled"
                              data-tone="positive"
                              ><gr-icon
                                class="adminStatusIcon"
                                icon="check"
                                aria-hidden="true"
                              ></gr-icon
                              >Yes</span
                            >
                          </dd>
                          <dt>Ignore self approval</dt>
                          <dd class="ignoreSelfApproval">
                            <span
                              class="adminStatus booleanValue"
                              data-tone="neutral"
                              ><gr-icon
                                class="adminStatusIcon"
                                icon="close"
                                aria-hidden="true"
                              ></gr-icon
                              >No</span
                            >
                          </dd>
                        </dl>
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
                              <md-filter-chip
                                label="Formatted"
                                selected=""
                              ></md-filter-chip>
                              <md-filter-chip label="JSON"></md-filter-chip>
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
                    </div>
                  </div>
                </article>
              </div>
            </gr-list-view>
          `,
          {
            ignoreAttributes: [
              {
                tags: ['md-filter-chip'],
                attributes: [
                  'role',
                  'tabindex',
                  'aria-checked',
                  'data-aria-checked',
                  'has-selected-icon',
                  'has-icon',
                ],
              },
            ],
          }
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
              local-pagination=""
              separate-cards=""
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
                 <div class="cardTitle">
                   <gr-icon aria-hidden="true" icon="label"></gr-icon>
                   <div class="cardName">
                        <h2 class="name">Code-Review</h2>
                        <p class="cardDescription">This is a cool label</p>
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
                     <span class="cardActionContent">
                       <gr-icon aria-hidden="true" icon="edit"></gr-icon>
                       <span>Edit</span>
                     </span>
                   </gr-button>
                   <gr-button
                     aria-disabled="false"
                     aria-label="Delete Code-Review"
                     class="deleteBtn"
                     link=""
                     role="button"
                     tabindex="0"
                   >
                     <span class="cardActionContent">
                       <gr-icon aria-hidden="true" icon="delete"></gr-icon>
                       <span>Delete</span>
                     </span>
                   </gr-button>
                 </div>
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
                           class="adminStatus deprecatedLabel"
                         data-tone="warning"
                           title="This label function is deprecated."
                         >
                           <gr-icon class="adminStatusIcon" icon="warning" aria-hidden="true"></gr-icon>
                           (Deprecated)
                         </span>
                       </dd>
                          <dt>Default value</dt>
                          <dd class="defaultValue">0</dd>
                     </dl>
                     <dl class="configFields">
                          <dt>Copy condition</dt>
                       <dd class="copyCondition">
                            <code class="expressionValue"> is:MIN </code>
                         <gr-copy-clipboard
                           copytargetname="Copy condition"
                           hideinput=""
                         >
                         </gr-copy-clipboard>
                       </dd>
                          <dt>Branches</dt>
                       <dd class="branches">
                         <div class="branchList">
                              <span class="branchValue"> refs/heads/main </span>
                         </div>
                       </dd>
                          <dt>Allow post submit</dt>
                       <dd class="allowPostSubmit">
                         <span class="adminStatus booleanValue enabled" data-tone="positive"><gr-icon class="adminStatusIcon" icon="check" aria-hidden="true"></gr-icon>Yes</span>
                       </dd>
                          <dt>Can override</dt>
                       <dd class="canOverride">
                         <span class="adminStatus booleanValue enabled" data-tone="positive"><gr-icon class="adminStatusIcon" icon="check" aria-hidden="true"></gr-icon>Yes</span>
                       </dd>
                          <dt>Ignore self approval</dt>
                       <dd class="ignoreSelfApproval">
                            <span
                              class="adminStatus booleanValue"
                              data-tone="neutral"
                              ><gr-icon
                                class="adminStatusIcon"
                                icon="close"
                                aria-hidden="true"
                              ></gr-icon
                              >No</span
                            >
                       </dd>
                     </dl>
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
                           <md-filter-chip label="Formatted" selected=""></md-filter-chip>
                           <md-filter-chip label="JSON"></md-filter-chip>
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
                 </div>
               </div>
             </article>
           </div>
         </gr-list-view>
         <dialog
           aria-describedby="labelDialogDescription"
           aria-labelledby="labelDialogTitle"
           id="createDialog"
           tabindex="-1"
         >
           <gr-dialog admin-layout role="dialog">
             <div
               class="header labelDialogHeader"
               slot="header"
             >
               <gr-icon
                 aria-hidden="true"
                 icon="label"
               >
               </gr-icon>
               <div class="labelDialogHeading">
                 <h2
                   class="labelDialogTitle"
                   id="labelDialogTitle"
                 >
                   Create Label
                 </h2>
                 <p
                   class="labelDialogDescription"
                   id="labelDialogDescription"
                 >
                   Configure voting values and review options.
                 </p>
               </div>
               <p class="requiredFields">
                 <span
                   aria-hidden="true"
                   class="requiredMarker"
                 >
                   *
                 </span>
                 Required fields
               </p>
             </div>
             <div
               class="main"
               slot="main"
             >
               <div
                 class="labelForm"
                 id="form"
               >
                 <section
                   aria-labelledby="labelGeneral"
                   class="dialogSection"
                 >
                   <h3
                     class="dialogSectionHeading"
                     id="labelGeneral"
                   >
                     General
                   </h3>
                   <div class="dialogColumns">
                     <div class="dialogColumn">
                       <div class="dialogField">
                         <label for="name">
                           Name
                           <span
                             aria-hidden="true"
                             class="requiredMarker"
                           >
                             *
                           </span>
                         </label>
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
                       </div>
                       <div class="dialogField">
                         <label for="description">
                           Description
                         </label>
                         <md-outlined-text-field
                           autocomplete=""
                           class="showBlueFocusBorder"
                           data-aria-label="Description"
                           id="description"
                           inputmode=""
                           type="text"
                         >
                         </md-outlined-text-field>
                       </div>
                     </div>
                     <div class="dialogColumn">
                       <div class="dialogField">
                         <label for="labelFunction">
                           Function
                         </label>
                         <md-outlined-select
                           clamp-menu-width=""
                           data-aria-label="Function"
                           id="labelFunction"
                           menu-positioning="fixed"
                         >
                           <md-select-option
                             md-menu-item=""
                             tabindex="0"
                             value="MaxWithBlock"
                           >
                             <div slot="headline">
                               MaxWithBlock
                             </div>
                           </md-select-option>
                           <md-select-option
                             md-menu-item=""
                             tabindex="-1"
                             value="AnyWithBlock"
                           >
                             <div slot="headline">
                               AnyWithBlock
                             </div>
                           </md-select-option>
                           <md-select-option
                             md-menu-item=""
                             tabindex="-1"
                             value="MaxNoBlock"
                           >
                             <div slot="headline">
                               MaxNoBlock
                             </div>
                           </md-select-option>
                           <md-select-option
                             data-aria-selected="true"
                             md-menu-item=""
                             selected=""
                             tabindex="0"
                             value="NoBlock"
                           >
                             <div slot="headline">
                               NoBlock
                             </div>
                           </md-select-option>
                           <md-select-option
                             md-menu-item=""
                             tabindex="-1"
                             value="NoOp"
                           >
                             <div slot="headline">
                               NoOp
                             </div>
                           </md-select-option>
                           <md-select-option
                             md-menu-item=""
                             tabindex="-1"
                             value="PatchSetLock"
                           >
                             <div slot="headline">
                               PatchSetLock
                             </div>
                           </md-select-option>
                         </md-outlined-select>
                       </div>
                       <div class="dialogField">
                         <label for="defaultValue">
                           Default value
                         </label>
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
                       </div>
                     </div>
                   </div>
                 </section>
                 <section
                   aria-labelledby="labelAdditional"
                   class="dialogSection"
                 >
                   <h3
                     class="dialogSectionHeading"
                     id="labelAdditional"
                   >
                     Additional configuration
                   </h3>
                   <div class="dialogColumns">
                     <div class="dialogColumn">
                       <div class="dialogField">
                         <label for="copyCondition">
                           Copy condition
                         </label>
                         <md-outlined-text-field
                           autocomplete=""
                           class="showBlueFocusBorder"
                           data-aria-label="Copy condition"
                           id="copyCondition"
                           inputmode=""
                           type="text"
                         >
                         </md-outlined-text-field>
                       </div>
                       <div class="dialogField">
                         <label for="branches">
                           Branches
                         </label>
                         <textarea
                           aria-label="Branches"
                           id="branches"
                           placeholder="One branch pattern per line"
                           rows="2"
                         >
                         </textarea>
                       </div>
                     </div>
                     <div class="dialogColumn">
                       <div class="dialogField">
                         <label class="dialogCheck">
                           <md-checkbox
                             checked=""
                             data-aria-label="Can override"
                             id="canOverride"
                           >
                           </md-checkbox>
                           <span>
                             Can override
                           </span>
                         </label>
                       </div>
                       <div class="dialogField">
                         <label class="dialogCheck">
                           <md-checkbox
                             data-aria-label="Allow post submit"
                             id="allowPostSubmit"
                           >
                           </md-checkbox>
                           <span>
                             Allow post submit
                           </span>
                         </label>
                       </div>
                       <div class="dialogField">
                         <label class="dialogCheck">
                           <md-checkbox
                             data-aria-label="Ignore self approval"
                             id="ignoreSelfApproval"
                           >
                           </md-checkbox>
                           <span>
                             Ignore self approval
                           </span>
                         </label>
                       </div>
                     </div>
                   </div>
                 </section>
                 <section
                   aria-labelledby="labelVotes"
                   class="dialogSection"
                 >
                   <h3
                     class="dialogSectionHeading"
                     id="labelVotes"
                   >
                     Voting values
                   </h3>
                   <div class="dialogField">
                     <label for="values">
                       Voting values
                       <span
                         aria-hidden="true"
                         class="requiredMarker"
                       >
                         *
                       </span>
                     </label>
                     <textarea
                       aria-describedby="valuesHelp valuesError"
                       aria-invalid="false"
                       aria-label="Voting values as JSON"
                       id="values"
                       required=""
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
                   </div>
                 </section>
               </div>
             </div>
             <div
               class="footer"
               slot="footer"
             >
               <span class="dialogStatus" role="status">Complete the required fields.</span>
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
           <gr-dialog admin-layout role="dialog">
             <div class="header adminDeleteDialogHeader" slot="header">
                <gr-icon aria-hidden="true" icon="delete"></gr-icon>
                <div>
                  <h2>Delete Label</h2>
                  <p>Confirm deletion</p>
                </div>
              </div>
             <div
               class="main"
               slot="main"
             >
                <div class="adminDeleteContext">
                  <div>Label to delete</div>
                  <strong></strong>
                  <div>Repository: test</div>
                </div>
                <div class="adminDeleteWarning">
                  <gr-icon aria-hidden="true" icon="warning"></gr-icon>
                  <span>This removes the label configuration from this repository and can affect voting and review rules.</span>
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
                 aria-disabled="false"
                 class="action deleteAction"
                 primary=""
                 role="button"
                 tabindex="0"
               >
                 Delete label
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
            `,
            {
              ignoreAttributes: [
                {
                  tags: ['md-filter-chip'],
                  attributes: [
                    'role',
                    'tabindex',
                    'aria-checked',
                    'data-aria-checked',
                    'has-selected-icon',
                    'has-icon',
                  ],
                },
              ],
            }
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

          const dialogTitle = queryAndAssert<HTMLElement>(
            element,
            '#labelDialogTitle'
          );
          assert.equal(dialogTitle.textContent?.trim(), 'Edit Label');

          // Verify form is populated with correct data
          const nameInput = queryAndAssert<MdOutlinedTextField>(
            element,
            '#name'
          );
          assert.equal(nameInput.value, 'Code-Review');
          assert.isTrue(nameInput.disabled);

          const descriptionInput = queryAndAssert<MdOutlinedTextField>(
            element,
            '#description'
          );
          assert.equal(descriptionInput.value, 'This is a cool label');

          const functionSelect = queryAndAssert<MdOutlinedSelect>(
            element,
            '#labelFunction'
          );
          assert.equal(functionSelect.value, 'MaxWithBlock');
          assert.deepEqual(
            Array.from(
              functionSelect.querySelectorAll<MdSelectOption>(
                'md-select-option'
              ),
              option => option.value
            ),
            Object.values(LabelDefinitionInfoFunction)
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

          // An unchanged label cannot be saved directly or for review.
          assert.isTrue(saveButton().disabled);
          assert.isTrue(reviewButton().disabled);
        });

        test('enables both save actions only for valid label edits', async () => {
          await openEdit();
          const assertSaveDisabled = (disabled: boolean) => {
            assert.equal(saveButton().disabled, disabled);
            assert.equal(reviewButton().disabled, disabled);
          };
          assertSaveDisabled(true);

          for (const [selector, changed, original] of [
            ['#description', 'Updated description', 'This is a cool label'],
            ['#copyCondition', '', 'is:MIN'],
            ['#defaultValue', '1', '0'],
            [
              '#branches',
              'refs/heads/main\nrefs/heads/stable',
              'refs/heads/main',
            ],
            [
              '#values',
              '{"+1":"Pass","-1":"Needs work"," 0":"No score"}',
              '{"+1":"Looks good","-1":"Needs work"," 0":"No score"}',
            ],
          ]) {
            await input(selector, changed);
            assertSaveDisabled(false);
            await input(selector, original);
            assertSaveDisabled(true);
          }

          for (const selector of [
            '#canOverride',
            '#allowPostSubmit',
            '#ignoreSelfApproval',
          ]) {
            const checkbox = queryAndAssert<MdCheckbox>(element, selector);
            const original = checkbox.checked;
            checkbox.checked = !original;
            checkbox.dispatchEvent(new Event('change', {bubbles: true}));
            await settle();
            assertSaveDisabled(false);
            checkbox.checked = original;
            checkbox.dispatchEvent(new Event('change', {bubbles: true}));
            await settle();
            assertSaveDisabled(true);
          }

          const functionSelect = queryAndAssert<MdOutlinedSelect>(
            element,
            '#labelFunction'
          );
          for (const [value, disabled] of [
            [LabelDefinitionInfoFunction.NoBlock, false],
            [LabelDefinitionInfoFunction.MaxWithBlock, true],
          ] as const) {
            functionSelect.value = value;
            functionSelect.dispatchEvent(new Event('change', {bubbles: true}));
            await settle();
            assert.equal(element.newLabel.function, value);
            assertSaveDisabled(disabled);
            assert.equal(
              !!functionSelect.parentElement?.querySelector('.warning'),
              value === LabelDefinitionInfoFunction.MaxWithBlock
            );
          }

          await input('#description', 'Changed');
          await input('#values', '{');
          assertSaveDisabled(true);
          await input(
            '#values',
            '{"0":"No score","-1":"Needs work","1":"Looks good"}'
          );
          assertSaveDisabled(false);
          await input('#description', 'This is a cool label');
          assertSaveDisabled(true);
          // A formatting-only change or an empty default is not an edit.
          await input('#defaultValue', '');
          assertSaveDisabled(true);
          await input('#branches', '  refs/heads/main  \n');
          assertSaveDisabled(true);
        });

        test('does not submit an unchanged label', async () => {
          const update = stubRestApi('updateRepoLabel').resolves(undefined);
          const review = stubRestApi('saveRepoLabelsForReview').resolves(
            undefined
          );
          await openEdit();
          // Dispatch clicks even if the button itself suppresses disabled clicks.
          saveButton().dispatchEvent(new Event('click'));
          reviewButton().dispatchEvent(new Event('click'));
          await settle();
          assert.isFalse(update.called);
          assert.isFalse(review.called);
        });

        test('sends changed fields with review-only access', async () => {
          const review = stubRestApi('saveRepoLabelsForReview').resolves(
            undefined
          );
          await openEdit();
          element.disableSaveWithoutReview = true;
          await input('#description', 'Updated description');
          assert.isTrue(saveButton().disabled);
          assert.isFalse(reviewButton().disabled);
          reviewButton().click();
          await waitUntil(() => review.calledOnce && !reviewButton().disabled);
          assert.deepEqual(review.firstCall.args[1].update, {
            'Code-Review': {description: 'Updated description'},
          });
        });

        test('disables saves again when reopening an edited label', async () => {
          await openEdit();
          await input('#description', 'Unsaved description');
          assert.isFalse(saveButton().disabled);
          queryAndAssert<GrButton>(
            element,
            '#createDialog .footer gr-button:first-of-type'
          ).click();
          await settle();
          await openEdit();
          assert.isTrue(saveButton().disabled);
          assert.isTrue(reviewButton().disabled);
        });

        test('open create dialog', async () => {
          await openCreate();

          // Verify dialog is open and has correct title
          const dialog = queryAndAssert<HTMLDialogElement>(
            element,
            '#createDialog'
          );
          assert.isTrue(dialog.open);

          const dialogTitle = queryAndAssert<HTMLElement>(
            element,
            '#labelDialogTitle'
          );
          assert.equal(dialogTitle.textContent?.trim(), 'Create Label');

          const copyConditionInput = queryAndAssert<MdOutlinedTextField>(
            element,
            '#copyCondition'
          );
          assert.equal(copyConditionInput.value, '');
        });

        test('uses a full-width Function select in create and edit dialogs', async () => {
          await openCreate();
          const functionSelect = queryAndAssert<MdOutlinedSelect>(
            element,
            '#labelFunction'
          );
          const defaultValue = queryAndAssert<MdOutlinedTextField>(
            element,
            '#defaultValue'
          );
          assert.equal(
            functionSelect.value,
            LabelDefinitionInfoFunction.NoBlock
          );
          assert.closeTo(
            functionSelect.getBoundingClientRect().width,
            defaultValue.getBoundingClientRect().width,
            1
          );
          assert.equal(functionSelect.menuPositioning, 'fixed');
          assert.isTrue(functionSelect.clampMenuWidth);
          const field = queryAndAssert<HTMLElement>(
            functionSelect,
            '[part="field"]'
          );
          const arrow = queryAndAssert<HTMLElement>(
            functionSelect,
            '[slot="end"]'
          );
          const sectionHeading = queryAndAssert<HTMLElement>(
            element,
            '#createDialog .dialogSectionHeading'
          );
          const values = queryAndAssert<HTMLTextAreaElement>(
            element,
            '#values'
          );
          assert.equal(
            getComputedStyle(field).backgroundColor,
            getComputedStyle(sectionHeading).backgroundColor
          );
          assert.notEqual(
            getComputedStyle(field).backgroundColor,
            getComputedStyle(values).backgroundColor
          );
          const bounds = field.getBoundingClientRect();
          assert.isAbove(
            arrow.getBoundingClientRect().left,
            bounds.left + bounds.width / 2
          );
          queryAndAssert<GrButton>(
            element,
            '#createDialog .footer gr-button[link]'
          ).click();
          await settle();
          await openEdit();
          assert.equal(
            queryAndAssert<MdOutlinedSelect>(element, '#labelFunction').value,
            LabelDefinitionInfoFunction.MaxWithBlock
          );
          assert.isTrue(saveButton().disabled);
          assert.isTrue(reviewButton().disabled);
        });

        test('marks only name and voting values as required', async () => {
          await openCreate();
          const dialog = queryAndAssert<HTMLDialogElement>(
            element,
            '#createDialog'
          );
          assert.deepEqual(
            Array.from(
              dialog.querySelectorAll('[required]'),
              field => field.id
            ),
            ['name', 'values']
          );
          assert.deepEqual(
            Array.from(
              dialog.querySelectorAll('.dialogSectionHeading'),
              heading => heading.textContent?.trim()
            ),
            ['General', 'Additional configuration', 'Voting values']
          );
          assert.lengthOf(dialog.querySelectorAll('label .requiredMarker'), 2);
          const columns = queryAndAssert<HTMLElement>(dialog, '.dialogColumns');
          const [first, second] = Array.from(columns.children);
          assert.closeTo(
            first.getBoundingClientRect().top,
            second.getBoundingClientRect().top,
            1
          );
          assert.equal(
            dialog.getAttribute('aria-labelledby'),
            'labelDialogTitle'
          );
          assert.isTrue(saveButton().disabled);
          assert.isTrue(reviewButton().disabled);
        });

        test('stacks dialog fields on mobile and keeps actions accessible', async () => {
          await setViewport({width: 360, height: 640});
          await openCreate();
          const dialog = queryAndAssert<HTMLDialogElement>(
            element,
            '#createDialog'
          );
          const columns = queryAndAssert<HTMLElement>(dialog, '.dialogColumns');
          const [first, second] = Array.from(columns.children);
          assert.isAtLeast(
            second.getBoundingClientRect().top,
            first.getBoundingClientRect().bottom
          );
          assert.isAtMost(
            dialog.getBoundingClientRect().width,
            window.innerWidth
          );
          const footer = queryAndAssert<HTMLElement>(dialog, '.footer');
          assert.isAtMost(
            footer.getBoundingClientRect().bottom,
            window.innerHeight
          );
          assert.notExists(query(dialog, 'details'));
          assert.lengthOf(dialog.querySelectorAll('.dialogSection'), 3);
          const grDialog = queryAndAssert<HTMLElement>(dialog, 'gr-dialog');
          const scroller = queryAndAssert<HTMLElement>(
            grDialog,
            '.overflow-container'
          );
          assert.isAbove(scroller.scrollHeight, scroller.clientHeight);
          const footerTop = footer.getBoundingClientRect().top;
          scroller.scrollTop = scroller.scrollHeight;
          assert.isAbove(scroller.scrollTop, 0);
          assert.equal(footer.getBoundingClientRect().top, footerTop);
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
        list.dispatchEvent(
          new CustomEvent('local-filter-changed', {detail: ''})
        );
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

      test('navigates between label pages using the shared controls', async () => {
        const getLabels = await loadLabels(
          Array.from({length: 26}, (_, i) => createLabel(`Label-${i}`))
        );
        const list = queryAndAssert<GrListView>(element, 'gr-list-view');
        const next = () => queryAndAssert<HTMLElement>(list, '#nextArrow');
        const prev = () => queryAndAssert<HTMLElement>(list, '#prevArrow');
        assert.isTrue(list.localPagination);
        assert.lengthOf(list.items ?? [], 26);
        assert.lengthOf(queryAll(element, '.configCard'), 25);
        assert.equal(list.computePage(), 1);
        next().click();
        await settle();
        assert.equal(list.computePage(), 2);
        assert.lengthOf(queryAll(element, '.configCard'), 1);
        assert.equal(
          queryAndAssert(element, '.configCard h2').textContent?.trim(),
          'Label-25'
        );
        prev().click();
        await settle();
        assert.equal(list.computePage(), 1);
        assert.isTrue(getLabels.calledOnce);
      });

      test('resets to the first page when filtering labels locally', async () => {
        const getLabels = await loadLabels(
          Array.from({length: 26}, (_, i) => createLabel(`Label-${i}`))
        );
        const list = queryAndAssert<GrListView>(element, 'gr-list-view');
        list.dispatchEvent(new CustomEvent('local-page-changed', {detail: 25}));
        await settle();
        assert.equal(list.computePage(), 2);
        list.dispatchEvent(
          new CustomEvent('local-filter-changed', {detail: 'Label-0'})
        );
        await settle();
        assert.equal(list.computePage(), 1);
        assert.lengthOf(queryAll(element, '.configCard'), 1);
        assert.lengthOf(list.items ?? [], 1);
        assert.isTrue(getLabels.calledOnce);
      });

      test('clamps the page after the last label is removed', async () => {
        await loadLabels(
          Array.from({length: 26}, (_, i) => createLabel(`Label-${i}`))
        );
        const list = queryAndAssert<GrListView>(element, 'gr-list-view');
        list.dispatchEvent(new CustomEvent('local-page-changed', {detail: 25}));
        await settle();
        assert.equal(list.computePage(), 2);
        element.labels = element.labels?.slice(0, 25);
        await settle();
        assert.equal(list.computePage(), 1);
        assert.lengthOf(queryAll(element, '.configCard'), 25);
      });

      test('shows the complete configuration and header actions on mobile', async () => {
        await loadLabels();
        await makeOwner();
        await setViewport({width: 360, height: 800});
        await waitUntil(() => !element.hasAttribute('desktop-layout'));
        await settle();
        const card = queryAndAssert<HTMLElement>(element, '.configCard');
        const heading = queryAndAssert<HTMLElement>(card, '.cardHeading');
        assert.exists(query(heading, 'gr-icon[icon="label"]'));
        assert.exists(query(heading, '.editBtn gr-icon[icon="edit"]'));
        assert.exists(query(heading, '.deleteBtn gr-icon[icon="delete"]'));
        assert.lengthOf(card.querySelectorAll('.configFields dd'), 7);
        assert.exists(query(card, '.copyCondition gr-copy-clipboard'));
        assert.notExists(query(card, 'details'));
        const fields = card.querySelectorAll<HTMLElement>('.configFields dd');
        for (const field of fields) {
          assert.isAbove(field.getBoundingClientRect().height, 0);
        }
        const configuration = queryAndAssert<HTMLElement>(
          card,
          '.labelConfiguration'
        );
        const values = queryAndAssert<HTMLElement>(card, '.labelValues');
        assert.isAtLeast(
          values.getBoundingClientRect().top,
          configuration.getBoundingClientRect().bottom
        );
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
        const jsonChip = queryAndAssert<MdFilterChip>(
          cards[0],
          '.viewSwitcher md-filter-chip:last-child'
        );
        await jsonChip.updateComplete;
        jsonChip.click();
        await settle();
        assert.isTrue(jsonChip.selected);
        jsonChip.click();
        await settle();
        assert.isTrue(jsonChip.selected);
        assert.equal(
          queryAndAssert(cards[0], '.valuesJson code').textContent,
          JSON.stringify(label.values, null, 2)
        );
        assert.exists(query(cards[1], '.valuesTable'));
        assert.deepEqual(element.labels![0].values, label.values);
        queryAndAssert<MdFilterChip>(
          cards[0],
          '.viewSwitcher md-filter-chip:first-child'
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

    test('does not treat omitted optional label fields as edits', async () => {
      await loadLabels([
        {
          ...createLabel(),
          description: undefined,
          copy_condition: undefined,
          branches: undefined,
          allow_post_submit: undefined,
          can_override: undefined,
          ignore_self_approval: undefined,
        },
      ]);
      await makeOwner();
      await openEdit();
      assert.isTrue(saveButton().disabled);
      assert.isTrue(reviewButton().disabled);
      await input('#description', 'Description');
      assert.isFalse(saveButton().disabled);
      await input('#description', '');
      assert.isTrue(saveButton().disabled);
      await input('#copyCondition', 'is:MIN');
      assert.isFalse(reviewButton().disabled);
      await input('#copyCondition', '');
      assert.isTrue(reviewButton().disabled);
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
        const valid = {
          '-32768': 'Minimum',
          ' 0': 'Neutral',
          '+32767': 'Maximum',
        };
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
          () =>
            !queryAndAssert<HTMLDialogElement>(element, '#createDialog').open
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
        const review = stubRestApi('saveRepoLabelsForReview').resolves(
          undefined
        );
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
          '#createDialog .footer gr-button:first-of-type'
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
          '#createDialog .footer gr-button:first-of-type'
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

  suite('legacy layout', () => {
    let element: GrRepoLabels;

    setup(async () => {
      stubExperimentFlags('isEnabled')
        .withArgs(KnownExperimentId.ADMIN_MODERN_LAYOUT)
        .returns(false);
      element = await fixture(html`<gr-repo-labels></gr-repo-labels>`);
    });

    suite('labels table', () => {
      setup(() => {
        stubRestApi('getRepoLabels').returns(
          Promise.resolve([
            {
              name: 'Code-Review',
              description: 'This is a cool label',
              function: 'MaxWithBlock',
              values: undefined,
              default_value: 0,
              copy_condition: 'is:MIN',
              unset_copy_condition: true,
              allow_post_submit: true,
              can_override: true,
              ignore_self_approval: false,
              branches: ['refs/heads/main'],
            },
          ] as unknown as LabelDefinitionInfo[])
        );
        element.repo = 'test' as RepoName;
      });

      test('render loading', () => {
        element.repo = 'test2' as RepoName;
        assert.shadowDom.equal(
          element,
          /* HTML */ `<gr-list-view>
            <table class="genericList" id="list">
              <tbody>
                <tr class="headerRow">
                  <th class="topHeader">Name</th>
                  <th class="topHeader">Description</th>
                  <th class="topHeader">Function</th>
                  <th class="topHeader">Default Value</th>
                  <th class="topHeader">Copy Condition</th>
                  <th class="topHeader">Allow Post Submit</th>
                  <th class="topHeader">Can Override</th>
                  <th class="topHeader">Ignore Self Approval</th>
                  <th class="topHeader">Branches</th>
                  <th class="topHeader">Values</th>
                </tr>
              </tbody>
              <tbody id="labels">
                <tr id="loadingContainer">
                  <td>Loading...</td>
                </tr>
              </tbody>
            </table>
          </gr-list-view>`
        );
      });

      test('render', async () => {
        await waitEventLoop();
        assert.shadowDom.equal(
          element,
          /* HTML */ `
            <gr-list-view>
              <table class="genericList" id="list">
                <tbody>
                  <tr class="headerRow">
                    <th class="topHeader">Name</th>
                    <th class="topHeader">Description</th>
                    <th class="topHeader">Function</th>
                    <th class="topHeader">Default Value</th>
                    <th class="topHeader">Copy Condition</th>
                    <th class="topHeader">Allow Post Submit</th>
                    <th class="topHeader">Can Override</th>
                    <th class="topHeader">Ignore Self Approval</th>
                    <th class="topHeader">Branches</th>
                    <th class="topHeader">Values</th>
                  </tr>
                </tbody>
                <tbody id="labels">
                  <tr class="table">
                    <td class="name">Code-Review</td>
                    <td class="description">This is a cool label</td>
                    <td class="function">
                      MaxWithBlock
                      <gr-icon
                        icon="warning"
                        title="This function is deprecated."
                      ></gr-icon>
                    </td>
                    <td class="defaultValue">0</td>
                    <td class="copyCondition">is:MIN</td>
                    <td class="allowPostSubmit">✓</td>
                    <td class="canOverride">✓</td>
                    <td class="ignoreSelfApproval"></td>
                    <td class="branches">refs/heads/main</td>
                    <td class="values"></td>
                  </tr>
                </tbody>
              </table>
            </gr-list-view>
          `
        );
      });

      test('render as admin', async () => {
        await waitEventLoop();
        element.isProjectOwner = true;
        await element.updateComplete;
        assert.shadowDom.equal(
          element,
          `
            <gr-list-view>
              <table class="genericList" id="list">
                <tbody>
                  <tr class="headerRow">
                    <th class="topHeader">Name</th>
                    <th class="topHeader">Description</th>
                    <th class="topHeader">Function</th>
                    <th class="topHeader">Default Value</th>
                    <th class="topHeader">Copy Condition</th>
                    <th class="topHeader">Allow Post Submit</th>
                    <th class="topHeader">Can Override</th>
                    <th class="topHeader">Ignore Self Approval</th>
                    <th class="topHeader">Branches</th>
                    <th class="topHeader">Values</th>
                    <th class="topHeader"></th>
                  </tr>
                </tbody>
                <tbody id="labels">
                  <tr class="table">
                    <td class="name">Code-Review</td>
                    <td class="description">This is a cool label</td>
                    <td class="function">
                      MaxWithBlock
                      <gr-icon
                        icon="warning"
                        title="This function is deprecated."
                      ></gr-icon>
                    </td>
                    <td class="defaultValue">0</td>
                    <td class="copyCondition">is:MIN</td>
                    <td class="allowPostSubmit">✓</td>
                    <td class="canOverride">✓</td>
                    <td class="ignoreSelfApproval"></td>
                    <td class="branches">refs/heads/main</td>
                    <td class="values"></td>
                    <td class="actions">
                      <gr-button
                        aria-disabled="false"
                        class="editBtn"
                        link=""
                        role="button"
                        tabindex="0"
                      >
                        Edit
                      </gr-button>
                      <gr-button
                        aria-disabled="false"
                        class="deleteBtn"
                        link=""
                        role="button"
                        tabindex="0"
                      >
                        Delete
                      </gr-button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </gr-list-view>
            <dialog id="createDialog" tabindex="-1">
              <gr-dialog role="dialog">
                <div class="header" slot="header">Create Label</div>
                <div class="main" slot="main">
                  <div class="gr-form-styles">
                    <div id="form">
                      <section>
                        <div class="title-flex">
                          <span class="title"> Name </span>
                        </div>
                        <div class="value-flex">
                          <span class="value">
                        <md-outlined-text-field
                          autocomplete=""
                          class="showBlueFocusBorder"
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
                          <span class="title">Description</span>
                        </div>
                        <div class="value-flex">
                          <span class="value">
                        <md-outlined-text-field
                          autocomplete=""
                          class="showBlueFocusBorder"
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
                          <span class="title"> Function </span>
                        </div>
                        <div class="value-flex">
                          <span class="value">
                            <gr-dropdown-list> </gr-dropdown-list>
                          </span>
                        </div>
                      </section>
                      <section>
                        <div class="title-flex">
                          <span class="title"> Default Value </span>
                        </div>
                        <div class="value-flex">
                          <span class="value">
                        <md-outlined-text-field
                          autocomplete=""
                          class="showBlueFocusBorder"
                          id="defaultValue"
                          inputmode=""
                          type="number"
                        >
                        </md-outlined-text-field>
                          </span>
                        </div>
                      </section>
                      <section>
                        <div class="title-flex">
                          <span class="title"> Copy Condition </span>
                        </div>
                        <div class="value-flex">
                          <span class="value">
                        <md-outlined-text-field
                          autocomplete=""
                          class="showBlueFocusBorder"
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
                          <span class="title">Can Override</span>
                        </div>
                        <div class="value-flex">
                          <span class="value">
                            <md-checkbox id="canOverride" checked=""></md-checkbox>
                          </span>
                        </div>
                      </section>
                      <section>
                        <div class="title-flex">
                          <span class="title">Allow Post Submit</span>
                        </div>
                        <div class="value-flex">
                          <span class="value">
                            <md-checkbox id="allowPostSubmit"></md-checkbox>
                          </span>
                        </div>
                      </section>
                      <section>
                        <div class="title-flex">
                          <span class="title">Ignore Self Approval</span>
                        </div>
                        <div class="value-flex">
                          <span class="value">
                            <md-checkbox id="ignoreSelfApproval"></md-checkbox>
                          </span>
                        </div>
                      </section>
                      <section>
                        <div class="title-flex">
                          <span class="title">Branches</span>
                        </div>
                        <div class="value-flex">
                          <span class="value">
                            <textarea id="branches" rows="2"></textarea>
                          </span>
                        </div>
                      </section>
                      <section>
                        <div class="title-flex">
                          <span class="title"> Values </span>
                        </div>
                        <div class="value-flex">
                          <span class="value">
                            <textarea id="values"></textarea>
                          </span>
                        </div>
                      </section>
                    </div>
                  </div>
                </div>
                <div class="footer" slot="footer">
                  <gr-button aria-disabled="false" role="button" link=""
                    tabindex="0"
                    >Cancel</gr-button
                  >
                  <gr-button
                    aria-disabled="true"
                    class="action save-button"
                    disabled=""
                    link=""
                    primary=""
                    role="button"
                    tabindex="-1"
                    >Create</gr-button
                  >
                  <gr-button
                    aria-disabled="true"
                    class="action save-for-review"
                    disabled=""
                    link=""
                    primary=""
                    role="button"
                    tabindex="-1"
                    >Save for review</gr-button
                  >
                </div>
              </gr-dialog>
            </dialog>
            <dialog id="deleteDialog" tabindex="-1">
              <gr-dialog role="dialog">
                <div class="header" slot="header">Delete Label</div>
                <div class="main" slot="main">
                  Are you sure you want to delete the label
            ""?
                </div>
                <div
                  class="footer"
                  slot="footer"
                >
                  <gr-button
                    aria-disabled="false"
                    role="button"
                    link=""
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
                    primary=""
                    link=""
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
        await waitEventLoop();
        element.isProjectOwner = true;
        await element.updateComplete;

        const editButton = queryAndAssert<GrButton>(element, '.editBtn');
        editButton.click();
        await element.updateComplete;

        // Verify dialog is open and has correct title
        const dialog = queryAndAssert<HTMLDialogElement>(
          element,
          '#createDialog'
        );
        assert.isTrue(dialog.open);

        const dialogTitle = queryAndAssert<HTMLElement>(element, '.header');
        assert.equal(dialogTitle.textContent?.trim(), 'Edit Label');

        // Verify form is populated with correct data
        const nameInput = queryAndAssert<HTMLInputElement>(element, '#name');
        assert.equal(nameInput.value, 'Code-Review');
        assert.isTrue(nameInput.disabled);

        const descriptionInput = queryAndAssert<HTMLInputElement>(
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

        const copyConditionInput = queryAndAssert<HTMLInputElement>(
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
        const saveButton = queryAndAssert<HTMLElement>(element, 'gr-dialog');
        assert.isFalse(saveButton.hasAttribute('disabled'));
      });

      test('open create dialog', async () => {
        await waitEventLoop();
        element.isProjectOwner = true;
        await element.updateComplete;

        const listView = queryAndAssert<GrListView>(element, 'gr-list-view');
        listView.dispatchEvent(
          new CustomEvent('create-clicked', {
            bubbles: true,
            composed: true,
          })
        );
        await element.updateComplete;

        // Verify dialog is open and has correct title
        const dialog = queryAndAssert<HTMLDialogElement>(
          element,
          '#createDialog'
        );
        assert.isTrue(dialog.open);

        const dialogTitle = queryAndAssert<HTMLElement>(element, '.header');
        assert.equal(dialogTitle.textContent?.trim(), 'Create Label');

        const copyConditionInput = queryAndAssert<HTMLInputElement>(
          element,
          '#copyCondition'
        );
        assert.equal(copyConditionInput.value, '');
      });

      test('unset_copy_condition is set when copy_condition is cleared', async () => {
        const updateLabelStub = stubRestApi('updateRepoLabel').returns(
          Promise.resolve(undefined)
        );
        await waitEventLoop();
        element.isProjectOwner = true;
        await element.updateComplete;

        const editButton = queryAndAssert<GrButton>(element, '.editBtn');
        editButton.click();
        await element.updateComplete;

        const copyConditionInput = queryAndAssert<HTMLInputElement>(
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

        assert.isTrue(updateLabelStub.calledOnce);
        assert.isTrue(updateLabelStub.firstCall.args[2].unset_copy_condition);
      });
    });

    suite('admin', () => {
      setup(async () => {
        element.isProjectOwner = true;
        await element.updateComplete;
      });

      test('save button is disabled when require_change_for_config_update is set', async () => {
        element.disableSaveWithoutReview = true;
        element.newLabel.name = 'Test';
        await element.updateComplete;

        const dialog = queryAndAssert<HTMLDialogElement>(
          element,
          '#createDialog'
        );
        dialog.showModal();
        await element.updateComplete;

        const saveButton = queryAndAssert<GrButton>(
          element,
          'gr-dialog gr-button.action.save-button'
        );
        assert.isTrue(saveButton.disabled);
      });
    });
  });
});
