/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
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
import {grFormStyles} from '../../../styles/gr-form-styles';
import {materialStyles} from '../../../styles/gr-material-styles';
import {modalStyles} from '../../../styles/gr-modal-styles';
import {css, html, LitElement, nothing, PropertyValues} from 'lit';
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

const LOAD_ERROR = 'Unable to load submit requirements.';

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
      grFormStyles,
      modalStyles,
      css`
        :host {
          --requirement-inline-padding: 12px;
          --repo-list-inline-padding: var(--requirement-inline-padding);

          --requirement-surface: var(--background-color-primary);
          --requirement-divider: var(--border-color);
          --requirement-accent: var(--link-color);
          --requirement-error-color: var(--error-text-color, #b3261e);

          --requirement-subtle-surface: color-mix(
            in srgb,
            var(--requirement-surface) 94%,
            var(--primary-text-color)
          );

          --requirement-shadow: 0 1px 3px
            color-mix(in srgb, var(--primary-text-color) 12%, transparent);

          box-sizing: border-box;
          display: block;
          max-width: 100%;
          min-width: 0;
          padding: 0 var(--requirement-inline-padding) 16px;
        }

        gr-list-view[data-no-actions] {
          --list-create-container-display: none;
        }

        /* Page heading */

        .pageHeading {
          align-items: start;
          display: var(--admin-detail-heading-display, grid);
          gap: 4px 10px;
          grid-template-columns: auto minmax(0, 1fr);
          min-width: 0;
        }

        .pageHeading > gr-icon {
          --gr-icon-size: 24px;

          color: var(--primary-text-color);
          grid-column: 1;
          grid-row: 1;
          margin-block-start: 3px;
        }

        .pageHeading h1,
        .pageHeading p {
          grid-column: 2;
          margin: 0;
          min-width: 0;
        }

        .pageHeading h1 {
          color: var(--primary-text-color);
          font-size: 24px;
          font-weight: var(--font-weight-bold, 700);
          grid-row: 1;
          line-height: 32px;
          overflow-wrap: anywhere;
        }

        .pageHeading p {
          color: var(--deemphasized-text-color);
          font-size: 13px;
          grid-row: 2;
          line-height: 18px;
        }

        /* Configuration list */

        .configList {
          display: flex;
          flex-direction: column;
          gap: 12px;
          min-width: 0;
        }

        .configCard {
          background-color: var(--requirement-surface);
          border: 1px solid var(--requirement-divider);
          border-radius: 12px;
          box-shadow: var(--requirement-shadow);
          box-sizing: border-box;
          display: grid;
          gap: 12px;
          grid-template-areas:
            'heading'
            'body'
            'actions';
          grid-template-columns: minmax(0, 1fr);
          max-width: 100%;
          min-width: 0;
          padding: 14px;
        }

        .configCard:not([data-editable]) {
          grid-template-areas:
            'heading'
            'body';
        }

        /* Card heading */

        .cardHeading {
          grid-area: heading;
          min-width: 0;
        }

        .cardHeading h2 {
          color: var(--primary-text-color);
          font-size: 16px;
          font-weight: var(--font-weight-medium);
          line-height: 24px;
          margin: 0;
          overflow-wrap: anywhere;
          white-space: normal;
        }

        .cardDescription {
          color: var(--deemphasized-text-color);
          font-size: 13px;
          line-height: 20px;
          margin: 4px 0 0;
          overflow-wrap: anywhere;
          white-space: pre-wrap;
        }

        /* Card content */

        .cardBody {
          border-block-start: 1px solid var(--requirement-divider);
          grid-area: body;
          min-width: 0;
          padding-block-start: 12px;
        }

        /* Edit and Delete buttons */

        .cardActions {
          align-items: center;
          border-block-start: 1px solid var(--requirement-divider);
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          grid-area: actions;
          justify-content: flex-end;
          min-width: 0;
          padding-block-start: 12px;
        }

        .cardActions gr-button {
          --gr-button-padding: 6px 12px;
          --gr-button-text-color: var(--primary-text-color);

          align-items: center;
          background-color: var(--requirement-surface);
          border: 1px solid var(--requirement-divider);
          border-radius: 7px;
          box-sizing: border-box;
          display: inline-flex;
          flex: 0 0 auto;
          font-size: 12px;
          justify-content: center;
          margin: 0;
          min-width: 52px;
        }

        .cardActions .deleteBtn {
          --gr-button-text-color: var(--requirement-error-color);

          min-width: 64px;
        }

        /* Submit requirement expressions */

        .requirementExpressions {
          display: grid;
          gap: 16px;
          grid-template-columns: minmax(0, 1fr);
          min-width: 0;
        }

        .expressionField {
          display: flex;
          flex-direction: column;
          gap: 6px;
          min-width: 0;
        }

        .expressionHeading {
          align-items: center;
          display: flex;
          gap: 8px;
          justify-content: space-between;
          min-height: 24px;
          min-width: 0;
        }

        .fieldLabel {
          color: var(--deemphasized-text-color);
          font-size: 12px;
          font-weight: var(--font-weight-medium);
          line-height: 18px;
          min-width: 0;
          overflow-wrap: anywhere;
        }

        .expressionCopy {
          align-items: center;
          display: inline-flex;
          flex: 0 0 auto;
          justify-content: center;
        }

        .expressionValue {
          background-color: var(--requirement-subtle-surface);
          border: 1px solid var(--requirement-divider);
          border-radius: 6px;
          box-sizing: border-box;
          color: var(--primary-text-color);
          display: block;
          font-family: var(--monospace-font-family, monospace);
          font-size: 12px;
          line-height: 20px;
          margin: 0;
          max-width: 100%;
          min-width: 0;
          overflow-wrap: anywhere;
          padding: 10px 12px;
          text-align: start;
          white-space: pre-wrap;
          width: 100%;
          word-break: normal;
        }

        .expressionValue.placeholder {
          color: var(--deemphasized-text-color);
          font-family: var(--font-family);
          white-space: normal;
        }

        /* Allow override */

        .overrideSetting {
          align-items: center;
          display: flex;
          flex-wrap: wrap;
          gap: 8px 16px;
          margin-block-start: 16px;
          min-width: 0;
        }

        .booleanValue {
          align-items: center;
          color: var(--primary-text-color);
          display: inline-flex;
          font-size: 13px;
          gap: 7px;
          line-height: 20px;
          white-space: nowrap;
        }

        .booleanValue::before {
          background-color: var(--deemphasized-text-color);
          border-radius: 50%;
          content: '';
          flex: 0 0 auto;
          height: 7px;
          width: 7px;
        }

        .booleanValue.enabled::before {
          background-color: #318653;
        }

        /* Loading and empty states */

        .listMessage {
          align-items: center;
          background-color: var(--requirement-surface);
          border: 1px solid var(--requirement-divider);
          border-radius: 12px;
          color: var(--deemphasized-text-color);
          display: flex;
          flex-direction: column;
          gap: 12px;
          padding: 32px 16px;
          text-align: center;
        }

        .listMessage gr-icon {
          --gr-icon-size: 28px;
        }

        .listMessage p {
          margin: 0;
          overflow-wrap: anywhere;
        }

        /* Create from template */

        .templateButton {
          --gr-button-text-color: var(--primary-text-color);
          --gr-button-padding: 10px 16px;

          background-color: var(--requirement-surface);
          border: 1px solid var(--requirement-divider);
          border-radius: 9px;
          box-sizing: border-box;
          display: inline-flex;
          font-size: 13px;
          white-space: nowrap;
        }

        .template-action-row {
          display: flex;
          justify-content: flex-end;
          margin-block-end: var(--spacing-l);
        }

        .select-from-template {
          --gr-button-text-color: var(--requirement-accent);
        }

        /* Create and Edit dialogs */

        gr-dialog {
          box-sizing: border-box;
          max-width: calc(100vw - 32px);
          width: 36em;
        }

        gr-dialog .main {
          max-height: 70vh;
          overflow-y: auto;
        }

        gr-dialog .footer {
          align-items: center;
          display: flex;
          flex-wrap: wrap;
          gap: var(--spacing-s);
          justify-content: flex-end;
          width: 100%;
        }

        div.title-flex,
        div.value-flex {
          display: flex;
          flex-direction: column;
          justify-content: center;
          min-width: 0;
        }

        div.gr-form-styles section {
          align-items: start;
          margin: var(--spacing-m) 0;
        }

        div.gr-form-styles span.title {
          color: var(--primary-text-color);
          width: 13em;
        }

        .value-flex {
          flex: 1;
        }

        .value-flex .value {
          min-width: 0;
        }

        md-outlined-text-field {
          --md-outlined-text-field-error-outline-color: var(
            --requirement-error-color
          );

          --md-outlined-text-field-error-focus-outline-color: var(
            --requirement-error-color
          );

          --md-outlined-text-field-error-hover-outline-color: var(
            --requirement-error-color
          );

          --md-outlined-text-field-error-supporting-text-color: var(
            --requirement-error-color
          );

          max-width: 25em;
          width: 100%;
        }

        md-checkbox {
          --md-checkbox-container-size: 15px;
          --md-checkbox-icon-size: 15px;
        }

        textarea {
          background-color: var(--view-background-color);
          border: 1px solid var(--border-color);
          border-radius: 6px;
          box-sizing: border-box;
          color: var(--primary-text-color);
          font-family: var(--font-family);
          line-height: 20px;
          max-width: 100%;
          min-height: 100px;
          padding: 8px;
          resize: vertical;
          width: 100%;
        }

        textarea:focus {
          border-color: var(--input-focus-border-color);
          outline: 1px solid var(--input-focus-border-color);
        }

        textarea::placeholder {
          color: var(--deemphasized-text-color);
        }

        .fieldHelp {
          color: var(--deemphasized-text-color);
          font-size: 12px;
          line-height: 18px;
          margin-block-start: 6px;
          overflow-wrap: anywhere;
        }

        /* Dialog validation status */

        .dialogStatus {
          align-items: flex-start;
          color: var(--deemphasized-text-color);
          display: flex;
          flex: 1 1 100%;
          font-size: 12px;
          gap: 6px;
          line-height: 18px;
          min-width: 0;
          overflow-wrap: anywhere;
        }

        .dialogStatus gr-icon {
          --gr-icon-size: 16px;

          color: inherit;
          flex-shrink: 0;
          margin-block-start: 1px;
        }

        .dialogStatus.invalid {
          color: var(--requirement-error-color);
        }

        .dialogStatus span {
          min-width: 0;
          overflow-wrap: anywhere;
        }

        .dialogStatus[hidden] {
          display: none;
        }

        /* Mobile layout */

        @media screen and (max-width: 53em) {
          :host .expressionField[data-empty] {
            display: none;
          }

          :host .expressionValue {
            padding: 8px 10px;
          }

          :host .requirementExpressions {
            gap: 12px;
          }

          :host .overrideSetting {
            border-block-start: 1px solid var(--requirement-divider);
            margin-block-start: 12px;
            padding-block-start: 12px;
          }

          :host .templateButton {
            --gr-button-padding: 8px 12px;

            font-size: 12px;
          }

          :host div.gr-form-styles section {
            align-items: stretch;
            display: flex;
            flex-direction: column;
            gap: 6px;
          }

          :host div.gr-form-styles span.title {
            width: auto;
          }

          :host md-outlined-text-field {
            max-width: none;
          }

          :host .template-action-row {
            justify-content: flex-start;
          }
        }

        /* Narrow mobile layout */

        @media screen and (max-width: 24em) {
          :host {
            --requirement-inline-padding: 8px;
          }

          :host .configCard {
            padding: 12px;
          }

          :host .pageHeading h1 {
            font-size: 22px;
            line-height: 30px;
          }

          :host .templateButton {
            --gr-button-padding: 8px 10px;

            font-size: 11px;
          }
        }

        /* Desktop layout */

        @media screen and (width > 53em) {
          :host {
            --requirement-inline-padding: 28px;

            padding: 32px var(--requirement-inline-padding) 24px;
          }

          :host .pageHeading {
            column-gap: var(--spacing-m);
          }

          :host .pageHeading > gr-icon {
            --gr-icon-size: 28px;
          }

          :host .pageHeading h1 {
            font-size: 26px;
            line-height: 34px;
          }

          :host .pageHeading p {
            font-size: 14px;
            line-height: 20px;
          }

          :host .configList {
            gap: 0;
          }

          :host .configCard {
            align-items: start;
            border: none;
            border-block-end: 1px solid var(--requirement-divider);
            border-radius: 0;
            box-shadow: none;
            gap: 16px;
            grid-template-areas:
              'heading actions'
              'body body';
            grid-template-columns: minmax(0, 1fr) auto;
            padding: 20px;
          }

          :host .configCard:not([data-editable]) {
            grid-template-areas:
              'heading heading'
              'body body';
          }

          :host .configCard:last-child {
            border-block-end: none;
          }

          :host .cardActions {
            border: none;
            padding: 0;
          }

          :host .requirementExpressions {
            align-items: start;
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }

          :host .listMessage {
            border: none;
            border-radius: 0;
          }
        }

        /* Compact desktop layout */

        @media screen and (53em < width <= 70em) {
          :host {
            --requirement-inline-padding: 16px;
          }

          :host .pageHeading h1 {
            font-size: 24px;
          }

          :host .configCard {
            padding: 16px;
          }

          :host .requirementExpressions {
            grid-template-columns: minmax(0, 1fr);
          }

          :host .templateButton {
            --gr-button-padding: 8px 12px;

            font-size: 12px;
          }
        }
      `,
    ];
  }

  override render() {
    const canCreate = this.isProjectOwner && !this.loadError;
    const requirements = this.getFilteredRequirements();

    return html`
      <gr-list-view
        modern-layout
        local-filter
        ?data-no-actions=${!canCreate}
        .createNew=${canCreate}
        .createNewText=${'Create Requirement'}
        .createNewIcon=${'add'}
        .filterPlaceholder=${'Filter submit requirements'}
        .filter=${this.filter}
        .items=${requirements}
        .loading=${this.loading}
        @local-filter-changed=${this.handleLocalFilter}
        @create-clicked=${this.handleCreateClick}
        @create-from-template-clicked=${this.handleCreateFromTemplateClick}
      >
        <slot name="admin-heading" slot="mobile-heading"></slot>
        <slot name="admin-tabs" slot="after-heading"></slot>
        ${this.renderHeading()} ${this.renderTemplateButton()}
        ${this.renderRequirementList(requirements)}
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
      <article
        class="configCard"
        aria-label=${item.name}
        ?data-editable=${this.isProjectOwner}
      >
        <header class="cardHeading">
          <h2 class="name">${item.name}</h2>

          ${item.description
            ? html`<p class="cardDescription desc">${item.description}</p>`
            : nothing}
        </header>

        <div class="cardBody">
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

        ${this.isProjectOwner ? this.renderCardActions(item) : nothing}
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
          Edit
        </gr-button>

        <gr-button
          class="deleteBtn"
          link
          aria-label="Delete ${item.name}"
          ?disabled=${this.saving}
          @click=${() => this.handleDeleteClick(item)}
        >
          Delete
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
      <span class="booleanValue ${check ? 'enabled' : ''}">
        ${check ? 'Yes' : 'No'}
      </span>
    `;
  }

  /* Client-side filtering */

  private handleLocalFilter(e: CustomEvent<string>) {
    this.filter = e.detail;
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
  }

  override updated(changedProperties: PropertyValues) {
    if (changedProperties.has('repo')) {
      void this.getSubmitRequirements();
      void this.checkProjectOwner();
      void this.fetchTemplates();
    }
  }

  // Private but used in tests.
  _paramsChanged() {
    /*
     * Preserve support for opening existing filtered URLs.
     *
     * Subsequent filtering is performed entirely in
     * JavaScript without updating the URL.
     */
    this.filter = this.params?.filter ?? '';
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
    this.touchedFields = new Set();

    this.newRequirement = this.getEmptyRequirement();

    assertIsDefined(this.createDialog, 'createDialog');

    this.createDialog.showModal();
  }

  private handleEditClick(requirement: SubmitRequirementInfo) {
    if (!this.isProjectOwner || this.saving) return;

    this.isEditing = true;
    this.requirementToEdit = requirement;
    this.touchedFields = new Set();

    this.newRequirement = this.createRequirementInput(requirement);

    assertIsDefined(this.createDialog, 'createDialog');

    this.createDialog.showModal();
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
    if (this.touchedFields.has(field)) return;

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

  /* Create and Edit dialog */

  private renderCreateDialog() {
    if (!this.isProjectOwner) return nothing;

    const canSave = this.canSaveRequirement();

    return html`
      <dialog
        id="createDialog"
        tabindex="-1"
        @cancel=${(e: Event) => {
          e.preventDefault();
          this.handleCreateCancel();
        }}
      >
        <gr-dialog .cancelLabel=${''} .confirmLabel=${''}>
          <div class="header" slot="header">
            ${this.isEditing ? 'Edit' : 'Create'} Submit Requirement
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

            <div class="gr-form-styles">
              <div id="form">
                ${this.renderTextField(
                  'Name',
                  'name',
                  'name',
                  true,
                  this.isEditing,
                  'Letters, numbers and hyphens. Must start with a letter.'
                )}
                ${this.renderDescriptionField()}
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
                ${this.renderAllowOverrideField()}
              </div>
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
              link
              primary
              ?disabled=${!canSave || this.disableSaveWithoutReview}
              @click=${this.handleCreateConfirm}
            >
              ${this.isEditing ? 'Save' : 'Create'}
            </gr-button>

            <gr-button
              class="action save-for-review"
              primary
              link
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
      <section>
        <div class="title-flex">
          <span class="title">${label}</span>
        </div>

        <div class="value-flex">
          <span class="value">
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
          </span>
        </div>
      </section>
    `;
  }

  private renderDescriptionField() {
    return html`
      <section>
        <div class="title-flex">
          <span class="title">Description</span>
        </div>

        <div class="value-flex">
          <span class="value">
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
          </span>
        </div>
      </section>
    `;
  }

  private renderAllowOverrideField() {
    return html`
      <section>
        <div class="title-flex">
          <span class="title"> Allow Override in Child Projects </span>
        </div>

        <div class="value-flex">
          <span class="value">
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

            <div class="fieldHelp">
              Allow child projects to redefine this submit requirement.
            </div>
          </span>
        </div>
      </section>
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
        <gr-dialog .cancelLabel=${''} .confirmLabel=${''}>
          <div class="header" slot="header">Delete Submit Requirement</div>

          <div class="main" slot="main">
            Are you sure you want to delete the submit requirement
            "${this.requirementToDelete?.name}"?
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
              class="action"
              link
              ?disabled=${this.disableSaveWithoutReview || this.saving}
              @click=${this.handleDeleteConfirm}
            >
              Delete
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
