/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../../test/common-test-setup';
import './gr-repo-submit-requirements';
import {GrRepoSubmitRequirements} from './gr-repo-submit-requirements';
import {
  addListenerForTest,
  mockPromise,
  query,
  queryAll,
  queryAndAssert,
  stubFlags as stubExperimentFlags,
  stubRestApi,
  waitEventLoop,
} from '../../../test/test-utils';
import {RepoName, SubmitRequirementInfo} from '../../../types/common';
import {assert, fixture, html, waitUntil} from '@open-wc/testing';
import {ErrorCallback} from '../../../api/rest';
import {GrButton} from '../../shared/gr-button/gr-button';
import {GrListView} from '../../shared/gr-list-view/gr-list-view';
import {type MdCheckbox} from '@material/web/checkbox/checkbox';
import {type MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import {setViewport} from '@web/test-runner-commands';
import {type LitElement} from 'lit';
import {GerritView} from '../../../services/router/router-model';
import {RepoDetailView} from '../../../models/views/repo';
import {KnownExperimentId} from '../../../services/flags/flags';

suite('gr-repo-submit-requirements tests', () => {
  const repo = 'test' as RepoName;

  const submittability = 'label:Verified=MAX AND -label:Verified=MIN';

  function createRequirement(name = 'Verified'): SubmitRequirementInfo {
    return {
      name,
      project_name: repo,
      description: 'CI result status for build and tests is passing',
      submittability_expression: submittability,
      allow_override_in_child_projects: false,
    } as SubmitRequirementInfo;
  }

  let element: GrRepoSubmitRequirements;
  let previousViewport: {width: number; height: number};

  suite('modern layout', () => {
    setup(async () => {
      stubExperimentFlags('isEnabled')
        .withArgs(KnownExperimentId.ADMIN_MODERN_LAYOUT)
        .returns(true);
      previousViewport = {width: window.innerWidth, height: window.innerHeight};
      await setViewport({width: 1280, height: 800});
      element = await fixture(
        html`<gr-repo-submit-requirements></gr-repo-submit-requirements>`
      );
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
              'gr-tooltip-content, md-outlined-text-field, md-checkbox, ' +
              'gr-repo-submit-requirements-template-dialog'
          ),
          child => child.updateComplete
        )
      );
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

    function createDialog() {
      return queryAndAssert<HTMLDialogElement>(element, '#createDialog');
    }

    function filter(value: string) {
      queryAndAssert<GrListView>(element, 'gr-list-view').dispatchEvent(
        new CustomEvent('local-filter-changed', {detail: value})
      );
      return settle();
    }

    suite('loading', () => {
      let pending: ReturnType<typeof mockPromise<SubmitRequirementInfo[]>>;

      setup(async () => {
        pending = mockPromise<SubmitRequirementInfo[]>();
        stubRestApi('getRepoSubmitRequirements').returns(pending);
        stubRestApi('getRepoAccessRights').resolves(undefined);
        stubRestApi('getRepoSubmitRequirementTemplates').resolves([]);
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
              separate-cards=""
              local-filter=""
              local-pagination=""
              data-no-actions=""
            >
              <slot name="admin-heading" slot="mobile-heading"></slot>
              <slot name="admin-tabs" slot="after-heading"></slot>
              <div class="pageHeading" slot="heading">
                <gr-icon icon="rule" aria-hidden="true"></gr-icon>
                <h1>Submit Requirements</h1>
                <p>Manage the conditions required to submit changes.</p>
              </div>
              <div id="loadingContainer" class="listMessage" role="status">
                Loading...
              </div>
            </gr-list-view>
          `
        );
      });
    });

    suite('submit requirements list', () => {
      setup(async () => {
        stubRestApi('getRepoSubmitRequirements').resolves([
          createRequirement(),
        ]);
        stubRestApi('getRepoAccessRights').resolves(undefined);
        stubRestApi('getRepoSubmitRequirementTemplates').resolves([]);
        element.repo = repo;
        await element.updateComplete;
        await waitUntil(() => !element.loading);
        await settle();
      });

      test('render', () => {
        assert.shadowDom.equal(
          element,
          /* HTML */ `
            <gr-list-view
              modern-layout=""
              desktop-layout=""
              separate-cards=""
              local-filter=""
              local-pagination=""
              data-no-actions=""
            >
              <slot name="admin-heading" slot="mobile-heading"></slot>
              <slot name="admin-tabs" slot="after-heading"></slot>
              <div class="pageHeading" slot="heading">
                <gr-icon icon="rule" aria-hidden="true"></gr-icon>
                <h1>Submit Requirements</h1>
                <p>Manage the conditions required to submit changes.</p>
              </div>
              <div class="configList" id="submit-requirements">
                <article class="configCard" aria-label="Verified">
                  <header class="cardHeading">
                    <div class="cardTitle">
                      <gr-icon icon="rule" aria-hidden="true"></gr-icon>
                      <div class="cardName">
                        <h2 class="name">Verified</h2>
                      </div>
                    </div>
                  </header>
                  <div class="cardBody">
                    <p class="cardDescription desc">
                      CI result status for build and tests is passing
                    </p>
                    <div class="requirementExpressions">
                      <div class="expressionField applicability" data-empty="">
                        <div class="expressionHeading">
                          <span class="fieldLabel"
                            >Applicability expression</span
                          >
                        </div>
                        <span class="expressionValue placeholder">Not set</span>
                      </div>
                      <div class="expressionField submittability">
                        <div class="expressionHeading">
                          <span class="fieldLabel"
                            >Submittability expression</span
                          >
                          <gr-copy-clipboard
                            class="expressionCopy"
                            copytargetname="Submittability expression"
                            hideinput=""
                          ></gr-copy-clipboard>
                        </div>
                        <code class="expressionValue"
                          >label:Verified=MAX AND -label:Verified=MIN</code
                        >
                      </div>
                      <div class="expressionField override" data-empty="">
                        <div class="expressionHeading">
                          <span class="fieldLabel">Override expression</span>
                        </div>
                        <span class="expressionValue placeholder">Not set</span>
                      </div>
                    </div>
                    <div class="overrideSetting">
                      <gr-tooltip-content
                        has-tooltip=""
                        title="Whether child projects are allowed to override this submit requirement."
                      >
                        <span class="fieldLabel"
                          >Allow override in child projects</span
                        >
                      </gr-tooltip-content>
                      <span class="allowOverride">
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
                      </span>
                    </div>
                  </div>
                </article>
              </div>
            </gr-list-view>
          `
        );
      });

      suite('admin rendering', () => {
        setup(async () => {
          await makeOwner();
        });

        test('render as admin', () => {
          // prettier-ignore
          assert.shadowDom.equal(
            element,
            /* HTML */ `
              <gr-list-view modern-layout="" desktop-layout="" separate-cards="" local-filter="" local-pagination="">
                <slot name="admin-heading" slot="mobile-heading"></slot>
                <slot name="admin-tabs" slot="after-heading"></slot>
                <div class="pageHeading" slot="heading">
                  <gr-icon icon="rule" aria-hidden="true"></gr-icon>
                  <h1>Submit Requirements</h1>
                  <p>Manage the conditions required to submit changes.</p>
                </div>
                <div class="configList" id="submit-requirements">
                  <article class="configCard" aria-label="Verified">
                    <header class="cardHeading">
                      <div class="cardTitle">
                        <gr-icon icon="rule" aria-hidden="true"></gr-icon>
                        <div class="cardName">
                          <h2 class="name">Verified</h2>
                        </div>
                      </div>
                      <div class="cardActions">
                        <gr-button
                          aria-disabled="false"
                          aria-label="Edit Verified"
                          class="editBtn"
                          link=""
                          role="button"
                          tabindex="0"
                        >
                          <span class="cardActionContent">
                            <gr-icon icon="edit" aria-hidden="true"></gr-icon>
                            <span>Edit</span>
                          </span>
                        </gr-button>
                        <gr-button
                          aria-disabled="false"
                          aria-label="Delete Verified"
                          class="deleteBtn"
                          link=""
                          role="button"
                          tabindex="0"
                        >
                          <span class="cardActionContent">
                            <gr-icon icon="delete" aria-hidden="true"></gr-icon>
                            <span>Delete</span>
                          </span>
                        </gr-button>
                      </div>
                    </header>
                    <div class="cardBody">
                      <p class="cardDescription desc">
                        CI result status for build and tests is passing
                      </p>
                      <div class="requirementExpressions">
                        <div class="expressionField applicability" data-empty="">
                          <div class="expressionHeading">
                            <span class="fieldLabel">Applicability expression</span>
                          </div>
                          <span class="expressionValue placeholder">Not set</span>
                        </div>
                        <div class="expressionField submittability">
                          <div class="expressionHeading">
                            <span class="fieldLabel"
                              >Submittability expression</span
                            >
                            <gr-copy-clipboard
                              class="expressionCopy"
                              copytargetname="Submittability expression"
                              hideinput=""
                            ></gr-copy-clipboard>
                          </div>
                          <code class="expressionValue"
                            >label:Verified=MAX AND -label:Verified=MIN</code
                          >
                        </div>
                        <div class="expressionField override" data-empty="">
                          <div class="expressionHeading">
                            <span class="fieldLabel">Override expression</span>
                          </div>
                          <span class="expressionValue placeholder">Not set</span>
                        </div>
                      </div>
                      <div class="overrideSetting">
                        <gr-tooltip-content
                          has-tooltip=""
                          title="Whether child projects are allowed to override this submit requirement."
                        >
                          <span class="fieldLabel"
                            >Allow override in child projects</span
                          >
                        </gr-tooltip-content>
                        <span class="allowOverride">
                          <span class="adminStatus booleanValue" data-tone="neutral"
                            ><gr-icon
                              class="adminStatusIcon"
                              icon="close"
                              aria-hidden="true"
                            ></gr-icon
                            >No</span
                          >
                        </span>
                      </div>
                    </div>
                  </article>
                </div>
              </gr-list-view>
              <dialog id="createDialog" aria-labelledby="requirementDialogTitle" aria-describedby="requirementDialogDescription" tabindex="-1">
                <gr-dialog admin-layout role="dialog">
                  <div class="header requirementDialogHeader" slot="header">
                    <gr-icon icon="rule" aria-hidden="true"></gr-icon>
                    <div class="requirementDialogHeading">
                      <h2 id="requirementDialogTitle" class="requirementDialogTitle">Create Submit Requirement</h2>
                      <p id="requirementDialogDescription" class="requirementDialogDescription">Configure the conditions required to submit changes.</p>
                    </div>
                    <p class="requiredFields"><span class="requiredMarker" aria-hidden="true">*</span> Required fields</p>
                  </div>
                  <div class="main" slot="main">
                    <div id="form" class="requirementForm">
                      <section class="dialogSection" aria-labelledby="requirementGeneral">
                        <h3 id="requirementGeneral" class="dialogSectionHeading">General</h3>
                        <div class="dialogField">
                          <label for="name">Name <span class="requiredMarker" aria-hidden="true">*</span></label>
                          <md-outlined-text-field
                            id="name"
                            class="showBlueFocusBorder"
                            data-aria-label="Name"
                            autocomplete=""
                            inputmode=""
                            type="text"
                            required=""
                          ></md-outlined-text-field>
                        </div>
                        <div class="dialogField">
                          <label for="description">Description</label>
                          <textarea id="description" aria-label="Description" placeholder="Optional"></textarea>
                        </div>
                      </section>
                      <section class="dialogSection" aria-labelledby="requirementExpressions">
                        <h3 id="requirementExpressions" class="dialogSectionHeading">Expressions</h3>
                        <div class="dialogField">
                          <label for="applicability">Applicability Expression</label>
                          <md-outlined-text-field
                            id="applicability"
                            class="showBlueFocusBorder"
                            data-aria-label="Applicability Expression"
                            autocomplete=""
                            inputmode=""
                            placeholder="Optional"
                            type="text"
                          ></md-outlined-text-field>
                        </div>
                        <div class="dialogField">
                          <label for="submittability">Submittability Expression <span class="requiredMarker" aria-hidden="true">*</span></label>
                          <md-outlined-text-field
                            id="submittability"
                            class="showBlueFocusBorder"
                            data-aria-label="Submittability Expression"
                            autocomplete=""
                            inputmode=""
                            type="text"
                            required=""
                          ></md-outlined-text-field>
                        </div>
                        <div class="dialogField">
                          <label for="override">Override Expression</label>
                          <md-outlined-text-field
                            id="override"
                            class="showBlueFocusBorder"
                            data-aria-label="Override Expression"
                            autocomplete=""
                            inputmode=""
                            placeholder="Optional"
                            type="text"
                          ></md-outlined-text-field>
                        </div>
                      </section>
                      <section class="dialogSection" aria-labelledby="requirementAdditional">
                        <h3 id="requirementAdditional" class="dialogSectionHeading">Additional configuration</h3>
                        <div>
                          <label class="dialogCheck">
                            <md-checkbox id="allowOverride" data-aria-label="Allow override in child projects"></md-checkbox>
                            <span>Allow Override in Child Projects</span>
                          </label>
                          <div class="fieldHelp">Allow child projects to redefine this submit requirement.</div>
                        </div>
                      </section>
                    </div>
                  </div>
                  <div class="footer" slot="footer">
                    <div class="dialogStatus" role="status">
                      <span>Complete the required fields.</span>
                    </div>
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
              <dialog id="deleteDialog" tabindex="-1">
                <gr-dialog admin-layout role="dialog">
                  <div class="header adminDeleteDialogHeader" slot="header">
                <gr-icon aria-hidden="true" icon="delete"></gr-icon>
                <div>
                  <h2>Delete Submit Requirement</h2>
                  <p>Confirm deletion</p>
                </div>
              </div>
                  <div class="main" slot="main">
                <div class="adminDeleteContext">
                  <div>Submit Requirement to delete</div>
                  <strong></strong>
                  <div>Repository: test</div>
                </div>
                <div class="adminDeleteWarning">
                  <gr-icon aria-hidden="true" icon="warning"></gr-icon>
                  <span>Removing this requirement may change which conditions are required to submit changes.</span>
                </div>
                  </div>
                  <div class="footer" slot="footer">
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
                      Delete submit requirement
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
              <gr-repo-submit-requirements-template-dialog></gr-repo-submit-requirements-template-dialog>
            `
          );
        });
      });

      test('filters locally across name, description and expressions', async () => {
        await filter('CI VERIFIED=MAX');
        assert.lengthOf(queryAll(element, '.configCard'), 1);
        await filter('does not exist');
        assert.lengthOf(queryAll(element, '.configCard'), 0);
        assert.include(
          queryAndAssert(element, '.listMessage').textContent ?? '',
          'No matching submit requirements found.'
        );
        await filter('');
        assert.lengthOf(queryAll(element, '.configCard'), 1);
        assert.lengthOf(element.submitRequirements ?? [], 1);
      });

      test('supports filtered URLs', async () => {
        element.params = {
          view: GerritView.REPO,
          repo,
          detail: RepoDetailView.SUBMIT_REQUIREMENTS,
          filter: 'does not exist',
        };
        await settle();
        assert.equal(element.filter, 'does not exist');
        assert.lengthOf(queryAll(element, '.configCard'), 0);
      });

      test('renders placeholders and copies only configured expressions', () => {
        assert.lengthOf(queryAll(element, '.expressionCopy'), 1);
        assert.equal(
          queryAndAssert(
            element,
            '.submittability .expressionValue'
          ).textContent?.trim(),
          submittability
        );
        assert.lengthOf(queryAll(element, '.expressionField[data-empty]'), 2);
        assert.equal(
          queryAndAssert(element, '.allowOverride').textContent?.trim(),
          'No'
        );
      });

      test('does not show owner actions to non-owners', () => {
        assert.isFalse(
          queryAndAssert<GrListView>(element, 'gr-list-view').createNew
        );
        assert.isNotOk(query(element, '.editBtn'));
        assert.isNotOk(query(element, '#createDialog'));
        assert.isNotOk(query(element, '#deleteDialog'));
        assert.isNotOk(
          query(element, 'gr-repo-submit-requirements-template-dialog')
        );
      });

      suite('admin', () => {
        setup(async () => {
          await makeOwner();
        });

        test('select from template button is shown when templates exist', async () => {
          element.submitRequirementTemplates = [
            createRequirement('Template-Verified'),
          ];
          await settle();
          await openCreate();
          assert.isOk(query(element, '.templateButton'));
          assert.isOk(query(element, '.select-from-template'));
        });

        test('select from template button is hidden when no templates exist', async () => {
          await openCreate();
          assert.isNotOk(query(element, '.templateButton'));
          assert.isNotOk(query(element, '.select-from-template'));
        });

        test('template-selected event pre-populates create form', async () => {
          const template = {
            ...createRequirement('Template-Verified'),
            description: 'Template description',
            applicability_expression: '-branch:refs/meta/config',
            submittability_expression: 'label:Verified=+1',
            override_expression: 'ownerin:Project-Owners',
            allow_override_in_child_projects: true,
          };
          queryAndAssert(
            element,
            'gr-repo-submit-requirements-template-dialog'
          ).dispatchEvent(
            new CustomEvent('template-selected', {
              detail: {template},
              bubbles: true,
              composed: true,
            })
          );
          await settle();
          assert.isTrue(createDialog().open);
          assert.deepEqual(element.newRequirement, {
            name: template.name,
            description: template.description,
            applicability_expression: template.applicability_expression,
            submittability_expression: template.submittability_expression,
            override_expression: template.override_expression,
            allow_override_in_child_projects: true,
          });
          assert.isFalse(element.isEditing);
          assert.isFalse(saveButton().disabled);
          assert.isFalse(reviewButton().disabled);
        });

        test('marks only name and submittability as required', async () => {
          await openCreate();
          const dialog = createDialog();
          assert.deepEqual(
            Array.from(
              dialog.querySelectorAll('[required]'),
              field => field.id
            ),
            ['name', 'submittability']
          );
          assert.lengthOf(dialog.querySelectorAll('label .requiredMarker'), 2);
          assert.lengthOf(dialog.querySelectorAll('.dialogSectionHeading'), 3);
          assert.isTrue(saveButton().disabled);
          assert.isTrue(reviewButton().disabled);
        });

        test('fits the create form on a tall mobile viewport', async () => {
          await setViewport({width: 494, height: 934});
          await openCreate();
          // Include the validation message shown when the name is invalid.
          await input('#name', '1-invalid');
          const dialog = createDialog();
          const scroller = queryAndAssert<HTMLElement>(
            queryAndAssert<HTMLElement>(dialog, 'gr-dialog'),
            '.overflow-container'
          );
          const help = queryAndAssert<HTMLElement>(dialog, '.fieldHelp');
          const footer = queryAndAssert<HTMLElement>(dialog, '.footer');
          assert.isTrue(
            queryAndAssert<MdOutlinedTextField>(dialog, '#name').error
          );
          assert.isAtMost(scroller.scrollHeight, scroller.clientHeight + 1);
          assert.isAtMost(
            help.getBoundingClientRect().bottom,
            scroller.getBoundingClientRect().bottom + 1
          );
          assert.isAtMost(
            footer.getBoundingClientRect().bottom,
            window.innerHeight
          );
          assert.isTrue(saveButton().disabled);
          assert.isTrue(reviewButton().disabled);
        });

        test('stacks fields and keeps card actions in the header on mobile', async () => {
          await setViewport({width: 320, height: 568});
          await settle();
          const card = queryAndAssert<HTMLElement>(element, '.configCard');
          const heading = queryAndAssert<HTMLElement>(card, '.cardHeading');
          assert.exists(query(heading, 'gr-icon[icon="rule"]'));
          assert.exists(query(heading, '.editBtn gr-icon[icon="edit"]'));
          assert.exists(query(heading, '.deleteBtn gr-icon[icon="delete"]'));
          await openCreate();
          const dialog = createDialog();
          const name = queryAndAssert<HTMLElement>(dialog, '#name');
          const label = queryAndAssert<HTMLElement>(
            dialog,
            'label[for="name"]'
          );
          assert.isAtLeast(
            name.getBoundingClientRect().top,
            label.getBoundingClientRect().bottom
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
          const scroller = queryAndAssert<HTMLElement>(
            queryAndAssert<HTMLElement>(dialog, 'gr-dialog'),
            '.overflow-container'
          );
          assert.isAbove(scroller.scrollHeight, scroller.clientHeight);
          const footerTop = footer.getBoundingClientRect().top;
          scroller.scrollTop = scroller.scrollHeight;
          assert.isAbove(scroller.scrollTop, 0);
          assert.equal(footer.getBoundingClientRect().top, footerTop);
        });

        test('open edit dialog', async () => {
          await openEdit();
          assert.isTrue(createDialog().open);
          assert.equal(
            queryAndAssert(
              element,
              '#requirementDialogTitle'
            ).textContent?.trim(),
            'Edit Submit Requirement'
          );
          const name = queryAndAssert<MdOutlinedTextField>(element, '#name');
          assert.equal(name.value, 'Verified');
          assert.isTrue(name.disabled);
          const description = queryAndAssert<HTMLTextAreaElement>(
            element,
            '#description'
          );
          assert.equal(description.value, createRequirement().description);
          assert.isFalse(description.disabled);
          assert.equal(
            queryAndAssert<MdOutlinedTextField>(element, '#submittability')
              .value,
            submittability
          );
          assert.isTrue(saveButton().disabled);
          assert.isTrue(reviewButton().disabled);
          assert.include(
            queryAndAssert(element, '.dialogStatus').textContent ?? '',
            'No changes to save.'
          );
        });

        test('save buttons are disabled again after undoing changes', async () => {
          await openEdit();
          await input('#description', 'Updated description');
          assert.isFalse(saveButton().disabled);
          assert.isFalse(reviewButton().disabled);
          await input('#description', createRequirement().description ?? '');
          assert.isTrue(saveButton().disabled);
          assert.isTrue(reviewButton().disabled);
          await input('#submittability', `  ${submittability}  `);
          assert.isTrue(saveButton().disabled);
          assert.isTrue(reviewButton().disabled);
        });

        test('requires a valid name and submittability expression', async () => {
          await openCreate();
          assert.isTrue(saveButton().disabled);
          assert.isFalse(
            queryAndAssert<MdOutlinedTextField>(element, '#name').error
          );
          await input('#name', '1-invalid');
          assert.isTrue(
            queryAndAssert<MdOutlinedTextField>(element, '#name').error
          );
          await input('#name', 'New-Requirement');
          assert.isTrue(saveButton().disabled);
          await input('#submittability', 'label:Verified=MAX');
          assert.isFalse(saveButton().disabled);
          assert.isFalse(reviewButton().disabled);
          await input('#submittability', '');
          assert.isTrue(
            queryAndAssert<MdOutlinedTextField>(element, '#submittability')
              .error
          );
          assert.isTrue(saveButton().disabled);
        });

        test('validates expressions without rejecting quoted regular expressions', async () => {
          await openEdit();
          for (const expression of [
            'is:merge AND',
            'is:merge AND OR branch:master',
            '(is:merge',
            'is:merge)',
            'file:"unterminated',
            'file:{unterminated',
            'branch:',
            '()',
            '-',
            String.raw`file:\"some expression\"`,
          ]) {
            await input('#applicability', expression);
            assert.isTrue(
              queryAndAssert<MdOutlinedTextField>(element, '#applicability')
                .error,
              expression
            );
            assert.isTrue(saveButton().disabled, expression);
            assert.isTrue(reviewButton().disabled, expression);
          }
          for (const expression of [
            '-branch:refs/meta/config AND (file:"^~(polygerrit-ui/.*)$" OR is:merge OR -branch:refs/heads/master)',
            'file:{some expression} AND NOT is:merge',
            String.raw`file:"quoted \"value\""`,
            'plugin-predicate:example',
          ]) {
            await input('#applicability', expression);
            assert.isFalse(
              queryAndAssert<MdOutlinedTextField>(element, '#applicability')
                .error,
              expression
            );
            assert.isFalse(saveButton().disabled, expression);
            assert.isFalse(reviewButton().disabled, expression);
          }
          await input('#override', 'branch:');
          assert.isTrue(saveButton().disabled);
          assert.isTrue(reviewButton().disabled);
          await input('#override', '');
          assert.isFalse(saveButton().disabled);
        });

        test('save button is disabled when require_change_for_config_update is set', async () => {
          element.disableSaveWithoutReview = true;
          await settle();
          await openCreate();
          await input('#name', 'Test');
          await input('#submittability', 'label:Verified=MAX');
          assert.isTrue(saveButton().disabled);
          assert.isFalse(reviewButton().disabled);
        });

        test('save for review is hidden when unavailable', async () => {
          element.showSaveForReviewButton = false;
          await settle();
          await openCreate();
          await input('#name', 'Test');
          await input('#submittability', 'label:Verified=MAX');
          assert.isFalse(saveButton().disabled);
          assert.isTrue(reviewButton().hidden);
        });

        test('checkbox changes enable save', async () => {
          await openEdit();
          const checkbox = queryAndAssert<MdCheckbox>(
            element,
            '#allowOverride'
          );
          checkbox.checked = true;
          checkbox.dispatchEvent(
            new Event('change', {bubbles: true, composed: true})
          );
          await settle();
          assert.isTrue(
            element.newRequirement.allow_override_in_child_projects
          );
          assert.isFalse(saveButton().disabled);
        });

        test('saves edited requirements and refreshes the list', async () => {
          const updated = {
            ...createRequirement(),
            description: 'Updated description',
          };
          const stub = stubRestApi('updateSubmitRequirement').resolves(updated);
          await openEdit();
          await input('#description', updated.description);
          saveButton().click();
          await waitUntil(() => !createDialog().open && !element.loading);
          await settle();
          assert.isTrue(stub.calledOnce);
          assert.deepEqual(stub.firstCall.args.slice(0, 3), [
            repo,
            'Verified',
            {
              name: 'Verified',
              description: updated.description,
              applicability_expression: '',
              submittability_expression: submittability,
              override_expression: '',
              allow_override_in_child_projects: false,
            },
          ]);
        });

        test('failed direct save preserves the editor', async () => {
          const stub = stubRestApi('updateSubmitRequirement').resolves(
            undefined
          );
          await openEdit();
          await input('#description', 'Keep this input');
          saveButton().click();
          await waitUntil(() => stub.calledOnce && !saveButton().disabled);
          await settle();
          assert.isTrue(createDialog().open);
          assert.equal(element.newRequirement.description, 'Keep this input');
        });

        test('sends a create request for review', async () => {
          const stub = stubRestApi(
            'saveRepoSubmitRequirementsForReview'
          ).resolves(undefined);
          await openCreate();
          await input('#name', 'New-Requirement');
          await input('#submittability', '  label:Verified=MAX  ');
          reviewButton().click();
          await waitUntil(() => stub.calledOnce && !reviewButton().disabled);
          assert.deepEqual(stub.firstCall.args.slice(0, 2), [
            repo,
            {
              create: [
                {
                  name: 'New-Requirement',
                  description: '',
                  applicability_expression: '',
                  submittability_expression: 'label:Verified=MAX',
                  override_expression: '',
                  allow_override_in_child_projects: false,
                },
              ],
            },
          ]);
          assert.isTrue(createDialog().open);
        });

        test('validates a required field when focus moves within the editor', async () => {
          await openCreate();
          const name = queryAndAssert<MdOutlinedTextField>(element, '#name');
          assert.isFalse(name.error);
          name.dispatchEvent(
            new FocusEvent('blur', {
              relatedTarget: queryAndAssert(element, '#description'),
            })
          );
          await settle();
          assert.isTrue(name.error);
        });

        test('cancel clears validation state', async () => {
          await openCreate();
          await input('#name', 'invalid name');
          assert.isTrue(
            queryAndAssert<MdOutlinedTextField>(element, '#name').error
          );
          queryAndAssert<GrButton>(
            element,
            '#createDialog .footer gr-button'
          ).click();
          await settle();
          assert.isFalse(createDialog().open);
          await openCreate();
          assert.equal(element.newRequirement.name, '');
          assert.isFalse(
            queryAndAssert<MdOutlinedTextField>(element, '#name').error
          );
          assert.isTrue(saveButton().disabled);
        });

        test('delete respects review-only permissions', async () => {
          element.disableSaveWithoutReview = true;
          await settle();
          queryAndAssert<GrButton>(element, '.deleteBtn').click();
          await settle();
          const dialog = queryAndAssert<HTMLDialogElement>(
            element,
            '#deleteDialog'
          );
          assert.isTrue(dialog.open);
          assert.include(
            dialog.querySelector('.main')?.textContent ?? '',
            'Verified'
          );
          const buttons = dialog.querySelectorAll<GrButton>('.action');
          assert.lengthOf(buttons, 2);
          assert.isTrue(buttons[0].disabled);
          assert.isFalse(buttons[1].disabled);
          assert.isFalse(buttons[1].hidden);
        });
      });
    });

    test('keeps manual requirement management when templates are disabled', async () => {
      stubRestApi('getRepoSubmitRequirements').resolves([createRequirement()]);
      stubRestApi('getRepoAccessRights').resolves(undefined);
      const templates = stubRestApi(
        'getRepoSubmitRequirementTemplates'
      ).callsFake((_repo: RepoName, errFn?: ErrorCallback) => {
        errFn?.(new Response('This REST endpoint is disabled.', {status: 405}));
        return Promise.resolve(undefined);
      });
      const pageErrors: Event[] = [];
      addListenerForTest(document, 'page-error', e => pageErrors.push(e));
      element.repo = repo;
      await element.updateComplete;
      await waitUntil(() => templates.calledOnce && !element.loading);
      await makeOwner();
      assert.isEmpty(pageErrors);
      assert.notExists(query(element, '.listMessage'));
      assert.lengthOf(queryAll(element, '.configCard'), 1);
      assert.exists(query(element, '.editBtn'));
      assert.exists(query(element, '.deleteBtn'));
      assert.notExists(query(element, '.templateButton'));
      assert.isTrue(
        queryAndAssert<GrListView>(element, 'gr-list-view').createNew
      );
      await openCreate();
      assert.isTrue(createDialog().open);
      assert.notExists(query(element, '.select-from-template'));
    });

    for (const disabled of [false, true]) {
      test(`renders requirements before templates finish (disabled: ${disabled})`, async () => {
        stubRestApi('getRepoSubmitRequirements').resolves([
          createRequirement(),
        ]);
        stubRestApi('getRepoAccessRights').resolves(undefined);
        const pending = mockPromise<SubmitRequirementInfo[] | undefined>();
        let templateError: ErrorCallback | undefined;
        const templates = stubRestApi(
          'getRepoSubmitRequirementTemplates'
        ).callsFake((_repo: RepoName, errFn?: ErrorCallback) => {
          templateError = errFn;
          return pending;
        });
        const pageErrors: Event[] = [];
        addListenerForTest(document, 'page-error', e => pageErrors.push(e));
        element.repo = repo;
        await element.updateComplete;
        try {
          await waitUntil(() => templates.calledOnce && !element.loading);
          await makeOwner();
          assert.lengthOf(queryAll(element, '.configCard'), 1);
          assert.notExists(query(element, '#loadingContainer'));
          assert.notExists(query(element, '.templateButton'));
          await openCreate();
          assert.isTrue(createDialog().open);
          assert.notExists(query(element, '.select-from-template'));
          if (disabled) {
            assert.exists(templateError);
            templateError?.(new Response(null, {status: 405}));
          }
        } finally {
          pending.resolve(
            disabled ? undefined : [createRequirement('Template')]
          );
        }
        await pending;
        await settle();
        assert.isFalse(element.loading);
        assert.notExists(query(element, '.listMessage'));
        assert.lengthOf(queryAll(element, '.configCard'), 1);
        assert.isTrue(createDialog().open);
        assert.equal(!!query(element, '.templateButton'), !disabled);
        assert.equal(!!query(element, '.select-from-template'), !disabled);
        assert.isEmpty(pageErrors);
      });
    }

    test('restores template controls when switching to a repository with templates', async () => {
      stubRestApi('getRepoSubmitRequirements').resolves([createRequirement()]);
      stubRestApi('getRepoAccessRights').resolves(undefined);
      const templates = stubRestApi('getRepoSubmitRequirementTemplates');
      templates
        .onFirstCall()
        .callsFake((_repo: RepoName, errFn?: ErrorCallback) => {
          errFn?.(new Response(null, {status: 405}));
          return Promise.resolve(undefined);
        });
      templates.onSecondCall().resolves([createRequirement('Template')]);
      element.repo = repo;
      await element.updateComplete;
      await waitUntil(() => templates.calledOnce && !element.loading);
      await makeOwner();
      assert.notExists(query(element, '.templateButton'));
      element.repo = 'other' as RepoName;
      await element.updateComplete;
      await waitUntil(
        () => !element.loading && !!element.submitRequirementTemplates?.length
      );
      await makeOwner();
      assert.exists(query(element, '.templateButton'));
      assert.lengthOf(queryAll(element, '.configCard'), 1);
      assert.notExists(query(element, '.listMessage'));
    });

    test('ignores a late disabled template response from another repository', async () => {
      const pending = mockPromise<SubmitRequirementInfo[] | undefined>();
      let oldError: ErrorCallback | undefined;
      stubRestApi('getRepoSubmitRequirements').resolves([createRequirement()]);
      stubRestApi('getRepoAccessRights').resolves(undefined);
      const templates = stubRestApi('getRepoSubmitRequirementTemplates');
      templates
        .onFirstCall()
        .callsFake((_repo: RepoName, errFn?: ErrorCallback) => {
          oldError = errFn;
          return pending;
        });
      templates.onSecondCall().resolves([createRequirement('Template')]);
      const pageErrors: Event[] = [];
      addListenerForTest(document, 'page-error', e => pageErrors.push(e));
      element.repo = repo;
      await element.updateComplete;
      try {
        await waitUntil(() => templates.calledOnce);
        element.repo = 'other' as RepoName;
        await element.updateComplete;
        await waitUntil(
          () => !element.loading && !!element.submitRequirementTemplates?.length
        );
        assert.exists(oldError);
        oldError?.(new Response(null, {status: 405}));
      } finally {
        pending.resolve(undefined);
      }
      await pending;
      await makeOwner();
      assert.notExists(query(element, '.listMessage'));
      assert.exists(query(element, '.templateButton'));
      assert.lengthOf(queryAll(element, '.configCard'), 1);
      assert.isEmpty(pageErrors);
    });

    test('shows the main loading error when both endpoints are disabled', async () => {
      stubRestApi('getRepoAccessRights').resolves(undefined);
      stubRestApi('getRepoSubmitRequirements').callsFake(
        (_repo: RepoName, errFn?: ErrorCallback) => {
          errFn?.(new Response(null, {status: 405}));
          return Promise.resolve(undefined);
        }
      );
      const templates = stubRestApi(
        'getRepoSubmitRequirementTemplates'
      ).callsFake((_repo: RepoName, errFn?: ErrorCallback) => {
        errFn?.(new Response(null, {status: 405}));
        return Promise.resolve(undefined);
      });
      const pageErrors: Event[] = [];
      addListenerForTest(document, 'page-error', e => pageErrors.push(e));
      element.repo = repo;
      await element.updateComplete;
      await waitUntil(() => templates.calledOnce && !element.loading);
      await makeOwner();
      assert.include(
        queryAndAssert(element, '.listMessage').textContent ?? '',
        'Loading submit requirements is disabled on this Gerrit server.'
      );
      assert.lengthOf(queryAll(element, '.configCard'), 0);
      assert.isFalse(
        queryAndAssert<GrListView>(element, 'gr-list-view').createNew
      );
      assert.notExists(query(element, '.templateButton'));
      assert.isEmpty(pageErrors);
    });

    suite('requests', () => {
      setup(() => {
        stubRestApi('getRepoAccessRights').resolves(undefined);
        stubRestApi('getRepoSubmitRequirementTemplates').resolves([]);
      });

      async function loadRequirements() {
        const requirements = Array.from({length: 30}, (_, i) =>
          createRequirement(`Requirement-${i}`)
        );
        const stub = stubRestApi('getRepoSubmitRequirements').resolves(
          requirements
        );
        element.repo = repo;
        await element.updateComplete;
        await waitUntil(() => !element.loading);
        await settle();
        const list = queryAndAssert<GrListView>(element, 'gr-list-view');
        return {requirements, stub, list};
      }

      async function selectSecondPage(list: GrListView) {
        list.dispatchEvent(new CustomEvent('local-page-changed', {detail: 25}));
        await settle();
        assert.equal(list.computePage(), 2);
      }

      test('paginates requirements using shared controls', async () => {
        const {list} = await loadRequirements();
        assert.isTrue(list.localPagination);
        assert.lengthOf(list.items ?? [], 30);
        assert.lengthOf(queryAll(element, '.configCard'), 25);
        assert.equal(list.computePage(), 1);
        queryAndAssert<HTMLElement>(list, '#nextArrow').click();
        await settle();
        assert.equal(list.computePage(), 2);
        assert.lengthOf(queryAll(element, '.configCard'), 5);
        assert.equal(
          queryAndAssert(element, '.configCard h2').textContent?.trim(),
          'Requirement-25'
        );
        queryAndAssert<HTMLElement>(list, '#prevArrow').click();
        await settle();
        assert.equal(list.computePage(), 1);
        assert.lengthOf(queryAll(element, '.configCard'), 25);
      });

      test('filtering resets pagination without fetching requirements again', async () => {
        const {list, stub} = await loadRequirements();
        await selectSecondPage(list);
        await filter('Requirement-29');
        assert.equal(list.computePage(), 1);
        assert.lengthOf(queryAll(element, '.configCard'), 1);
        assert.lengthOf(list.items ?? [], 1);
        await filter('');
        assert.lengthOf(queryAll(element, '.configCard'), 25);
        assert.isTrue(stub.calledOnce);
      });

      test('clamps pagination when the requirements list shrinks', async () => {
        const {list, requirements} = await loadRequirements();
        await selectSecondPage(list);
        element.submitRequirements = requirements.slice(0, 25);
        await settle();
        assert.equal(list.computePage(), 1);
        assert.lengthOf(queryAll(element, '.configCard'), 25);
      });

      test('resets pagination when the repository changes', async () => {
        const {list, stub} = await loadRequirements();
        await selectSecondPage(list);
        stub.resolves([createRequirement('Other-Requirement')]);
        element.repo = 'other' as RepoName;
        await settle();
        await waitUntil(() => !element.loading);
        await settle();
        assert.equal(list.computePage(), 1);
        assert.lengthOf(queryAll(element, '.configCard'), 1);
        assert.equal(
          queryAndAssert(element, '.configCard h2').textContent?.trim(),
          'Other-Requirement'
        );
      });

      test('shows empty state', async () => {
        stubRestApi('getRepoSubmitRequirements').resolves([]);
        element.repo = repo;
        await element.updateComplete;
        await waitUntil(() => !element.loading);
        await settle();
        assert.include(
          queryAndAssert(element, '.listMessage').textContent ?? '',
          'No submit requirements configured.'
        );
      });

      test('failed loading can be retried', async () => {
        const stub = stubRestApi('getRepoSubmitRequirements');
        stub.onFirstCall().resolves(undefined);
        stub.onSecondCall().resolves([createRequirement()]);
        element.repo = repo;
        await element.updateComplete;
        await waitUntil(() => !element.loading);
        await settle();
        assert.include(
          queryAndAssert(element, '.listMessage').textContent ?? '',
          'Unable to load submit requirements.'
        );
        queryAndAssert<GrButton>(element, '.listMessage gr-button').click();
        await waitUntil(() => stub.calledTwice && !element.loading);
        await settle();
        assert.lengthOf(queryAll(element, '.configCard'), 1);
      });

      test('shows disabled endpoint errors inline and retries', async () => {
        const response = new Response(
          'This REST endpoint is disabled. Trace Id: 1796428320904-d6e80504',
          {status: 405}
        );
        const stub = stubRestApi('getRepoSubmitRequirements');
        stub
          .onFirstCall()
          .callsFake((_repo: RepoName, errFn?: ErrorCallback) => {
            errFn?.(response);
            return Promise.resolve(undefined);
          });
        stub.onSecondCall().resolves([createRequirement()]);
        const pageErrors: Event[] = [];
        addListenerForTest(document, 'page-error', e => pageErrors.push(e));

        element.repo = repo;
        await element.updateComplete;
        await waitUntil(() => !element.loading);
        await makeOwner();
        assert.isEmpty(pageErrors);
        assert.include(
          queryAndAssert(element, '.listMessage').textContent ?? '',
          'Loading submit requirements is disabled on this Gerrit server.'
        );
        const list = queryAndAssert<GrListView>(element, 'gr-list-view');
        assert.isFalse(list.createNew);
        assert.exists(query(element, '.pageHeading'));
        assert.lengthOf(queryAll(element, '.configCard'), 0);
        queryAndAssert<GrButton>(element, '.listMessage gr-button').click();
        await waitUntil(() => stub.calledTwice && !element.loading);
        await settle();
        assert.isTrue(list.createNew);
        assert.lengthOf(queryAll(element, '.configCard'), 1);
        assert.isEmpty(pageErrors);
      });

      test('preserves page errors for other response statuses', async () => {
        const response = new Response(null, {status: 404});
        stubRestApi('getRepoSubmitRequirements').callsFake(
          (_repo: RepoName, errFn?: ErrorCallback) => {
            errFn?.(response);
            return Promise.resolve(undefined);
          }
        );
        const pageErrors: Event[] = [];
        addListenerForTest(document, 'page-error', e => pageErrors.push(e));
        element.repo = repo;
        await element.updateComplete;
        await waitUntil(() => !element.loading);
        await settle();
        assert.lengthOf(pageErrors, 1);
        assert.strictEqual(
          (pageErrors[0] as CustomEvent).detail.response,
          response
        );
        assert.include(
          queryAndAssert(element, '.listMessage').textContent ?? '',
          'Unable to load submit requirements.'
        );
      });

      test('ignores a disabled endpoint response from an old repository', async () => {
        const pending = mockPromise<SubmitRequirementInfo[] | undefined>();
        let oldError: ErrorCallback | undefined;
        const stub = stubRestApi('getRepoSubmitRequirements');
        stub
          .onFirstCall()
          .callsFake((_repo: RepoName, errFn?: ErrorCallback) => {
            oldError = errFn;
            return pending;
          });
        stub.onSecondCall().resolves([createRequirement('New')]);
        const pageErrors: Event[] = [];
        addListenerForTest(document, 'page-error', e => pageErrors.push(e));
        element.repo = repo;
        await element.updateComplete;
        element.repo = 'other' as RepoName;
        await element.updateComplete;
        await waitUntil(() => stub.calledTwice && !element.loading);
        assert.exists(oldError);
        oldError?.(
          new Response('This REST endpoint is disabled.', {status: 405})
        );
        pending.resolve(undefined);
        await pending;
        await settle();
        assert.isEmpty(pageErrors);
        assert.notExists(query(element, '.listMessage'));
        assert.lengthOf(queryAll(element, '.configCard'), 1);
      });

      test('ignores late responses from the previous repository', async () => {
        const oldResponse = mockPromise<SubmitRequirementInfo[]>();
        const newResponse = mockPromise<SubmitRequirementInfo[]>();
        const stub = stubRestApi('getRepoSubmitRequirements');
        stub.onFirstCall().returns(oldResponse);
        stub.onSecondCall().returns(newResponse);
        element.repo = repo;
        await element.updateComplete;
        element.repo = 'other' as RepoName;
        await element.updateComplete;
        newResponse.resolve([createRequirement('New')]);
        await waitUntil(() => !element.loading);
        oldResponse.resolve([createRequirement('Old')]);
        await oldResponse;
        await settle();
        assert.deepEqual(
          element.submitRequirements?.map(item => item.name),
          ['New']
        );
        assert.isFalse(element.loading);
      });
    });
  });

  suite('legacy layout', () => {
    let element: GrRepoSubmitRequirements;

    setup(async () => {
      stubExperimentFlags('isEnabled')
        .withArgs(KnownExperimentId.ADMIN_MODERN_LAYOUT)
        .returns(false);
      element = await fixture(
        html`<gr-repo-submit-requirements></gr-repo-submit-requirements>`
      );
    });

    suite('submit requirements table', () => {
      setup(() => {
        stubRestApi('getRepoSubmitRequirements').returns(
          Promise.resolve([
            {
              name: 'Verified',
              description: 'CI result status for build and tests is passing',
              submittability_expression:
                'label:Verified=MAX AND -label:Verified=MIN',
            },
          ] as SubmitRequirementInfo[])
        );
        stubRestApi('getRepoSubmitRequirementTemplates').returns(
          Promise.resolve([] as SubmitRequirementInfo[])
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
                    <th class="topHeader">Applicability Expression</th>
                    <th class="topHeader">Submittability Expression</th>
                    <th class="topHeader">Override Expression</th>
                    <th
                      class="topHeader"
                      title="Whether override is allowed in child projects"
                    >
                      Allow Override
                    </th>
                  </tr>
                </tbody>
                <tbody id="submit-requirements">
                  <tr id="loadingContainer">
                    <td>Loading...</td>
                  </tr>
                </tbody>
              </table>
            </gr-list-view>
            <gr-repo-submit-requirements-template-dialog>
            </gr-repo-submit-requirements-template-dialog>`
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
                    <th class="topHeader">Applicability Expression</th>
                    <th class="topHeader">Submittability Expression</th>
                    <th class="topHeader">Override Expression</th>
                    <th
                      class="topHeader"
                      title="Whether override is allowed in child projects"
                    >
                      Allow Override
                    </th>
                  </tr>
                </tbody>
                <tbody id="submit-requirements">
                  <tr class="table">
                    <td class="name">Verified</td>
                    <td class="desc">
                      CI result status for build and tests is passing
                    </td>
                    <td class="applicability"></td>
                    <td class="submittability">
                      label:Verified=MAX AND -label:Verified=MIN
                    </td>
                    <td class="override"></td>
                    <td class="allowOverride"></td>
                  </tr>
                </tbody>
              </table>
            </gr-list-view>
            <gr-repo-submit-requirements-template-dialog>
            </gr-repo-submit-requirements-template-dialog>
          `
        );
      });

      test('render as admin', async () => {
        await waitEventLoop();
        element.isProjectOwner = true;
        await element.updateComplete;
        assert.shadowDom.equal(
          element,
          /* HTML */ `
            <gr-list-view>
              <table class="genericList" id="list">
                <tbody>
                  <tr class="headerRow">
                    <th class="topHeader">Name</th>
                    <th class="topHeader">Description</th>
                    <th class="topHeader">Applicability Expression</th>
                    <th class="topHeader">Submittability Expression</th>
                    <th class="topHeader">Override Expression</th>
                    <th
                      class="topHeader"
                      title="Whether override is allowed in child projects"
                    >
                      Allow Override
                    </th>
                    <th class="topHeader"></th>
                  </tr>
                </tbody>
                <tbody id="submit-requirements">
                  <tr class="table">
                    <td class="name">Verified</td>
                    <td class="desc">
                      CI result status for build and tests is passing
                    </td>
                    <td class="applicability"></td>
                    <td class="submittability">
                      label:Verified=MAX AND -label:Verified=MIN
                    </td>
                    <td class="override"></td>
                    <td class="allowOverride"></td>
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
                <div class="header" slot="header">Create Submit Requirement</div>
                <div class="main" slot="main">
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
                        <textarea
                          id="description"
                          placeholder="Optional"
                        >
                        </textarea>
                      </span>
                    </div>
                  </section>
                  <section>
                    <div class="title-flex">
                      <span class="title">
                        Applicability Expression
                      </span>
                    </div>
                    <div class="value-flex">
                      <span class="value">
                        <md-outlined-text-field
                          autocomplete=""
                          class="showBlueFocusBorder"
                          id="applicability"
                          inputmode=""
                          placeholder="Optional"
                          type="text"
                        >
                        </md-outlined-text-field>
                      </span>
                    </div>
                  </section>
                  <section>
                    <div class="title-flex">
                      <span class="title">
                        Submittability Expression
                      </span>
                    </div>
                    <div class="value-flex">
                      <span class="value">
                        <md-outlined-text-field
                          autocomplete=""
                          class="showBlueFocusBorder"
                          id="submittability"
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
                        Override Expression
                      </span>
                    </div>
                    <div class="value-flex">
                      <span class="value">
                        <md-outlined-text-field
                          autocomplete=""
                          class="showBlueFocusBorder"
                          id="override"
                          inputmode=""
                          placeholder="Optional"
                          type="text"
                        >
                        </md-outlined-text-field>
                      </span>
                    </div>
                  </section>
                  <section>
                    <div class="title-flex">
                      <span class="title">
                        Allow Override in Child Projects
                      </span>
                    </div>
                    <div class="value-flex">
                      <span class="value">
                        <md-checkbox id="allowOverride">
                        </md-checkbox>
                      </span>
                    </div>
                  </section>
                </div>
              </div>
            </div>
            <div class="footer" slot="footer">
              <gr-button
                aria-disabled="false"
                role="button"
                tabindex="0"
                link=""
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
              Delete Submit Requirement
            </div>
            <div
              class="main"
              slot="main"
            >
            Are you sure you want to delete the submit requirement
            ""?
            </div>
            <div class="footer" slot="footer">
              <gr-button
                aria-disabled="false"
                role="button"
                tabindex="0"
                link=""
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
              </-button>
            </div>
          </gr-dialog>
        </dialog>
        <gr-repo-submit-requirements-template-dialog>
        </gr-repo-submit-requirements-template-dialog>
      `
        );
      });

      test('select from template button is shown when templates exist', async () => {
        await waitEventLoop();
        element.isProjectOwner = true;
        element.submitRequirementTemplates = [
          {name: 'Template-Verified'} as SubmitRequirementInfo,
        ];
        await element.updateComplete;

        // Open the create dialog
        const createDialog = queryAndAssert<HTMLDialogElement>(
          element,
          '#createDialog'
        );
        createDialog.showModal();
        await element.updateComplete;

        const selectFromTemplateBtn = queryAndAssert<GrButton>(
          element,
          '.select-from-template'
        );
        assert.isOk(selectFromTemplateBtn);
      });

      test('select from template button is hidden when no templates exist', async () => {
        await waitEventLoop();
        element.isProjectOwner = true;
        // submitRequirementTemplates is empty by default (no templates returned in setup)
        await element.updateComplete;

        // Open the create dialog
        const createDialog = queryAndAssert<HTMLDialogElement>(
          element,
          '#createDialog'
        );
        createDialog.showModal();
        await element.updateComplete;

        const selectFromTemplateBtn = element.shadowRoot?.querySelector(
          '.select-from-template'
        );
        assert.isNull(selectFromTemplateBtn);
      });

      test('template-selected event pre-populates create form', async () => {
        await waitEventLoop();
        element.isProjectOwner = true;
        await element.updateComplete;

        const templateDialog = queryAndAssert<HTMLElement>(
          element,
          'gr-repo-submit-requirements-template-dialog'
        );
        templateDialog.dispatchEvent(
          new CustomEvent('template-selected', {
            detail: {
              template: {
                name: 'Template-Verified',
                description: 'Template description',
                applicability_expression: '-branch:refs/meta/config',
                submittability_expression: 'label:Verified=+1',
                override_expression: 'ownerin:Project-Owners',
                allow_override_in_child_projects: true,
              },
            },
            bubbles: true,
            composed: true,
          })
        );
        await element.updateComplete;

        const dialog = queryAndAssert<HTMLDialogElement>(
          element,
          '#createDialog'
        );
        assert.isTrue(dialog.open);
        assert.equal(element.newRequirement.name, 'Template-Verified');
        assert.equal(
          element.newRequirement.submittability_expression,
          'label:Verified=+1'
        );
        assert.isTrue(element.newRequirement.allow_override_in_child_projects);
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
        assert.equal(
          dialogTitle.textContent?.trim(),
          'Edit Submit Requirement'
        );

        // Verify form is populated with correct data
        const nameInput = queryAndAssert<HTMLInputElement>(element, '#name');
        assert.equal(nameInput.value, 'Verified');
        assert.isTrue(nameInput.disabled);

        const descriptionTextarea = queryAndAssert<HTMLTextAreaElement>(
          element,
          '#description'
        );
        assert.equal(
          descriptionTextarea.value,
          'CI result status for build and tests is passing'
        );
        assert.isFalse(descriptionTextarea.disabled);

        const submittabilityInput = queryAndAssert<HTMLInputElement>(
          element,
          '#submittability'
        );
        assert.equal(
          submittabilityInput.value,
          'label:Verified=MAX AND -label:Verified=MIN'
        );

        // Verify save button is enabled
        const saveButton = queryAndAssert<HTMLElement>(
          element,
          'gr-button.save-button'
        );
        assert.isFalse(saveButton.hasAttribute('disabled'));
      });
    });

    suite('admin', () => {
      setup(async () => {
        element.isProjectOwner = true;
        await element.updateComplete;
      });

      test('save button is disabled when require_change_for_config_update is set', async () => {
        element.disableSaveWithoutReview = true;
        element.newRequirement.name = 'Test';
        element.newRequirement.submittability_expression = 'test';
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
