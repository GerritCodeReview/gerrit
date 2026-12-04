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
  stubRestApi,
} from '../../../test/test-utils';
import {RepoName, SubmitRequirementInfo} from '../../../types/common';
import {assert, fixture, html, waitUntil} from '@open-wc/testing';
import {ErrorCallback} from '../../../api/rest';
import {GrButton} from '../../shared/gr-button/gr-button';
import {GrListView} from '../../shared/gr-list-view/gr-list-view';
import type {MdCheckbox} from '@material/web/checkbox/checkbox';
import type {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import {setViewport} from '@web/test-runner-commands';
import type {LitElement} from 'lit';
import {GerritView} from '../../../services/router/router-model';
import {RepoDetailView} from '../../../models/views/repo';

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

suite('gr-repo-submit-requirements tests', () => {
  let element: GrRepoSubmitRequirements;
  let previousViewport: {width: number; height: number};

  setup(async () => {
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
    return queryAndAssert<GrButton>(element, '#createDialog .save-for-review');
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
            local-filter=""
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
      stubRestApi('getRepoSubmitRequirements').resolves([createRequirement()]);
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
            local-filter=""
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
                  <h2 class="name">Verified</h2>
                  <p class="cardDescription desc">
                    CI result status for build and tests is passing
                  </p>
                </header>
                <div class="cardBody">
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
                      <span class="booleanValue">No</span>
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
            <gr-list-view modern-layout="" desktop-layout="" local-filter="">
              <slot name="admin-heading" slot="mobile-heading"></slot>
              <slot name="admin-tabs" slot="after-heading"></slot>
              <div class="pageHeading" slot="heading">
                <gr-icon icon="rule" aria-hidden="true"></gr-icon>
                <h1>Submit Requirements</h1>
                <p>Manage the conditions required to submit changes.</p>
              </div>
              <div class="configList" id="submit-requirements">
                <article class="configCard" aria-label="Verified" data-editable="">
                  <header class="cardHeading">
                    <h2 class="name">Verified</h2>
                    <p class="cardDescription desc">CI result status for build and tests is passing</p>
                  </header>
                  <div class="cardBody">
                    <div class="requirementExpressions">
                      <div class="expressionField applicability" data-empty="">
                        <div class="expressionHeading">
                          <span class="fieldLabel">Applicability expression</span>
                        </div>
                        <span class="expressionValue placeholder">Not set</span>
                      </div>
                      <div class="expressionField submittability">
                        <div class="expressionHeading">
                          <span class="fieldLabel">Submittability expression</span>
                          <gr-copy-clipboard
                            class="expressionCopy"
                            copytargetname="Submittability expression"
                            hideinput=""
                          ></gr-copy-clipboard>
                        </div>
                        <code class="expressionValue">label:Verified=MAX AND -label:Verified=MIN</code>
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
                        <span class="fieldLabel">Allow override in child projects</span>
                      </gr-tooltip-content>
                      <span class="allowOverride">
                        <span class="booleanValue">No</span>
                      </span>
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
                      Edit
                    </gr-button>
                    <gr-button
                      aria-disabled="false"
                      aria-label="Delete Verified"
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
            <dialog id="createDialog" tabindex="-1">
              <gr-dialog role="dialog">
                <div class="header" slot="header">Create Submit Requirement</div>
                <div class="main" slot="main">
                  <div class="gr-form-styles">
                    <div id="form">
                      <section>
                        <div class="title-flex"><span class="title">Name</span></div>
                        <div class="value-flex">
                          <span class="value">
                            <md-outlined-text-field
                              id="name"
                              class="showBlueFocusBorder"
                              data-aria-label="Name"
                              autocomplete=""
                              inputmode=""
                              type="text"
                              required=""
                            ></md-outlined-text-field>
                          </span>
                        </div>
                      </section>
                      <section>
                        <div class="title-flex"><span class="title">Description</span></div>
                        <div class="value-flex">
                          <span class="value">
                            <textarea id="description" aria-label="Description" placeholder="Optional"></textarea>
                          </span>
                        </div>
                      </section>
                      <section>
                        <div class="title-flex"><span class="title">Applicability Expression</span></div>
                        <div class="value-flex">
                          <span class="value">
                            <md-outlined-text-field
                              id="applicability"
                              class="showBlueFocusBorder"
                              data-aria-label="Applicability Expression"
                              autocomplete=""
                              inputmode=""
                              placeholder="Optional"
                              type="text"
                            ></md-outlined-text-field>
                          </span>
                        </div>
                      </section>
                      <section>
                        <div class="title-flex"><span class="title">Submittability Expression</span></div>
                        <div class="value-flex">
                          <span class="value">
                            <md-outlined-text-field
                              id="submittability"
                              class="showBlueFocusBorder"
                              data-aria-label="Submittability Expression"
                              autocomplete=""
                              inputmode=""
                              type="text"
                              required=""
                            ></md-outlined-text-field>
                          </span>
                        </div>
                      </section>
                      <section>
                        <div class="title-flex"><span class="title">Override Expression</span></div>
                        <div class="value-flex">
                          <span class="value">
                            <md-outlined-text-field
                              id="override"
                              class="showBlueFocusBorder"
                              data-aria-label="Override Expression"
                              autocomplete=""
                              inputmode=""
                              placeholder="Optional"
                              type="text"
                            ></md-outlined-text-field>
                          </span>
                        </div>
                      </section>
                      <section>
                        <div class="title-flex"><span class="title">Allow Override in Child Projects</span></div>
                        <div class="value-flex">
                          <span class="value">
                            <md-checkbox id="allowOverride" data-aria-label="Allow override in child projects"></md-checkbox>
                            <div class="fieldHelp">
              Allow child projects to redefine this submit requirement.
            </div>
                          </span>
                        </div>
                      </section>
                    </div>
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
            <dialog id="deleteDialog" tabindex="-1">
              <gr-dialog role="dialog">
                <div class="header" slot="header">Delete Submit Requirement</div>
                <div class="main" slot="main">
            Are you sure you want to delete the submit requirement
            ""?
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

      test('open edit dialog', async () => {
        await openEdit();
        assert.isTrue(createDialog().open);
        assert.equal(
          queryAndAssert(element, '#createDialog .header').textContent?.trim(),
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
          queryAndAssert<MdOutlinedTextField>(element, '#submittability').value,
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
          queryAndAssert<MdOutlinedTextField>(element, '#submittability').error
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
        const checkbox = queryAndAssert<MdCheckbox>(element, '#allowOverride');
        checkbox.checked = true;
        checkbox.dispatchEvent(
          new Event('change', {bubbles: true, composed: true})
        );
        await settle();
        assert.isTrue(element.newRequirement.allow_override_in_child_projects);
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
        const stub = stubRestApi('updateSubmitRequirement').resolves(undefined);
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
      stubRestApi('getRepoSubmitRequirements').resolves([createRequirement()]);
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
        pending.resolve(disabled ? undefined : [createRequirement('Template')]);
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

    test('filters without reloading the API or limiting results to 25', async () => {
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
      assert.lengthOf(queryAll(element, '.configCard'), 30);
      await filter('Requirement-29');
      assert.lengthOf(queryAll(element, '.configCard'), 1);
      assert.isTrue(stub.calledOnce);
      await filter('');
      assert.lengthOf(queryAll(element, '.configCard'), 30);
      assert.isTrue(stub.calledOnce);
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
      stub.onFirstCall().callsFake((_repo: RepoName, errFn?: ErrorCallback) => {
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
      stub.onFirstCall().callsFake((_repo: RepoName, errFn?: ErrorCallback) => {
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
