/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {repoSubmitRequirementsStyles} from './gr-repo-submit-requirements-styles';
import '../../shared/gr-button/gr-button';
import '../../shared/gr-copy-clipboard/gr-copy-clipboard';
import '../../shared/gr-dialog/gr-dialog';
import '../../shared/gr-icon/gr-icon';
import '../../shared/gr-list-view/gr-list-view';
import '../../shared/gr-tooltip-content/gr-tooltip-content';
import './gr-repo-submit-requirements-template-dialog';
import '@material/web/textfield/outlined-text-field';
import '@material/web/checkbox/checkbox';
import type {MdCheckbox} from '@material/web/checkbox/checkbox';
import type {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import {GrRepoSubmitRequirementsTemplateDialog} from './gr-repo-submit-requirements-template-dialog';
import {RepoName, SubmitRequirementInfo} from '../../../types/common';
import {fireError, firePageError} from '../../../utils/event-util';
import {getAppContext} from '../../../services/app-context';
import {ErrorCallback} from '../../../api/rest';
import {sharedStyles} from '../../../styles/shared-styles';
import {materialStyles} from '../../../styles/gr-material-styles';
import {modalStyles} from '../../../styles/gr-modal-styles';
import {html, LitElement, nothing, PropertyValues} from 'lit';
import {customElement, property, query, state} from 'lit/decorators.js';
import {repeat} from 'lit/directives/repeat.js';
import {assertIsDefined} from '../../../utils/common-util';
import {RepoViewState} from '../../../models/views/repo';
import {resolve} from '../../../models/dependency';
import {navigationToken} from '../../core/gr-navigation/gr-navigation';
import {createChangeUrl} from '../../../models/views/change';
import {
  BatchSubmitRequirementInput,
  SubmitRequirementInput,
} from '../../../api/rest-api';

const ITEMS_PER_PAGE = 25;

const LOAD_ERROR = 'Unable to load submit requirements.';

const DELETE_REQUIREMENT_WARNING =
  'Removing this requirement may change which conditions are ' +
  'required to submit changes.';

const REQUIREMENT_NAME_PATTERN = /^[a-zA-Z][a-zA-Z0-9-]*$/;

type RequirementTextField =
  | 'name'
  | 'applicability_expression'
  | 'submittability_expression'
  | 'override_expression';

const VALIDATED_FIELDS: readonly RequirementTextField[] = [
  'name',
  'applicability_expression',
  'submittability_expression',
  'override_expression',
];

@customElement('gr-repo-submit-requirements')
export class GrRepoSubmitRequirements extends LitElement {
  @property({type: String})
  repo?: RepoName;

  @property({type: Object})
  params?: RepoViewState;

  @query('#createDialog')
  private readonly createDialog?: HTMLDialogElement;

  @query('#deleteDialog')
  private readonly deleteDialog?: HTMLDialogElement;

  @query('gr-repo-submit-requirements-template-dialog')
  private readonly templateDialog?: GrRepoSubmitRequirementsTemplateDialog;

  @state()
  loading = true;

  @state()
  submitRequirements?: SubmitRequirementInfo[];

  @state()
  isProjectOwner = false;

  @state()
  disableSaveWithoutReview = true;

  @state()
  showSaveForReviewButton = false;

  @state()
  newRequirement: SubmitRequirementInput = this.getEmptyRequirement();

  @state()
  filter = '';

  @state()
  private offset = 0;

  @state()
  requirementToDelete?: SubmitRequirementInfo;

  @state()
  requirementToEdit?: SubmitRequirementInfo;

  @state()
  isEditing = false;

  @state()
  submitRequirementTemplates?: SubmitRequirementInfo[];

  @state()
  private saving = false;

  @state()
  private loadError = '';

  /**
   * Tracks fields that the user has interacted with.
   *
   * Required fields should not immediately display an
   * error when opening an empty creation dialog.
   */
  @state()
  private touchedFields = new Set<RequirementTextField>();

  private listRequestId = 0;

  private accessRequestId = 0;

  private templateRequestId = 0;

  private readonly getNavigation = resolve(this, navigationToken);

  private readonly restApiService = getAppContext().restApiService;

  static override get styles() {
    return [
      materialStyles,
      sharedStyles,
      modalStyles,
      repoSubmitRequirementsStyles,
    ];
  }

  /* Repository lifecycle */
  override willUpdate(changedProperties: PropertyValues) {
    if (changedProperties.has('params')) {
      this._paramsChanged();
    }

    if (changedProperties.has('repo')) {
      /*
       * Prevent data and permissions belonging to the
       * previous repository from appearing in the new one.
       */
      ++this.listRequestId;
      ++this.accessRequestId;
      ++this.templateRequestId;

      this.isProjectOwner = false;
      this.disableSaveWithoutReview = true;
      this.showSaveForReviewButton = false;

      this.offset = 0;
      this.submitRequirements = [];
      this.submitRequirementTemplates = [];

      this.loading = true;
      this.loadError = '';

      this.closeRequirementEditor();
      this.closeDeleteDialog();

      if (!changedProperties.has('params')) {
        this.filter = '';
      }
    }

    if (changedProperties.has('filter')) this.offset = 0;
    if (changedProperties.has('submitRequirements')) {
      // A deletion or refresh can remove the last page.
      const lastOffset =
        Math.max(
          0,
          Math.ceil(this.getFilteredRequirements().length / ITEMS_PER_PAGE) - 1
        ) * ITEMS_PER_PAGE;
      this.offset = Math.min(this.offset, lastOffset);
    }
  }

  override updated(changedProperties: PropertyValues) {
    if (changedProperties.has('repo')) {
      void this.getSubmitRequirements();
      void this.checkProjectOwner();
      void this.fetchTemplates();
    }
  }

  override render() {
    const canCreate = this.isProjectOwner && !this.loadError;
    const requirements = this.getFilteredRequirements();

    return html`
      <gr-list-view
        separate-cards
        local-filter
        local-pagination
        ?data-no-actions=${!canCreate}
        .createNew=${canCreate}
        .createNewText=${'Create Requirement'}
        .createNewIcon=${'add'}
        .filterPlaceholder=${'Filter submit requirements'}
        .filter=${this.filter}
        .items=${this.loading || this.loadError ? [] : requirements}
        .itemsPerPage=${ITEMS_PER_PAGE}
        .offset=${this.loadError ? 0 : this.offset}
        .loading=${this.loading}
        @local-filter-changed=${this.handleLocalFilter}
        @local-page-changed=${this.handleLocalPage}
        @create-clicked=${this.handleCreateClick}
        @create-from-template-clicked=${this.handleCreateFromTemplateClick}
      >
        <slot name="admin-heading" slot="mobile-heading"></slot>
        <slot name="admin-tabs" slot="after-heading"></slot>
        ${this.renderHeading()} ${this.renderTemplateButton()}
        ${this.renderRequirementList(
          requirements.slice(this.offset, this.offset + ITEMS_PER_PAGE)
        )}
      </gr-list-view>

      ${this.renderCreateDialog()} ${this.renderDeleteDialog()}
      ${this.isProjectOwner ? this.renderTemplateDialog() : nothing}
    `;
  }

  private renderHeading() {
    return html`
      <div class="pageHeading" slot="heading">
        <gr-icon icon="rule" aria-hidden="true"></gr-icon>

        <h1>Submit Requirements</h1>

        <p>Manage the conditions required to submit changes.</p>
      </div>
    `;
  }

  private renderTemplateButton() {
    if (
      !this.isProjectOwner ||
      this.loadError ||
      !this.submitRequirementTemplates?.length
    ) {
      return nothing;
    }

    return html`
      <gr-button
        class="templateButton"
        slot="createNewContainerTop"
        link
        ?disabled=${this.saving}
        @click=${this.handleCreateFromTemplateClick}
      >
        From Template
      </gr-button>
    `;
  }

  private renderRequirementList(requirements: SubmitRequirementInfo[]) {
    if (this.loading) {
      return html`
        <div id="loadingContainer" class="listMessage" role="status">
          Loading...
        </div>
      `;
    }

    if (this.loadError) {
      return html`
        <div class="listMessage" role="status">
          <p>${this.loadError}</p>

          <gr-button link @click=${() => this.getSubmitRequirements()}>
            Retry
          </gr-button>
        </div>
      `;
    }

    if (!requirements.length) {
      return html`
        <div class="listMessage" role="status">
          <gr-icon
            icon=${this.filter.trim() ? 'search' : 'rule'}
            aria-hidden="true"
          ></gr-icon>

          <p>
            ${this.filter.trim()
              ? 'No matching submit requirements found.'
              : 'No submit requirements configured.'}
          </p>
        </div>
      `;
    }

    return html`
      <div class="configList" id="submit-requirements">
        ${repeat(
          requirements,
          item => item.name,
          item => this.renderRequirementCard(item)
        )}
      </div>
    `;
  }

  private renderRequirementCard(item: SubmitRequirementInfo) {
    return html`
      <article class="configCard" aria-label=${item.name}>
        <header class="cardHeading">
          <div class="cardTitle">
            <gr-icon icon="rule" aria-hidden="true"></gr-icon>
            <div class="cardName">
              <h2 class="name">${item.name}</h2>
            </div>
          </div>
          ${this.isProjectOwner ? this.renderCardActions(item) : nothing}
        </header>

        <div class="cardBody">
          ${item.description
            ? html`<p class="cardDescription desc">${item.description}</p>`
            : nothing}
          <div class="requirementExpressions">
            ${this.renderExpression(
              'Applicability expression',
              'applicability',
              item.applicability_expression
            )}
            ${this.renderExpression(
              'Submittability expression',
              'submittability',
              item.submittability_expression,
              true
            )}
            ${this.renderExpression(
              'Override expression',
              'override',
              item.override_expression
            )}
          </div>

          <div class="overrideSetting">
            <gr-tooltip-content
              has-tooltip
              title="Whether child projects are allowed to override this submit requirement."
            >
              <span class="fieldLabel"> Allow override in child projects </span>
            </gr-tooltip-content>

            <span class="allowOverride">
              ${this.renderCheckmark(item.allow_override_in_child_projects)}
            </span>
          </div>
        </div>
      </article>
    `;
  }

  private renderCardActions(item: SubmitRequirementInfo) {
    return html`
      <div class="cardActions">
        <gr-button
          class="editBtn"
          link
          aria-label="Edit ${item.name}"
          ?disabled=${this.saving}
          @click=${() => this.handleEditClick(item)}
        >
          <span class="cardActionContent">
            <gr-icon icon="edit" aria-hidden="true"></gr-icon>
            <span>Edit</span>
          </span>
        </gr-button>

        <gr-button
          class="deleteBtn"
          link
          aria-label="Delete ${item.name}"
          ?disabled=${this.saving}
          @click=${() => this.handleDeleteClick(item)}
        >
          <span class="cardActionContent">
            <gr-icon icon="delete" aria-hidden="true"></gr-icon>
            <span>Delete</span>
          </span>
        </gr-button>
      </div>
    `;
  }

  /* Expression display */
  private renderExpression(
    label: string,
    className: string,
    expression?: string,
    required = false
  ) {
    const hasExpression = !!expression?.trim();

    return html`
      <div
        class="expressionField ${className}"
        ?data-empty=${!hasExpression && !required}
      >
        <div class="expressionHeading">
          <span class="fieldLabel">${label}</span>

          ${expression && hasExpression
            ? this.renderExpressionCopy(expression, label)
            : nothing}
        </div>

        ${hasExpression
          ? html`<code class="expressionValue">${expression}</code>`
          : html` <span class="expressionValue placeholder"> Not set </span> `}
      </div>
    `;
  }

  private renderExpressionCopy(expression: string, label: string) {
    return html`
      <gr-copy-clipboard
        class="expressionCopy"
        .text=${expression}
        .hideInput=${true}
        .buttonTitle=${`Copy ${label.toLowerCase()}`}
        .copyTargetName=${label}
      ></gr-copy-clipboard>
    `;
  }

  private renderCheckmark(check?: boolean) {
    return html`
      <span
        class="adminStatus booleanValue ${check ? 'enabled' : ''}"
        data-tone=${check ? 'positive' : 'neutral'}
      >
        <gr-icon
          class="adminStatusIcon"
          icon=${check ? 'check' : 'close'}
          aria-hidden="true"
        ></gr-icon>
        ${check ? 'Yes' : 'No'}
      </span>
    `;
  }

  private renderTemplateDialog() {
    return html`
      <gr-repo-submit-requirements-template-dialog
        .templates=${this.submitRequirementTemplates}
        @template-selected=${(
          e: CustomEvent<{template: SubmitRequirementInfo}>
        ) => this.handleTemplateSelected(e.detail.template)}
      ></gr-repo-submit-requirements-template-dialog>
    `;
  }

  /* Create and Edit dialog */
  private renderCreateDialog() {
    if (!this.isProjectOwner) return nothing;

    const canSave = this.canSaveRequirement();

    return html`
      <dialog
        id="createDialog"
        aria-labelledby="requirementDialogTitle"
        aria-describedby="requirementDialogDescription"
        tabindex="-1"
        @cancel=${(e: Event) => {
          e.preventDefault();
          this.handleCreateCancel();
        }}
      >
        <gr-dialog
          admin-layout
          .cancelLabel=${''}
          .confirmLabel=${''}
          .disableCancel=${this.saving}
          @cancel=${this.handleCreateCancel}
        >
          <div class="header requirementDialogHeader" slot="header">
            <gr-icon icon="rule" aria-hidden="true"></gr-icon>
            <div class="requirementDialogHeading">
              <h2 id="requirementDialogTitle" class="requirementDialogTitle">
                ${this.isEditing ? 'Edit' : 'Create'} Submit Requirement
              </h2>
              <p
                id="requirementDialogDescription"
                class="requirementDialogDescription"
              >
                Configure the conditions required to submit changes.
              </p>
            </div>
            <p class="requiredFields">
              <span class="requiredMarker" aria-hidden="true">*</span>
              Required fields
            </p>
          </div>

          <div class="main" slot="main">
            ${!this.isEditing && this.submitRequirementTemplates?.length
              ? html`
                  <div class="template-action-row">
                    <gr-button
                      class="action select-from-template"
                      link
                      ?disabled=${this.saving}
                      @click=${this.handleSelectFromTemplateClick}
                    >
                      Select from Template
                    </gr-button>
                  </div>
                `
              : nothing}

            <div id="form" class="requirementForm">
              <section
                class="dialogSection"
                aria-labelledby="requirementGeneral"
              >
                <h3 id="requirementGeneral" class="dialogSectionHeading">
                  General
                </h3>
                ${this.renderTextField(
                  'Name',
                  'name',
                  'name',
                  true,
                  this.isEditing,
                  'Letters, numbers and hyphens. Must start with a letter.'
                )}
                ${this.renderDescriptionField()}
              </section>
              <section
                class="dialogSection"
                aria-labelledby="requirementExpressions"
              >
                <h3 id="requirementExpressions" class="dialogSectionHeading">
                  Expressions
                </h3>
                ${this.renderTextField(
                  'Applicability Expression',
                  'applicability_expression',
                  'applicability',
                  false,
                  false,
                  'Optional. Determines when this requirement applies.'
                )}
                ${this.renderTextField(
                  'Submittability Expression',
                  'submittability_expression',
                  'submittability',
                  true,
                  false,
                  'Determines whether this requirement is satisfied.'
                )}
                ${this.renderTextField(
                  'Override Expression',
                  'override_expression',
                  'override',
                  false,
                  false,
                  'Optional. Determines when this requirement is overridden.'
                )}
              </section>
              <section
                class="dialogSection"
                aria-labelledby="requirementAdditional"
              >
                <h3 id="requirementAdditional" class="dialogSectionHeading">
                  Additional configuration
                </h3>
                ${this.renderAllowOverrideField()}
              </section>
            </div>
          </div>

          <div class="footer" slot="footer">
            ${this.renderDialogStatus()}

            <gr-button
              link
              ?disabled=${this.saving}
              @click=${this.handleCreateCancel}
            >
              Cancel
            </gr-button>

            <gr-button
              class="action save-button"
              primary
              ?disabled=${!canSave || this.disableSaveWithoutReview}
              @click=${this.handleCreateConfirm}
            >
              ${this.isEditing ? 'Save' : 'Create'}
            </gr-button>

            <gr-button
              class="action save-for-review"
              primary
              ?hidden=${!this.showSaveForReviewButton}
              ?disabled=${!canSave}
              @click=${this.handleSaveForReview}
            >
              Save for review
            </gr-button>
          </div>
        </gr-dialog>
      </dialog>
    `;
  }

  /**
   * Explain why the Save buttons are disabled.
   *
   * Keep the message neutral when nothing has changed.
   * Only use error styling when there is an actual visible
   * validation error.
   */
  private renderDialogStatus() {
    if (this.saving) {
      return html`
        <div class="dialogStatus" role="status">
          <span>Saving...</span>
        </div>
      `;
    }

    const hasVisibleErrors = VALIDATED_FIELDS.some(field =>
      this.shouldShowFieldError(field)
    );

    if (hasVisibleErrors) {
      return html`
        <div class="dialogStatus invalid" role="status">
          <gr-icon icon="error" aria-hidden="true"></gr-icon>

          <span> Correct the validation errors before saving. </span>
        </div>
      `;
    }

    if (this.isEditing && !this.hasRequirementChanged()) {
      return html`
        <div class="dialogStatus" role="status">
          <gr-icon icon="info" aria-hidden="true"></gr-icon>

          <span>No changes to save.</span>
        </div>
      `;
    }

    if (this.hasValidationErrors()) {
      return html`
        <div class="dialogStatus" role="status">
          <span>Complete the required fields.</span>
        </div>
      `;
    }

    return nothing;
  }

  private renderTextField(
    label: string,
    field: RequirementTextField,
    id: string,
    required = false,
    disabled = false,
    helpText?: string
  ) {
    const value = this.newRequirement[field] ?? '';

    const error = this.getFieldError(field);

    const showError = this.shouldShowFieldError(field);

    return html`
      <div class="dialogField">
        <label for=${id}>
          ${label}
          ${required
            ? html`<span class="requiredMarker" aria-hidden="true">*</span>`
            : nothing}
        </label>
        <md-outlined-text-field
          id=${id}
          class="showBlueFocusBorder"
          aria-label=${label}
          placeholder=${required ? '' : 'Optional'}
          ?required=${required}
          ?disabled=${disabled || this.saving}
          .error=${showError}
          .errorText=${showError ? error : ''}
          .supportingText=${showError ? '' : helpText ?? ''}
          .value=${value}
          @input=${(e: Event) => this.handleTextFieldInput(e, field)}
          @blur=${() => this.markFieldTouched(field)}
        ></md-outlined-text-field>
      </div>
    `;
  }

  private renderDescriptionField() {
    return html`
      <div class="dialogField">
        <label for="description">Description</label>
        <textarea
          id="description"
          aria-label="Description"
          placeholder="Optional"
          ?disabled=${this.saving}
          .value=${this.newRequirement.description ?? ''}
          @input=${(e: Event) => {
            const target = e.currentTarget as HTMLTextAreaElement;

            this.newRequirement = {
              ...this.newRequirement,
              description: target.value,
            };
          }}
        ></textarea>
      </div>
    `;
  }

  private renderAllowOverrideField() {
    return html`
      <div>
        <label class="dialogCheck">
          <md-checkbox
            id="allowOverride"
            aria-label="Allow override in child projects"
            ?checked=${this.newRequirement.allow_override_in_child_projects ??
            false}
            ?disabled=${this.saving}
            @change=${(e: Event) => {
              const target = e.currentTarget as MdCheckbox;

              this.newRequirement = {
                ...this.newRequirement,
                allow_override_in_child_projects: target.checked,
              };
            }}
          ></md-checkbox>
          <span>Allow Override in Child Projects</span>
        </label>
        <div class="fieldHelp">
          Allow child projects to redefine this submit requirement.
        </div>
      </div>
    `;
  }

  /* Delete dialog */
  private renderDeleteDialog() {
    if (!this.isProjectOwner) return nothing;

    return html`
      <dialog
        id="deleteDialog"
        tabindex="-1"
        @cancel=${(e: Event) => {
          e.preventDefault();
          this.handleDeleteCancel();
        }}
      >
        <gr-dialog
          admin-layout
          .cancelLabel=${''}
          .confirmLabel=${''}
          .disableCancel=${this.saving}
          @cancel=${this.handleDeleteCancel}
        >
          <div class="header adminDeleteDialogHeader" slot="header">
            <gr-icon icon="delete" aria-hidden="true"></gr-icon>
            <div>
              <h2>Delete Submit Requirement</h2>
              <p>Confirm deletion</p>
            </div>
          </div>

          <div class="main" slot="main">
            <div class="adminDeleteContext">
              <div>Submit Requirement to delete</div>
              <strong>${this.requirementToDelete?.name}</strong>
              <div>Repository: ${this.repo}</div>
            </div>
            <div class="adminDeleteWarning">
              <gr-icon icon="warning" aria-hidden="true"></gr-icon>
              <span>${DELETE_REQUIREMENT_WARNING}</span>
            </div>
          </div>

          <div class="footer" slot="footer">
            <gr-button
              link
              ?disabled=${this.saving}
              @click=${this.handleDeleteCancel}
            >
              Cancel
            </gr-button>

            <gr-button
              class="action deleteAction"
              primary
              ?disabled=${this.disableSaveWithoutReview || this.saving}
              @click=${this.handleDeleteConfirm}
            >
              Delete submit requirement
            </gr-button>

            <gr-button
              class="action"
              primary
              link
              ?hidden=${!this.showSaveForReviewButton}
              ?disabled=${this.saving}
              @click=${this.handleDeleteForReviewConfirm}
            >
              Delete for review
            </gr-button>
          </div>
        </gr-dialog>
      </dialog>
    `;
  }

  /* Client-side filtering */
  private handleLocalFilter(e: CustomEvent<string>) {
    this.filter = e.detail;
    this.offset = 0;
  }

  private handleLocalPage(e: CustomEvent<number>) {
    this.offset = e.detail;
  }

  private getFilteredRequirements(): SubmitRequirementInfo[] {
    const requirements = this.submitRequirements ?? [];

    const terms = this.filter.trim().toLowerCase().split(/\s+/).filter(Boolean);

    if (!terms.length) {
      return requirements;
    }

    return requirements.filter(item => {
      const text = [
        item.name,
        item.description,
        item.applicability_expression,
        item.submittability_expression,
        item.override_expression,
      ]
        .filter(value => value !== undefined && value !== null)
        .join(' ')
        .toLowerCase();

      return terms.every(term => text.includes(term));
    });
  }

  // Private but used in tests.
  _paramsChanged() {
    /*
     * Preserve support for opening existing filtered URLs.
     *
     * Subsequent filtering is performed entirely in
     * JavaScript without updating the URL.
     */
    const filter = this.params?.filter ?? '';
    if (this.filter !== filter) this.offset = 0;
    this.filter = filter;
  }

  /* Load submit requirements */
  private async getSubmitRequirements() {
    const repo = this.repo;
    const requestId = ++this.listRequestId;

    this.loading = true;
    this.loadError = '';

    if (!repo) {
      this.submitRequirements = [];
      this.loading = false;
      return;
    }

    const errFn: ErrorCallback = response => {
      if (requestId === this.listRequestId && this.repo === repo) {
        if (response?.status === 405) {
          this.loadError =
            'Loading submit requirements is disabled on this Gerrit server.';
        } else {
          this.loadError = LOAD_ERROR;
          firePageError(response);
        }
      }
    };

    try {
      const requirements = await this.restApiService.getRepoSubmitRequirements(
        repo,
        errFn
      );

      if (requestId !== this.listRequestId || this.repo !== repo) {
        return;
      }

      /*
       * Retain the complete list. Filtering is handled
       * separately by getFilteredRequirements().
       */
      this.submitRequirements = requirements ?? [];

      if (!requirements) {
        this.loadError ||= LOAD_ERROR;
      }
    } catch {
      if (requestId === this.listRequestId && this.repo === repo) {
        this.loadError ||= LOAD_ERROR;
        this.submitRequirements = [];
      }
    } finally {
      if (requestId === this.listRequestId && this.repo === repo) {
        this.loading = false;
      }
    }
  }

  /* Project permissions */
  private async checkProjectOwner() {
    const repo = this.repo;
    const requestId = ++this.accessRequestId;

    this.isProjectOwner = false;
    this.disableSaveWithoutReview = true;
    this.showSaveForReviewButton = false;

    if (!repo) return;

    try {
      const access = await this.restApiService.getRepoAccessRights(repo);

      if (requestId !== this.accessRequestId || this.repo !== repo) {
        return;
      }

      this.isProjectOwner = !!access?.is_owner;

      this.disableSaveWithoutReview =
        access?.require_change_for_config_update ?? false;

      this.showSaveForReviewButton = !!access;
    } catch (e) {
      if (requestId !== this.accessRequestId || this.repo !== repo) {
        return;
      }

      console.error('Failed to check project owner status:', e);

      this.isProjectOwner = false;
      this.disableSaveWithoutReview = true;
      this.showSaveForReviewButton = false;
    }
  }

  /* Submit requirement templates */
  private async fetchTemplates() {
    const repo = this.repo;
    const requestId = ++this.templateRequestId;

    this.submitRequirementTemplates = [];

    if (!repo) return;

    const errFn: ErrorCallback = response => {
      // Templates are optional; a disabled template endpoint must not
      // replace the submit requirements page with a global error.
      if (
        requestId === this.templateRequestId &&
        this.repo === repo &&
        response?.status !== 405
      ) {
        firePageError(response);
      }
    };

    try {
      const templates =
        await this.restApiService.getRepoSubmitRequirementTemplates(
          repo,
          errFn
        );

      if (requestId !== this.templateRequestId || this.repo !== repo) {
        return;
      }

      this.submitRequirementTemplates = templates ?? [];
    } catch (e) {
      if (requestId !== this.templateRequestId || this.repo !== repo) {
        return;
      }

      console.error('Failed to fetch submit requirement templates:', e);

      this.submitRequirementTemplates = [];
    }
  }

  private handleCreateFromTemplateClick() {
    if (
      !this.isProjectOwner ||
      this.saving ||
      this.loadError ||
      !this.submitRequirementTemplates?.length
    ) {
      return;
    }

    assertIsDefined(this.templateDialog, 'templateDialog');

    this.templateDialog.show();
  }

  private handleSelectFromTemplateClick() {
    if (this.saving) return;

    assertIsDefined(this.templateDialog, 'templateDialog');

    this.createDialog?.close();
    this.templateDialog.show();
  }

  private handleTemplateSelected(template: SubmitRequirementInfo) {
    if (!this.isProjectOwner || this.saving || this.loadError) return;

    this.isEditing = false;
    this.requirementToEdit = undefined;
    this.touchedFields = new Set();

    this.newRequirement = this.createRequirementInput(template);

    assertIsDefined(this.createDialog, 'createDialog');

    this.createDialog.showModal();
    this.createDialog
      .querySelector<HTMLElement>('md-outlined-text-field:not([disabled])')
      ?.focus();
  }

  /* Create and edit requirements */
  private getEmptyRequirement(): SubmitRequirementInput {
    return {
      name: '',
      description: '',
      applicability_expression: '',
      submittability_expression: '',
      override_expression: '',
      allow_override_in_child_projects: false,
    };
  }

  private createRequirementInput(
    requirement: SubmitRequirementInfo
  ): SubmitRequirementInput {
    return {
      name: requirement.name,
      description: requirement.description ?? '',
      applicability_expression: requirement.applicability_expression ?? '',
      submittability_expression: requirement.submittability_expression ?? '',
      override_expression: requirement.override_expression ?? '',
      allow_override_in_child_projects:
        requirement.allow_override_in_child_projects ?? false,
    };
  }

  private handleCreateClick() {
    if (!this.isProjectOwner || this.saving || this.loadError) return;

    this.isEditing = false;
    this.requirementToEdit = undefined;

    this.newRequirement = this.getEmptyRequirement();

    assertIsDefined(this.createDialog, 'createDialog');

    this.createDialog.showModal();
    this.createDialog
      .querySelector<HTMLElement>('md-outlined-text-field:not([disabled])')
      ?.focus();
    // Opening the dialog can blur a previously focused field. Reset after
    // focus is established so the new editor starts with untouched fields.
    this.touchedFields = new Set();
  }

  private handleEditClick(requirement: SubmitRequirementInfo) {
    if (!this.isProjectOwner || this.saving) return;

    this.isEditing = true;
    this.requirementToEdit = requirement;

    this.newRequirement = this.createRequirementInput(requirement);

    assertIsDefined(this.createDialog, 'createDialog');

    this.createDialog.showModal();
    this.createDialog
      .querySelector<HTMLElement>('md-outlined-text-field:not([disabled])')
      ?.focus();
    // Opening the dialog can blur a previously focused field. Reset after
    // focus is established so the new editor starts with untouched fields.
    this.touchedFields = new Set();
  }

  private handleCreateCancel() {
    if (this.saving) return;

    this.closeRequirementEditor();
  }

  private closeRequirementEditor() {
    this.createDialog?.close();

    this.newRequirement = this.getEmptyRequirement();
    this.requirementToEdit = undefined;
    this.isEditing = false;
    this.touchedFields = new Set();
  }

  /* Unsaved changes */
  /**
   * Normalise optional properties before comparison.
   *
   * Gerrit may return undefined for an optional expression,
   * whereas the editing dialog represents it as an empty
   * string.
   *
   * These should not be considered different configurations.
   */
  private normaliseRequirement(input: SubmitRequirementInput) {
    return {
      name: input.name?.trim() ?? '',
      description: input.description ?? '',
      applicability_expression: input.applicability_expression?.trim() ?? '',
      submittability_expression: input.submittability_expression?.trim() ?? '',
      override_expression: input.override_expression?.trim() ?? '',
      allow_override_in_child_projects:
        input.allow_override_in_child_projects ?? false,
    };
  }

  /**
   * Compare the current configuration against the original.
   *
   * For creation, compare against an empty requirement.
   * This also allows populated templates to be saved without
   * requiring an additional manual modification.
   */
  private hasRequirementChanged(): boolean {
    const original =
      this.isEditing && this.requirementToEdit
        ? this.createRequirementInput(this.requirementToEdit)
        : this.getEmptyRequirement();

    return (
      JSON.stringify(this.normaliseRequirement(this.newRequirement)) !==
      JSON.stringify(this.normaliseRequirement(original))
    );
  }

  /* Field interaction */
  private markFieldTouched(field: RequirementTextField) {
    if (!this.createDialog?.open || this.touchedFields.has(field)) return;

    this.touchedFields = new Set([...this.touchedFields, field]);
  }

  private handleTextFieldInput(e: Event, field: RequirementTextField) {
    const target = e.currentTarget as MdOutlinedTextField;

    this.markFieldTouched(field);

    this.newRequirement = {
      ...this.newRequirement,
      [field]: target.value,
    };
  }

  /* Submit requirement validation */
  /**
   * Gerrit submit requirement names must start with a letter
   * and may contain letters, numbers and hyphens.
   */
  private validateRequirementName(name?: string): string {
    const value = name?.trim() ?? '';

    if (!value) {
      return 'A submit requirement name is required.';
    }

    if (!REQUIREMENT_NAME_PATTERN.test(value)) {
      return (
        'The name must start with a letter and contain ' +
        'only letters, numbers and hyphens.'
      );
    }

    return '';
  }

  /**
   * Perform basic client-side expression validation.
   *
   * This is deliberately not a complete implementation of
   * Gerrit's query parser.
   *
   * Validate common structural errors without restricting
   * available predicates, plugin operators or Java regular
   * expression syntax.
   *
   * Supported quoting:
   *
   *   file:"some expression"
   *   file:{some expression}
   *
   * Expressions copied from project.config may contain an
   * extra level of escaping, for example:
   *
   *   file:\"some expression\"
   *
   * Such escaped surrounding quotes should not be entered
   * directly into the REST API editing dialog.
   */
  private validateExpression(expression?: string, required = false): string {
    const value = expression?.trim() ?? '';

    if (!value) {
      return required ? 'This expression is required.' : '';
    }

    /*
     * Track whether the parser is currently inside a
     * double-quoted value or a curly-brace-quoted value.
     */
    let quote: '"' | '}' | undefined;

    let parentheses = 0;

    /*
     * Keep a representation of the syntax outside quoted
     * values for additional Boolean expression checks.
     */
    let outside = '';

    for (let i = 0; i < value.length; i++) {
      const char = value[i];
      const next = value[i + 1];

      /*
       * Inside quoted values, special characters may be
       * part of a regular expression or literal string.
       *
       * Do not count parentheses inside those values as
       * Boolean grouping parentheses.
       */
      if (quote) {
        if (char === '\\') {
          if (next === undefined) {
            return 'Incomplete escape sequence.';
          }

          /*
           * Escaped characters inside quoted values are
           * supported by Gerrit's query grammar.
           */
          i++;
          continue;
        }

        /*
         * Gerrit's curly-brace quoting requires nested
         * opening braces to be escaped.
         */
        if (quote === '}' && char === '{') {
          return (
            'Nested curly braces must be escaped ' +
            'inside a curly-brace-quoted value.'
          );
        }

        if (char === quote) {
          quote = undefined;
        }

        continue;
      }

      /*
       * Catch expressions copied directly from
       * project.config or from an escaped JSON string.
       *
       * This check only applies outside quoted values.
       * Legitimate escaped quotes inside a quoted value
       * remain supported.
       */
      if (char === '\\' && next === '"') {
        return (
          'Remove the backslashes before the surrounding ' +
          'quotation marks. Enter the raw expression instead.'
        );
      }

      /* Start of a double-quoted value. */

      if (char === '"') {
        quote = '"';
        outside += 'VALUE';
        continue;
      }

      /* Start of a curly-brace-quoted value. */

      if (char === '{') {
        quote = '}';
        outside += 'VALUE';
        continue;
      }

      if (char === '}') {
        return 'Unexpected closing curly brace.';
      }

      /* Boolean expression grouping. */

      if (char === '(') {
        parentheses++;
      } else if (char === ')') {
        parentheses--;

        if (parentheses < 0) {
          return 'Unexpected closing parenthesis.';
        }
      }

      outside += char;
    }

    if (quote === '"') {
      return 'Missing closing quotation mark.';
    }

    if (quote === '}') {
      return 'Missing closing curly brace.';
    }

    if (parentheses > 0) {
      return 'Missing closing parenthesis.';
    }

    /*
     * The quoted values have been replaced with placeholders.
     * This prevents literal text inside an expression from
     * being mistaken for Boolean query syntax.
     */
    const syntax = outside.trim();

    /* Empty expression group, for example (). */

    if (/\(\s*\)/.test(syntax)) {
      return 'Empty expression group.';
    }

    /*
     * AND and OR require a preceding expression.
     *
     * Gerrit's grammar recognises uppercase and lowercase
     * Boolean operators.
     */
    if (/(?:^|\()\s*(?:AND|and|OR|or)(?=\s|[()]|$)/.test(syntax)) {
      return 'A Boolean operator is missing its preceding expression.';
    }

    /*
     * Catch incomplete expressions such as:
     *
     *   is:merge AND
     *   is:merge OR
     *   (is:merge AND)
     *   NOT
     */
    if (/(?:^|[\s(])(?:AND|and|OR|or|NOT|not)\s*(?:$|\))/.test(syntax)) {
      return 'Incomplete Boolean expression.';
    }

    /*
     * Catch consecutive binary operators, for example:
     *
     *   is:merge AND OR branch:master
     *
     * NOT after AND or OR is allowed.
     */
    if (
      /(?:^|[\s(])(?:AND|and|OR|or)\s+(?:AND|and|OR|or)(?=\s|[()]|$)/.test(
        syntax
      )
    ) {
      return 'Unexpected consecutive Boolean operators.';
    }

    /*
     * Catch operators without values, for example:
     *
     *   branch:
     *   label:
     *   (file:)
     */
    if (/(?:^|[\s(])-?[a-z_]+(?:-[a-z_]+)*:\s*(?:$|\))/.test(syntax)) {
      return 'An expression operator is missing its value.';
    }

    /*
     * Catch an incomplete negation without an expression.
     */
    if (/(?:^|[\s(])-\s*(?:$|\))/.test(syntax)) {
      return 'Negation is missing an expression.';
    }

    return '';
  }

  /**
   * Return the validation error for a specific editor field.
   */
  private getFieldError(field: RequirementTextField): string {
    switch (field) {
      case 'name':
        return this.validateRequirementName(this.newRequirement.name);

      case 'applicability_expression':
        return this.validateExpression(
          this.newRequirement.applicability_expression
        );

      case 'submittability_expression':
        return this.validateExpression(
          this.newRequirement.submittability_expression,
          true
        );

      case 'override_expression':
        return this.validateExpression(this.newRequirement.override_expression);
    }
  }

  private hasValidationErrors(): boolean {
    return VALIDATED_FIELDS.some(field => !!this.getFieldError(field));
  }

  /**
   * Do not immediately display errors for empty required
   * fields when opening a new creation dialog.
   *
   * Validation still prevents saving until all required
   * fields are valid.
   */
  private shouldShowFieldError(field: RequirementTextField): boolean {
    if (!this.getFieldError(field)) return false;

    const value = this.newRequirement[field] ?? '';

    return this.isEditing || !!value.trim() || this.touchedFields.has(field);
  }

  /**
   * Both Save and Save for review use the same conditions.
   *
   * Invalid or unchanged requirements must not be submitted,
   * even if an event handler is called directly.
   */
  private canSaveRequirement(): boolean {
    return (
      this.isProjectOwner &&
      !this.saving &&
      this.hasRequirementChanged() &&
      !this.hasValidationErrors()
    );
  }

  private getRequirementInput(): SubmitRequirementInput {
    /*
     * Only normalise leading/trailing whitespace.
     *
     * Never automatically remove backslashes or modify the
     * contents of quoted expressions.
     */
    return {
      ...this.newRequirement,
      name: this.newRequirement.name?.trim(),
      applicability_expression:
        this.newRequirement.applicability_expression?.trim() ?? '',
      submittability_expression:
        this.newRequirement.submittability_expression?.trim() ?? '',
      override_expression:
        this.newRequirement.override_expression?.trim() ?? '',
    };
  }

  /* Save directly */
  private async handleCreateConfirm() {
    if (
      !this.repo ||
      !this.canSaveRequirement() ||
      this.disableSaveWithoutReview
    ) {
      return;
    }

    const repo = this.repo;
    const input = this.getRequirementInput();

    this.saving = true;

    let failed = false;

    const errFn: ErrorCallback = response => {
      failed = true;

      if (this.repo === repo) {
        firePageError(response);
      }
    };

    try {
      const requirement =
        this.isEditing && this.requirementToEdit
          ? await this.restApiService.updateSubmitRequirement(
              repo,
              this.requirementToEdit.name,
              input,
              errFn
            )
          : await this.restApiService.createSubmitRequirement(
              repo,
              input,
              errFn
            );

      /*
       * Do not explicitly close the editor if saving fails.
       * Preserve the current input so the user can retry.
       */
      if (failed || !requirement || this.repo !== repo) {
        return;
      }

      this.closeRequirementEditor();

      await this.getSubmitRequirements();
    } catch {
      if (!failed && this.repo === repo) {
        fireError(this, 'Unable to save submit requirement.');
      }
    } finally {
      this.saving = false;
    }
  }

  /* Save for review */
  private async handleSaveForReview() {
    if (
      !this.repo ||
      !this.canSaveRequirement() ||
      !this.showSaveForReviewButton
    ) {
      return;
    }

    const repo = this.repo;
    const requirement = this.getRequirementInput();

    const input: BatchSubmitRequirementInput =
      this.isEditing && this.requirementToEdit
        ? {
            update: {
              [this.requirementToEdit.name]: requirement,
            },
          }
        : {
            create: [requirement],
          };

    this.saving = true;

    let failed = false;

    const errFn: ErrorCallback = response => {
      failed = true;

      if (this.repo === repo) {
        firePageError(response);
      }
    };

    try {
      const change =
        await this.restApiService.saveRepoSubmitRequirementsForReview(
          repo,
          input,
          errFn
        );

      if (failed || !change || this.repo !== repo) {
        return;
      }

      this.closeRequirementEditor();

      this.getNavigation().setUrl(createChangeUrl({change}));
    } catch {
      if (!failed && this.repo === repo) {
        fireError(this, 'Unable to save submit requirement for review.');
      }
    } finally {
      this.saving = false;
    }
  }

  private handleDeleteClick(requirement: SubmitRequirementInfo) {
    if (!this.isProjectOwner || this.saving) return;

    this.requirementToDelete = requirement;

    assertIsDefined(this.deleteDialog, 'deleteDialog');

    this.deleteDialog.showModal();
  }

  private handleDeleteCancel() {
    if (this.saving) return;

    this.closeDeleteDialog();
  }

  private closeDeleteDialog() {
    this.deleteDialog?.close();

    this.requirementToDelete = undefined;
  }

  /* Delete directly */
  private async handleDeleteConfirm() {
    if (
      !this.repo ||
      !this.requirementToDelete ||
      !this.isProjectOwner ||
      this.disableSaveWithoutReview ||
      this.saving
    ) {
      return;
    }

    const repo = this.repo;
    const name = this.requirementToDelete.name;

    this.saving = true;

    let failed = false;

    const errFn: ErrorCallback = response => {
      failed = true;

      if (this.repo === repo) {
        firePageError(response);
      }
    };

    try {
      const response = await this.restApiService.deleteSubmitRequirement(
        repo,
        name,
        errFn
      );

      if (failed || !response.ok || this.repo !== repo) {
        return;
      }

      this.closeDeleteDialog();

      await this.getSubmitRequirements();
    } catch {
      if (!failed && this.repo === repo) {
        fireError(this, 'Unable to delete submit requirement.');
      }
    } finally {
      this.saving = false;
    }
  }

  /* Delete for review */
  private async handleDeleteForReviewConfirm() {
    if (
      !this.repo ||
      !this.requirementToDelete ||
      !this.isProjectOwner ||
      !this.showSaveForReviewButton ||
      this.saving
    ) {
      return;
    }

    const repo = this.repo;

    const input: BatchSubmitRequirementInput = {
      delete: [this.requirementToDelete.name],
    };

    this.saving = true;

    let failed = false;

    const errFn: ErrorCallback = response => {
      failed = true;

      if (this.repo === repo) {
        firePageError(response);
      }
    };

    try {
      const change =
        await this.restApiService.saveRepoSubmitRequirementsForReview(
          repo,
          input,
          errFn
        );

      if (failed || !change || this.repo !== repo) {
        return;
      }

      this.closeDeleteDialog();

      this.getNavigation().setUrl(createChangeUrl({change}));
    } catch {
      if (!failed && this.repo === repo) {
        fireError(this, 'Unable to delete submit requirement for review.');
      }
    } finally {
      this.saving = false;
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gr-repo-submit-requirements': GrRepoSubmitRequirements;
  }
}
