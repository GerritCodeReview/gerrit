/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '@material/web/chips/filter-chip';
import {type MdFilterChip} from '@material/web/chips/filter-chip';
import {
  repoLabelsLegacyStyles,
  repoLabelsStyles,
} from './gr-repo-labels-styles';
import {ViewportLayoutController} from '../../lit/viewport-layout-controller';
import '../../shared/gr-button/gr-button';
import {GrButton} from '../../shared/gr-button/gr-button';
import '../../shared/gr-copy-clipboard/gr-copy-clipboard';
import '../../shared/gr-dialog/gr-dialog';
import '../../shared/gr-icon/gr-icon';
import '@material/web/checkbox/checkbox';
import {MdCheckbox} from '@material/web/checkbox/checkbox';
import '@material/web/select/outlined-select';
import {type MdOutlinedSelect} from '@material/web/select/outlined-select';
import '@material/web/select/select-option';
import '@material/web/textfield/outlined-text-field';
import {type MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import '../../shared/gr-list-view/gr-list-view';
import {RepoName} from '../../../types/common';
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
import {
  createRepoUrl,
  RepoDetailView,
  RepoViewState,
} from '../../../models/views/repo';
import {
  BatchLabelInput,
  DeleteLabelInput,
  LabelDefinitionInfo,
  LabelDefinitionInfoFunction,
  LabelDefinitionInput,
  LabelValueToDescriptionMap,
} from '../../../api/rest-api';
import {navigationToken} from '../../core/gr-navigation/gr-navigation';
import {createChangeUrl} from '../../../models/views/change';
import {resolve} from '../../../models/dependency';
import {tableStyles} from '../../../styles/gr-table-styles';
import {when} from 'lit/directives/when.js';
import {grFormStyles} from '../../../styles/gr-form-styles';
import {KnownExperimentId} from '../../../services/flags/flags';

const ITEMS_PER_PAGE = 25;

const MIN_VOTING_VALUE = -32768;

const MAX_VOTING_VALUE = 32767;

const VOTING_VALUE_PATTERN = /^[+-]?\d+$/;

const DELETE_LABEL_WARNING =
  'This removes the label configuration from this repository ' +
  'and can affect voting and review rules.';

type ValuesView = 'formatted' | 'json';

type BooleanLabelField =
  | 'can_override'
  | 'allow_post_submit'
  | 'ignore_self_approval';

type TextLabelField = 'name' | 'description' | 'copy_condition';

@customElement('gr-repo-labels')
export class GrRepoLabels extends LitElement {
  @state()
  showCreateDialog = false;

  @state() itemsPerPage = 25;

  @state() showDeleteDialog = false;

  @property({type: String})
  repo?: RepoName;

  @property({type: Object})
  params?: RepoViewState;

  @query('#createDialog')
  private readonly createDialog?: HTMLDialogElement;

  @query('#deleteDialog')
  private readonly deleteDialog?: HTMLDialogElement;

  @state()
  loading = true;

  @state()
  labels?: LabelDefinitionInfo[];

  @state()
  isProjectOwner = false;

  @state()
  disableSaveWithoutReview = true;

  @state()
  showSaveForReviewButton = false;

  @state()
  newLabel: LabelDefinitionInput = this.getEmptyLabel();

  @state()
  filter = '';

  @state()
  private offset = 0;

  @state()
  labelToDelete?: LabelDefinitionInfo;

  @state()
  labelToEdit?: LabelDefinitionInfo;

  @state()
  isEditing = false;

  @state()
  private saving = false;

  @state()
  private loadError = false;

  @state()
  private valuesViews = new Map<string, ValuesView>();

  @state()
  private valuesText = JSON.stringify(this.newLabel.values ?? {}, null, 2);

  @state()
  private valuesError = '';

  @state()
  private branchesText = '';

  @state()
  private defaultValueBadInput = false;

  private listRequestId = 0;

  private accessRequestId = 0;

  private readonly getNavigation = resolve(this, navigationToken);

  private readonly restApiService = getAppContext().restApiService;

  private get modernLayout() {
    return getAppContext().flagsService.isEnabled(
      KnownExperimentId.ADMIN_MODERN_LAYOUT
    );
  }

  constructor() {
    super();
    if (this.modernLayout) {
      new ViewportLayoutController(this);
    } else {
      if (this.repo) {
        this.legacyCheckProjectOwner();
      }
    }
  }

  static override get styles() {
    return [
      materialStyles,
      sharedStyles,
      modalStyles,
      tableStyles,
      grFormStyles,
      repoLabelsLegacyStyles,
      repoLabelsStyles,
    ];
  }

  override connectedCallback() {
    this.toggleAttribute('modern-layout', this.modernLayout);
    super.connectedCallback();
  }

  override willUpdate(changedProperties: PropertyValues) {
    if (changedProperties.has('params')) {
      if (this.modernLayout) {
        this.paramsChanged();
      } else {
        this.legacyParamsChanged();
      }
    }
    if (this.modernLayout) {
      if (changedProperties.has('repo')) {
        ++this.listRequestId;
        ++this.accessRequestId;

        this.offset = 0;
        this.valuesViews = new Map();
        this.isProjectOwner = false;
        this.disableSaveWithoutReview = true;
        this.showSaveForReviewButton = false;
        this.loading = true;
        this.labels = [];
        this.loadError = false;

        this.closeLabelEditor();
        this.closeDeleteDialog();

        if (!changedProperties.has('params')) {
          this.filter = '';
        }
      }
      if (changedProperties.has('filter')) this.offset = 0;
      if (changedProperties.has('labels')) {
        // A deletion or refresh can remove the last page.
        const lastOffset =
          Math.max(
            0,
            Math.ceil(this.getFilteredLabels().length / ITEMS_PER_PAGE) - 1
          ) * ITEMS_PER_PAGE;
        this.offset = Math.min(this.offset, lastOffset);
      }
    }
  }

  override updated(changedProperties: PropertyValues) {
    if (changedProperties.has('repo')) {
      if (this.modernLayout) {
        void this.getLabels();
        void this.checkProjectOwner();
      } else {
        this.legacyGetLabels();
        this.legacyCheckProjectOwner();
      }
    }
  }

  override render() {
    return this.modernLayout
      ? this.renderModernLayout()
      : this.renderLegacyLayout();
  }

  private renderModernLayout() {
    const labels = this.getFilteredLabels();

    return html`
      <gr-list-view
        ?modern-layout=${this.modernLayout}
        separate-cards
        local-filter
        local-pagination
        ?data-no-actions=${!this.isProjectOwner}
        .createNew=${this.isProjectOwner}
        .createNewText=${'Create Label'}
        .createNewIcon=${'add'}
        .filterPlaceholder=${'Filter labels'}
        .filter=${this.filter}
        .items=${this.loading || this.loadError ? [] : labels}
        .itemsPerPage=${ITEMS_PER_PAGE}
        .offset=${this.loadError ? 0 : this.offset}
        .loading=${this.loading}
        @local-filter-changed=${this.handleLocalFilter}
        @local-page-changed=${this.handleLocalPage}
        @create-clicked=${this.handleCreateClick}
      >
        <slot name="admin-heading" slot="mobile-heading"></slot>
        <slot name="admin-tabs" slot="after-heading"></slot>
        ${this.renderHeading()}
        ${this.renderLabelList(
          labels.slice(this.offset, this.offset + ITEMS_PER_PAGE)
        )}
      </gr-list-view>

      ${this.renderCreateDialog()} ${this.renderDeleteDialog()}
    `;
  }

  private renderLegacyLayout() {
    return html`
      <gr-list-view
        .createNew=${this.isProjectOwner}
        .filter=${this.filter}
        .itemsPerPage=${this.itemsPerPage}
        .items=${this.labels}
        .loading=${this.loading}
        .offset=${this.offset}
        .path=${createRepoUrl({
          repo: this.repo,
          detail: RepoDetailView.LABELS,
        })}
        @create-clicked=${() => this.legacyHandleCreateClick()}
      >
        <table id="list" class="genericList">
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
              ${when(
                this.isProjectOwner,
                () => html`<th class="topHeader"></th>`
              )}
            </tr>
          </tbody>
          <tbody id="labels">
            ${when(
              this.loading,
              () => html`<tr id="loadingContainer">
                <td>Loading...</td>
              </tr>`,
              () =>
                html` ${(this.labels ?? []).map(
                  item => html`
                    <tr class="table">
                      <td class="name">${item.name}</td>
                      <td class="description">${item.description}</td>
                      <td class="function">
                        ${item.function}
                        ${when(
                          this.isFunctionDeprecated(item.function),
                          () => html`
                            <gr-icon
                              icon="warning"
                              title="This function is deprecated."
                            ></gr-icon>
                          `
                        )}
                      </td>
                      <td class="defaultValue">${item.default_value}</td>
                      <td class="copyCondition">${item.copy_condition}</td>
                      <td class="allowPostSubmit">
                        ${this.legacyRenderCheckmark(item.allow_post_submit)}
                      </td>
                      <td class="canOverride">
                        ${this.legacyRenderCheckmark(item.can_override)}
                      </td>
                      <td class="ignoreSelfApproval">
                        ${this.legacyRenderCheckmark(item.ignore_self_approval)}
                        ${when(
                          item.ignore_self_approval,
                          () => html`
                            <gr-icon
                              icon="warning"
                              title="ignoreSelfApproval is deprecated."
                            ></gr-icon>
                          `
                        )}
                      </td>
                      <td class="branches">
                        ${(item.branches ?? []).join(', ')}
                      </td>
                      <td class="values">${JSON.stringify(item.values)}</td>
                      ${when(
                        this.isProjectOwner,
                        () => html`
                          <td class="actions">
                            <gr-button
                              class="editBtn"
                              link
                              @click=${() => this.legacyHandleEditClick(item)}
                            >
                              Edit
                            </gr-button>
                            <gr-button
                              class="deleteBtn"
                              link
                              @click=${() => this.handleDeleteClick(item)}
                            >
                              Delete
                            </gr-button>
                          </td>
                        `
                      )}
                    </tr>
                  `
                )}`
            )}
          </tbody>
        </table>
      </gr-list-view>

      ${this.legacyRenderCreateDialog()} ${this.legacyRenderDeleteDialog()}
    `;
  }

  private renderHeading() {
    return html`
      <div class="pageHeading" slot="heading">
        <gr-icon icon="label" aria-hidden="true"></gr-icon>

        <h1>Labels</h1>

        <p>Manage voting labels, scores and review options.</p>
      </div>
    `;
  }

  private renderLabelList(labels: LabelDefinitionInfo[]) {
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
          <p>Unable to load repository labels.</p>

          <gr-button link @click=${() => this.getLabels()}> Retry </gr-button>
        </div>
      `;
    }

    if (!labels.length) {
      return html`
        <div class="listMessage" role="status">
          <gr-icon
            icon=${this.filter.trim() ? 'search' : 'label'}
            aria-hidden="true"
          ></gr-icon>

          <p>
            ${this.filter.trim()
              ? 'No matching labels found.'
              : 'No labels configured.'}
          </p>
        </div>
      `;
    }

    return html`
      <div class="configList" id="labels">
        ${repeat(
          labels,
          item => item.name,
          item => this.renderLabelCard(item)
        )}
      </div>
    `;
  }

  private renderLabelCard(item: LabelDefinitionInfo) {
    return html`
      <article class="configCard" aria-label=${item.name}>
        <header class="cardHeading">
          <div class="cardTitle">
            <gr-icon icon="label" aria-hidden="true"></gr-icon>
            <div class="cardName">
              <h2 class="name">${item.name}</h2>
              ${item.description
                ? html`<p class="cardDescription">${item.description}</p>`
                : nothing}
            </div>
          </div>
          ${this.isProjectOwner ? this.renderCardActions(item) : nothing}
        </header>

        <div class="cardBody">
          <div class="labelDetails">
            <section class="labelConfiguration">
              <div class="sectionHeading">
                <h3>Configuration</h3>
              </div>
              ${this.renderLabelConfiguration(item)}
              ${this.renderAdditionalConfiguration(item)}
            </section>
            <section class="labelValues">${this.renderValues(item)}</section>
          </div>
        </div>
      </article>
    `;
  }

  private renderCardActions(item: LabelDefinitionInfo) {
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

  private renderLabelConfiguration(item: LabelDefinitionInfo) {
    return html`
      <dl class="configFields">
        <dt>Function</dt>

        <dd class="function">
          ${item.function ?? 'Not set'}
          ${this.isFunctionDeprecated(item.function)
            ? html`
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
              `
            : nothing}
        </dd>

        <dt>Default value</dt>

        <dd class="defaultValue">${item.default_value ?? 'Not set'}</dd>
      </dl>
    `;
  }

  private renderAdditionalConfiguration(item: LabelDefinitionInfo) {
    return html`
      <dl class="configFields">
        <dt>Copy condition</dt>

        <dd class="copyCondition">
          ${item.copy_condition
            ? html`
                <code class="expressionValue">${item.copy_condition}</code>
                <gr-copy-clipboard
                  .text=${item.copy_condition}
                  .hideInput=${true}
                  .buttonTitle=${'Copy condition'}
                  .copyTargetName=${'Copy condition'}
                ></gr-copy-clipboard>
              `
            : html`<span class="placeholder">Not set</span>`}
        </dd>

        <dt>Branches</dt>

        <dd class="branches">
          ${item.branches?.length
            ? html`
                <div class="branchList">
                  ${item.branches.map(
                    branch => html` <span class="branchValue">${branch}</span> `
                  )}
                </div>
              `
            : 'All branches'}
        </dd>

        <dt>Allow post submit</dt>

        <dd class="allowPostSubmit">
          ${this.renderCheckmark(item.allow_post_submit)}
        </dd>

        <dt>Can override</dt>

        <dd class="canOverride">${this.renderCheckmark(item.can_override)}</dd>

        <dt>Ignore self approval</dt>

        <dd class="ignoreSelfApproval">
          ${this.renderCheckmark(item.ignore_self_approval)}
          ${item.ignore_self_approval
            ? html`
                <span
                  class="adminStatus deprecatedLabel"
                  data-tone="warning"
                  title="ignoreSelfApproval is deprecated."
                >
                  <gr-icon
                    class="adminStatusIcon"
                    icon="warning"
                    aria-hidden="true"
                  ></gr-icon>
                  (Deprecated)
                </span>
              `
            : nothing}
        </dd>
      </dl>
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

  private legacyRenderCheckmark(check?: boolean) {
    return check ? '✓' : '';
  }

  private renderValues(item: LabelDefinitionInfo) {
    const view = this.valuesViews.get(item.name) ?? 'formatted';

    /*
     * Preserve the original JSON keys and descriptions.
     * Formatting and sorting are only used for presentation.
     */
    const json = JSON.stringify(item.values ?? {}, null, 2);

    return html`
      <div class="valuesHeader">
        <h3>Voting values</h3>

        <div class="valuesControls">
          ${this.renderValuesViewSwitcher(item.name, view)}

          <gr-copy-clipboard
            class="copyValues"
            .text=${json}
            .hideInput=${true}
            .buttonTitle=${'Copy values as JSON'}
            .copyTargetName=${'Voting values'}
          ></gr-copy-clipboard>
        </div>
      </div>

      ${view === 'json'
        ? this.renderValuesJson(json)
        : this.renderVotingValues(item)}
    `;
  }

  private renderValuesViewSwitcher(name: string, view: ValuesView) {
    return html`
      <div
        class="viewSwitcher"
        role="group"
        aria-label="Display format for ${name}"
      >
        <md-filter-chip
          label="Formatted"
          ?selected=${view === 'formatted'}
          @click=${(e: Event) => {
            this.setValuesView(name, 'formatted');
            (e.currentTarget as MdFilterChip).selected = true;
          }}
        ></md-filter-chip>

        <md-filter-chip
          label="JSON"
          ?selected=${view === 'json'}
          @click=${(e: Event) => {
            this.setValuesView(name, 'json');
            (e.currentTarget as MdFilterChip).selected = true;
          }}
        ></md-filter-chip>
      </div>
    `;
  }

  private renderValuesJson(json: string) {
    return html`<pre class="valuesJson"><code>${json}</code></pre>`;
  }

  private renderVotingValues(item: LabelDefinitionInfo) {
    const values = Object.entries(item.values ?? {}).sort(([a], [b]) => {
      const first = Number(a);
      const second = Number(b);

      if (Number.isFinite(first) && Number.isFinite(second)) {
        return first - second;
      }

      return a.localeCompare(b);
    });

    if (!values.length) {
      return html`
        <div class="valuesSurface">
          <div class="valuesEmpty">No voting values configured.</div>
        </div>
      `;
    }

    return html`
      <div class="valuesSurface">
        <table class="valuesTable" aria-label="Voting values for ${item.name}">
          <thead>
            <tr>
              <th class="scoreColumn" scope="col">Value</th>

              <th scope="col">Description</th>
            </tr>
          </thead>

          <tbody>
            ${values.map(([value, description]) =>
              this.renderVotingValue(value, description, item.default_value)
            )}
          </tbody>
        </table>
      </div>
    `;
  }

  private renderVotingValue(
    value: string,
    description: string,
    defaultValue?: number
  ) {
    const numericValue = Number(value);

    const isDefault =
      defaultValue !== undefined &&
      Number.isFinite(numericValue) &&
      numericValue === defaultValue;

    const displayValue = value.trim();

    return html`
      <tr>
        <td>
          <span class="voteScore">${displayValue}</span>
        </td>

        <td>
          <div class="voteDescription">
            <span>${description}</span>

            ${isDefault
              ? html`<span class="defaultVote">Default</span>`
              : nothing}
          </div>
        </td>
      </tr>
    `;
  }

  private renderCreateDialog() {
    if (!this.isProjectOwner) return nothing;

    const canSave = this.canSaveLabel();

    return html`
      <dialog
        id="createDialog"
        aria-labelledby="labelDialogTitle"
        aria-describedby="labelDialogDescription"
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
          <div class="header labelDialogHeader" slot="header">
            <gr-icon icon="label" aria-hidden="true"></gr-icon>
            <div class="labelDialogHeading">
              <h2 id="labelDialogTitle" class="labelDialogTitle">
                ${this.isEditing ? 'Edit' : 'Create'} Label
              </h2>
              <p id="labelDialogDescription" class="labelDialogDescription">
                Configure voting values and review options.
              </p>
            </div>
            <p class="requiredFields">
              <span class="requiredMarker" aria-hidden="true">*</span>
              Required fields
            </p>
          </div>

          <div class="main" slot="main">
            <div id="form" class="labelForm">
              <section class="dialogSection" aria-labelledby="labelGeneral">
                <h3 id="labelGeneral" class="dialogSectionHeading">General</h3>
                <div class="dialogColumns">
                  <div class="dialogColumn">
                    ${this.renderTextField(
                      'Name',
                      'name',
                      'name',
                      true,
                      this.isEditing
                    )}
                    ${this.renderTextField(
                      'Description',
                      'description',
                      'description'
                    )}
                  </div>
                  <div class="dialogColumn">
                    ${this.renderFunctionField()}
                    ${this.renderDefaultValueField()}
                  </div>
                </div>
              </section>
              <section class="dialogSection" aria-labelledby="labelAdditional">
                <h3 id="labelAdditional" class="dialogSectionHeading">
                  Additional configuration
                </h3>
                <div class="dialogColumns">
                  <div class="dialogColumn">
                    ${this.renderTextField(
                      'Copy condition',
                      'copy_condition',
                      'copyCondition'
                    )}
                    ${this.renderBranchesField()}
                  </div>
                  <div class="dialogColumn">
                    ${this.renderBooleanField(
                      'Can override',
                      'can_override',
                      'canOverride'
                    )}
                    ${this.renderBooleanField(
                      'Allow post submit',
                      'allow_post_submit',
                      'allowPostSubmit'
                    )}
                    ${this.renderBooleanField(
                      'Ignore self approval',
                      'ignore_self_approval',
                      'ignoreSelfApproval'
                    )}
                  </div>
                </div>
              </section>
              <section class="dialogSection" aria-labelledby="labelVotes">
                <h3 id="labelVotes" class="dialogSectionHeading">
                  Voting values
                </h3>
                ${this.renderValuesField()}
              </section>
            </div>
          </div>

          <div class="footer" slot="footer">
            <span class="dialogStatus" role="status">
              ${this.saving
                ? 'Saving...'
                : this.isEditing && !Object.keys(this.getLabelChanges()).length
                ? 'No unsaved changes.'
                : !canSave
                ? 'Complete the required fields.'
                : ''}
            </span>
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

  private legacyRenderCreateDialog() {
    if (!this.isProjectOwner) return nothing;

    return html`
      <dialog id="createDialog" tabindex="-1">
        <gr-dialog .cancelLabel=${''} .confirmLabel=${''}>
          <div class="header" slot="header">
            ${this.isEditing ? 'Edit' : 'Create'} Label
          </div>
          <div class="main" slot="main">
            <div class="gr-form-styles">
              <div id="form">
                <section>
                  <div class="title-flex">
                    <span class="title">Name</span>
                  </div>
                  <div class="value-flex">
                    <span class="value">
                      <md-outlined-text-field
                        id="name"
                        class="showBlueFocusBorder"
                        ?required=${true}
                        ?disabled=${this.isEditing}
                        .value=${this.newLabel.name ?? ''}
                        @input=${(e: InputEvent) => {
                          const target = e.target as HTMLInputElement;
                          this.newLabel = {
                            ...this.newLabel,
                            name: target.value,
                          };
                        }}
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
                        id="description"
                        class="showBlueFocusBorder"
                        .value=${this.newLabel.description ?? ''}
                        @input=${(e: InputEvent) => {
                          const target = e.target as HTMLInputElement;
                          this.newLabel = {
                            ...this.newLabel,
                            description: target.value,
                          };
                        }}
                      >
                      </md-outlined-text-field>
                    </span>
                  </div>
                </section>
                <section>
                  <div class="title-flex">
                    <span class="title">Function</span>
                  </div>
                  <div class="value-flex">
                    <span class="value">
                      <gr-dropdown-list
                        .items=${Object.values(LabelDefinitionInfoFunction).map(
                          fun => {
                            return {
                              text: fun,
                              value: fun,
                            };
                          }
                        )}
                        .value=${this.newLabel.function ?? ''}
                        @value-change=${(e: CustomEvent<{value: string}>) => {
                          const value = e.detail.value;
                          this.newLabel = {
                            ...this.newLabel,
                            function: value
                              ? (value as LabelDefinitionInfoFunction)
                              : undefined,
                          };
                        }}
                      ></gr-dropdown-list>
                      ${when(
                        this.isFunctionDeprecated(this.newLabel.function),
                        () => html`
                          <div class="warning">
                            <gr-icon icon="warning"></gr-icon>
                            This function is deprecated.
                          </div>
                        `
                      )}
                    </span>
                  </div>
                </section>
                <section>
                  <div class="title-flex">
                    <span class="title">Default Value</span>
                  </div>
                  <div class="value-flex">
                    <span class="value">
                      <md-outlined-text-field
                        id="defaultValue"
                        class="showBlueFocusBorder"
                        type="number"
                        .value=${this.newLabel.default_value?.toString() ?? ''}
                        @input=${(e: InputEvent) => {
                          const target = e.target as HTMLInputElement;
                          this.newLabel = {
                            ...this.newLabel,
                            default_value: Number(target.value),
                          };
                        }}
                      >
                      </md-outlined-text-field>
                    </span>
                  </div>
                </section>
                <section>
                  <div class="title-flex">
                    <span class="title">Copy Condition</span>
                  </div>
                  <div class="value-flex">
                    <span class="value">
                      <md-outlined-text-field
                        id="copyCondition"
                        class="showBlueFocusBorder"
                        .value=${this.newLabel.copy_condition ?? ''}
                        @input=${(e: InputEvent) => {
                          const target = e.target as HTMLInputElement;
                          this.newLabel = {
                            ...this.newLabel,
                            copy_condition: target.value,
                          };
                        }}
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
                      <md-checkbox
                        id="canOverride"
                        ?checked=${this.newLabel.can_override ?? false}
                        @change=${(e: Event) => {
                          this.newLabel = {
                            ...this.newLabel,
                            can_override: (e.target as MdCheckbox).checked,
                          };
                        }}
                      ></md-checkbox>
                    </span>
                  </div>
                </section>
                <section>
                  <div class="title-flex">
                    <span class="title">Allow Post Submit</span>
                  </div>
                  <div class="value-flex">
                    <span class="value">
                      <md-checkbox
                        id="allowPostSubmit"
                        ?checked=${this.newLabel.allow_post_submit ?? false}
                        @change=${(e: Event) => {
                          this.newLabel = {
                            ...this.newLabel,
                            allow_post_submit: (e.target as MdCheckbox).checked,
                          };
                        }}
                      ></md-checkbox>
                    </span>
                  </div>
                </section>
                <section>
                  <div class="title-flex">
                    <span class="title">Ignore Self Approval</span>
                  </div>
                  <div class="value-flex">
                    <span class="value">
                      <md-checkbox
                        id="ignoreSelfApproval"
                        ?checked=${this.newLabel.ignore_self_approval ?? false}
                        @change=${(e: Event) => {
                          this.newLabel = {
                            ...this.newLabel,
                            ignore_self_approval: (e.target as MdCheckbox)
                              .checked,
                          };
                        }}
                      ></md-checkbox>
                      ${when(
                        this.newLabel.ignore_self_approval,
                        () => html`
                          <div class="warning">
                            <gr-icon icon="warning"></gr-icon>
                            ignoreSelfApproval is deprecated.
                          </div>
                        `
                      )}
                    </span>
                  </div>
                </section>
                <section>
                  <div class="title-flex">
                    <span class="title">Branches</span>
                  </div>
                  <div class="value-flex">
                    <span class="value">
                      <textarea
                        id="branches"
                        rows="2"
                        .value=${(this.newLabel.branches ?? []).join('\n')}
                        @change=${(e: Event) => {
                          const target = e.target as HTMLTextAreaElement;
                          this.newLabel = {
                            ...this.newLabel,
                            branches: target.value
                              .split('\n')
                              .map(b => b.trim())
                              .filter(Boolean),
                          };
                        }}
                      ></textarea>
                    </span>
                  </div>
                </section>
                <section>
                  <div class="title-flex">
                    <span class="title">Values</span>
                  </div>
                  <div class="value-flex">
                    <span class="value">
                      <textarea
                        id="values"
                        .value=${JSON.stringify(this.newLabel.values, null, 2)}
                        @change=${(e: Event) => {
                          const target = e.target as HTMLTextAreaElement;
                          try {
                            this.newLabel = {
                              ...this.newLabel,
                              values: JSON.parse(
                                target.value
                              ) as LabelValueToDescriptionMap,
                            };
                          } catch (err) {
                            fireError(this, 'Invalid JSON');
                          }
                        }}
                      ></textarea>
                    </span>
                  </div>
                </section>
              </div>
            </div>
          </div>
          <div class="footer" slot="footer">
            <gr-button @click=${this.legacyHandleCreateCancel} link
              >Cancel</gr-button
            >
            <gr-button
              class="action save-button"
              link
              primary
              ?disabled=${!this.newLabel.name || this.disableSaveWithoutReview}
              @click=${this.legacyHandleCreateConfirm}
            >
              ${this.isEditing ? 'Save' : 'Create'}
            </gr-button>
            <gr-button
              class="action save-for-review"
              primary
              link
              ?hidden=${!this.showSaveForReviewButton}
              ?disabled=${!this.newLabel.name}
              @click=${this.legacyHandleSaveForReview}
            >
              Save for review
            </gr-button>
          </div>
        </gr-dialog>
      </dialog>
    `;
  }

  private renderTextField(
    label: string,
    field: TextLabelField,
    id: string,
    required = false,
    disabled = false
  ) {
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
          ?required=${required}
          ?disabled=${disabled || this.saving}
          .value=${this.newLabel[field] ?? ''}
          @input=${(e: Event) => {
            const target = e.currentTarget as MdOutlinedTextField;

            this.newLabel = {
              ...this.newLabel,
              [field]: target.value,
            };
          }}
        ></md-outlined-text-field>
      </div>
    `;
  }

  private renderFunctionField() {
    return html`
      <div class="dialogField">
        <label for="labelFunction">Function</label>
        <md-outlined-select
          id="labelFunction"
          aria-label="Function"
          menu-positioning="fixed"
          clamp-menu-width
          ?disabled=${this.saving}
          .value=${this.newLabel.function ?? ''}
          @change=${(e: Event) => {
            if (this.saving) return;
            const value = (e.currentTarget as MdOutlinedSelect).value;
            this.newLabel = {
              ...this.newLabel,
              function: value
                ? (value as LabelDefinitionInfoFunction)
                : undefined,
            };
          }}
        >
          ${Object.values(LabelDefinitionInfoFunction).map(
            fun => html`
              <md-select-option
                value=${fun}
                ?selected=${fun === this.newLabel.function}
              >
                <div slot="headline">${fun}</div>
              </md-select-option>
            `
          )}
        </md-outlined-select>

        ${this.isFunctionDeprecated(this.newLabel.function)
          ? html`
              <div class="warning">
                <gr-icon icon="warning" aria-hidden="true"></gr-icon>

                This function is deprecated.
              </div>
            `
          : nothing}
      </div>
    `;
  }

  private renderDefaultValueField() {
    const error = this.getDefaultValueError();

    return html`
      <div class="dialogField">
        <label for="defaultValue">Default value</label>
        <md-outlined-text-field
          id="defaultValue"
          class="showBlueFocusBorder"
          type="number"
          step="1"
          min=${MIN_VOTING_VALUE}
          max=${MAX_VOTING_VALUE}
          aria-label="Default value"
          ?error=${!!error}
          .errorText=${error}
          .supportingText=${error
            ? ''
            : this.newLabel.default_value === undefined
            ? `Defaults to ${this.getEffectiveDefaultValue()}.`
            : 'Must match one of the voting values.'}
          ?disabled=${this.saving}
          .value=${this.newLabel.default_value?.toString() ?? ''}
          @input=${this.handleDefaultValueInput}
        ></md-outlined-text-field>
      </div>
    `;
  }

  private renderBooleanField(
    label: string,
    field: BooleanLabelField,
    id: string
  ) {
    const showWarning =
      field === 'ignore_self_approval' && this.newLabel.ignore_self_approval;

    return html`
      <div class="dialogField">
        <label class="dialogCheck">
          <md-checkbox
            id=${id}
            aria-label=${label}
            ?checked=${this.newLabel[field] ?? false}
            ?disabled=${this.saving}
            @change=${(e: Event) => {
              const target = e.currentTarget as MdCheckbox;

              this.newLabel = {
                ...this.newLabel,
                [field]: target.checked,
              };
            }}
          ></md-checkbox>
          <span>${label}</span>
        </label>

        ${showWarning
          ? html`
              <div class="warning">
                <gr-icon icon="warning" aria-hidden="true"></gr-icon>

                ignoreSelfApproval is deprecated.
              </div>
            `
          : nothing}
      </div>
    `;
  }

  private renderBranchesField() {
    return html`
      <div class="dialogField">
        <label for="branches">Branches</label>
        <textarea
          id="branches"
          rows="2"
          aria-label="Branches"
          placeholder="One branch pattern per line"
          ?disabled=${this.saving}
          .value=${this.branchesText}
          @input=${(e: Event) => {
            const target = e.currentTarget as HTMLTextAreaElement;
            this.branchesText = target.value;

            this.newLabel = {
              ...this.newLabel,
              branches: target.value
                .split('\n')
                .map(branch => branch.trim())
                .filter(Boolean),
            };
          }}
        ></textarea>
      </div>
    `;
  }

  private renderValuesField() {
    return html`
      <div class="dialogField">
        <label for="values">
          Voting values <span class="requiredMarker" aria-hidden="true">*</span>
        </label>
        <textarea
          id="values"
          required
          aria-label="Voting values as JSON"
          aria-invalid=${this.valuesError ? 'true' : 'false'}
          aria-describedby="valuesHelp valuesError"
          spellcheck="false"
          ?disabled=${this.saving}
          .value=${this.valuesText}
          @input=${this.handleValuesInput}
        ></textarea>

        <div id="valuesHelp" class="fieldHelp">
          Enter a JSON object mapping whole-number scores to descriptions.
          Positive scores may include a leading +.
        </div>

        <div
          id="valuesError"
          class="validationError"
          role="status"
          aria-live="polite"
          ?hidden=${!this.valuesError}
        >
          ${this.valuesError
            ? html`
                <gr-icon icon="error" aria-hidden="true"></gr-icon>

                <span>${this.valuesError}</span>
              `
            : nothing}
        </div>
      </div>
    `;
  }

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
              <h2>Delete Label</h2>
              <p>Confirm deletion</p>
            </div>
          </div>

          <div class="main" slot="main">
            <div class="adminDeleteContext">
              <div>Label to delete</div>
              <strong>${this.labelToDelete?.name}</strong>
              <div>Repository: ${this.repo}</div>
            </div>
            <div class="adminDeleteWarning">
              <gr-icon icon="warning" aria-hidden="true"></gr-icon>
              <span>${DELETE_LABEL_WARNING}</span>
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
              Delete label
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

  private legacyRenderDeleteDialog() {
    if (!this.isProjectOwner) return nothing;

    return html`
      <dialog id="deleteDialog" tabindex="-1">
        <gr-dialog .cancelLabel=${''} .confirmLabel=${''}>
          <div class="header" slot="header">Delete Label</div>
          <div class="main" slot="main">
            Are you sure you want to delete the label
            "${this.labelToDelete?.name}"?
          </div>
          <div class="footer" slot="footer">
            <gr-button link @click=${this.handleDeleteCancel}>Cancel</gr-button>
            <gr-button
              class="action"
              link
              ?disabled=${this.disableSaveWithoutReview}
              @click=${this.legacyHandleDeleteConfirm}
            >
              Delete
            </gr-button>
            <gr-button
              class="action"
              primary
              link
              ?hidden=${!this.showSaveForReviewButton}
              @click=${this.legacyHandleDeleteForReviewConfirm}
            >
              Delete for review
            </gr-button>
          </div>
        </gr-dialog>
      </dialog>
    `;
  }

  private setValuesView(name: string, view: ValuesView) {
    if (this.valuesViews.get(name) === view) return;

    const views = new Map(this.valuesViews);

    views.set(name, view);

    this.valuesViews = views;
  }

  private handleLocalFilter(e: CustomEvent<string>) {
    this.filter = e.detail;
    this.offset = 0;
  }

  private handleLocalPage(e: CustomEvent<number>) {
    this.offset = e.detail;
  }

  private getFilteredLabels(): LabelDefinitionInfo[] {
    const labels = this.labels ?? [];

    const terms = this.filter.trim().toLowerCase().split(/\s+/).filter(Boolean);

    if (!terms.length) return labels;

    return labels.filter(item => {
      const text = [
        item.name,
        item.description,
        item.function,
        item.default_value,
        item.copy_condition,
        ...(item.branches ?? []),
        ...Object.entries(item.values ?? {}).flatMap(([value, description]) => [
          value,
          description,
        ]),
      ]
        .filter(value => value !== undefined && value !== null)
        .join(' ')
        .toLowerCase();

      return terms.every(term => text.includes(term));
    });
  }

  paramsChanged() {
    const filter = this.params?.filter ?? '';
    if (this.filter !== filter) this.offset = 0;
    this.filter = filter;
  }

  async legacyParamsChanged() {
    const params = this.params;
    this.loading = true;
    this.filter = params?.filter ?? '';
    this.offset = Number(params?.offset ?? 0);

    await this.legacyGetLabels(this.filter, this.offset);
  }

  private async getLabels() {
    const repo = this.repo;
    const requestId = ++this.listRequestId;

    this.loading = true;
    this.loadError = false;

    if (!repo) {
      this.labels = [];
      this.loading = false;
      return;
    }

    const errFn: ErrorCallback = response => {
      if (requestId === this.listRequestId && this.repo === repo) {
        this.loadError = true;
        firePageError(response);
      }
    };

    try {
      const labels = await this.restApiService.getRepoLabels(repo, errFn);

      if (requestId !== this.listRequestId || this.repo !== repo) {
        return;
      }

      this.labels = labels ?? [];

      if (!labels) {
        this.loadError = true;
      }
    } catch {
      if (requestId === this.listRequestId && this.repo === repo) {
        this.loadError = true;
        this.labels = [];
      }
    } finally {
      if (requestId === this.listRequestId && this.repo === repo) {
        this.loading = false;
      }
    }
  }

  private legacyGetLabels(filter?: string, offset?: number) {
    const repo = this.repo;
    this.loading = true;
    if (!repo) {
      return Promise.resolve();
    }

    const errFn: ErrorCallback = response => {
      firePageError(response);
    };

    return this.restApiService
      .getRepoLabels(repo, errFn)
      .then((res?: LabelDefinitionInfo[]) => {
        if (!res) {
          return;
        }

        this.labels = res
          .filter(item =>
            filter === undefined
              ? true
              : item.name.toLowerCase().includes(filter.toLowerCase())
          )
          .slice(offset ?? 0, (offset ?? 0) + this.itemsPerPage);
        this.loading = false;
      });
  }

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
        !!access?.require_change_for_config_update;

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

  private async legacyCheckProjectOwner() {
    if (!this.repo) return;
    try {
      const access = await this.restApiService.getRepoAccessRights(this.repo);
      this.isProjectOwner = !!access?.is_owner;
      this.disableSaveWithoutReview =
        !!access?.require_change_for_config_update;
      this.showSaveForReviewButton = true;
    } catch (e) {
      console.error('Failed to check project owner status:', e);
      this.isProjectOwner = false;
    }
  }

  private isFunctionDeprecated(fun?: LabelDefinitionInfoFunction) {
    if (!fun) return false;

    return (
      fun !== LabelDefinitionInfoFunction.NoBlock &&
      fun !== LabelDefinitionInfoFunction.NoOp &&
      fun !== LabelDefinitionInfoFunction.PatchSetLock
    );
  }

  private getEmptyLabel(): LabelDefinitionInput {
    return {
      name: '',
      description: '',
      function: LabelDefinitionInfoFunction.NoBlock,
      default_value: 0,
      copy_condition: '',
      allow_post_submit: false,
      can_override: true,
      ignore_self_approval: false,
      values: {
        ' 0': 'No score',
        '-1': 'I would prefer this is not submitted as is',
        '-2': 'This shall not be submitted',
        '+1': 'Looks good to me, but someone else must approve',
        '+2': 'Looks good to me, approved',
      },
      branches: [],
    };
  }

  private resetLabelEditor(label: LabelDefinitionInput = this.getEmptyLabel()) {
    this.newLabel = label;

    this.valuesText = JSON.stringify(label.values ?? {}, null, 2);
    this.branchesText = (label.branches ?? []).join('\n');

    this.defaultValueBadInput = false;

    /*
     * Validate the initial configuration as well as
     * subsequent changes made by the user.
     */
    this.validateValues();
  }

  private handleCreateClick() {
    if (!this.isProjectOwner || this.saving) return;

    this.isEditing = false;
    this.labelToEdit = undefined;

    this.resetLabelEditor();

    assertIsDefined(this.createDialog, 'createDialog');

    this.createDialog.showModal();
    this.createDialog
      .querySelector<HTMLElement>('md-outlined-text-field:not([disabled])')
      ?.focus();
  }

  private legacyHandleCreateClick() {
    this.isEditing = false;
    this.newLabel = this.getEmptyLabel();
    assertIsDefined(this.createDialog, 'createDialog');
    this.createDialog.showModal();
    this.createDialog
      .querySelector<HTMLElement>('md-outlined-text-field:not([disabled])')
      ?.focus();
  }

  private handleEditClick(label: LabelDefinitionInfo) {
    if (!this.isProjectOwner || this.saving) return;

    this.isEditing = true;
    this.labelToEdit = label;

    this.resetLabelEditor({
      name: label.name,
      description: label.description,
      function: label.function,
      default_value: label.default_value,
      copy_condition: label.copy_condition,
      allow_post_submit: label.allow_post_submit,
      can_override: label.can_override,
      ignore_self_approval: label.ignore_self_approval,
      values: {...label.values},
      branches: [...(label.branches ?? [])],
    });

    assertIsDefined(this.createDialog, 'createDialog');

    this.createDialog.showModal();
    this.createDialog
      .querySelector<HTMLElement>('md-outlined-text-field:not([disabled])')
      ?.focus();
  }

  private legacyHandleEditClick(label: LabelDefinitionInfo) {
    this.isEditing = true;
    this.labelToEdit = label;
    this.newLabel = {
      name: label.name,
      description: label.description,
      function: label.function,
      default_value: label.default_value,
      copy_condition: label.copy_condition,
      allow_post_submit: label.allow_post_submit,
      can_override: label.can_override,
      ignore_self_approval: label.ignore_self_approval,
      values: label.values,
      branches: label.branches,
    };
    assertIsDefined(this.createDialog, 'createDialog');
    this.createDialog.showModal();
    this.createDialog
      .querySelector<HTMLElement>('md-outlined-text-field:not([disabled])')
      ?.focus();
  }

  private handleCreateCancel() {
    if (this.saving) return;

    this.closeLabelEditor();
  }

  private legacyHandleCreateCancel() {
    assertIsDefined(this.createDialog, 'createDialog');
    this.createDialog.close();
    this.newLabel = this.getEmptyLabel();
    this.labelToEdit = undefined;
    this.isEditing = false;
  }

  private closeLabelEditor() {
    this.createDialog?.close();

    this.labelToEdit = undefined;
    this.isEditing = false;

    this.resetLabelEditor();
  }

  private handleValuesInput(e: Event) {
    const target = e.currentTarget as HTMLTextAreaElement;

    this.valuesText = target.value;

    this.validateValues();
  }

  private validateValues() {
    this.valuesError = '';

    let parsed: unknown;

    try {
      parsed = JSON.parse(this.valuesText);
    } catch {
      this.valuesError = 'Invalid JSON syntax.';
      return;
    }

    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      Array.isArray(parsed)
    ) {
      this.valuesError =
        'Values must be a JSON object containing scores and descriptions.';
      return;
    }

    const entries = Object.entries(parsed);

    if (!entries.length) {
      this.valuesError = 'At least one voting value is required.';
      return;
    }

    const scores = new Set<number>();

    for (const [key, description] of entries) {
      const trimmedKey = key.trim();

      /*
       * Accept values such as:
       *
       * "-2"
       * " 0"
       * "0"
       * "+1"
       * "1"
       * "+10"
       *
       * Reject decimals, hexadecimal numbers,
       * scientific notation and arbitrary strings.
       */
      if (!VOTING_VALUE_PATTERN.test(trimmedKey)) {
        this.valuesError =
          `Invalid voting value "${key}". ` +
          'Values must be whole numbers, such as -2, 0 or +1.';
        return;
      }

      const score = Number(trimmedKey);

      /*
       * Gerrit stores voting values as signed
       * 16-bit integers.
       */
      if (
        !Number.isInteger(score) ||
        score < MIN_VOTING_VALUE ||
        score > MAX_VOTING_VALUE
      ) {
        this.valuesError =
          `Voting value "${key}" is out of range. ` +
          `Values must be between ${MIN_VOTING_VALUE} ` +
          `and ${MAX_VOTING_VALUE}.`;
        return;
      }

      /*
       * Different JSON keys can represent the same
       * numeric score.
       *
       * For example, "+1" and "1", or " 0" and "0".
       */
      if (scores.has(score)) {
        this.valuesError =
          `Duplicate voting value "${key}". ` +
          `The numeric score ${score} is already defined.`;
        return;
      }

      if (typeof description !== 'string') {
        this.valuesError = `The description for "${key}" must be a string.`;
        return;
      }

      if (!description.trim()) {
        this.valuesError = `The description for "${key}" cannot be empty.`;
        return;
      }

      scores.add(score);
    }

    /*
     * Only update the parsed label configuration
     * after all voting values have passed validation.
     *
     * Preserve the original keys and descriptions.
     */
    this.newLabel = {
      ...this.newLabel,
      values: parsed as LabelValueToDescriptionMap,
    };
  }

  private getEffectiveDefaultValue(): number {
    return this.newLabel.default_value ?? this.labelToEdit?.default_value ?? 0;
  }

  private getDefaultValueError(): string {
    if (this.defaultValueBadInput) {
      return 'The default value must be a whole number.';
    }

    const defaultValue = this.getEffectiveDefaultValue();

    if (
      !Number.isInteger(defaultValue) ||
      defaultValue < MIN_VOTING_VALUE ||
      defaultValue > MAX_VOTING_VALUE
    ) {
      return (
        'The default value must be a whole number between ' +
        `${MIN_VOTING_VALUE} and ${MAX_VOTING_VALUE}.`
      );
    }

    /*
     * Avoid displaying a misleading missing-score error
     * while the voting values JSON itself is invalid.
     */
    if (this.valuesError) return '';

    const scores = Object.keys(this.newLabel.values ?? {}).map(value =>
      Number(value.trim())
    );

    if (!scores.includes(defaultValue)) {
      return (
        `The default value ${defaultValue} ` +
        'must be defined in the voting values.'
      );
    }

    return '';
  }

  private handleDefaultValueInput(e: Event) {
    const target = e.currentTarget as MdOutlinedTextField;

    /*
     * A numeric input may report an empty value when
     * the user has typed an incomplete or invalid number.
     *
     * Do not treat that as an intentionally empty field.
     */
    this.defaultValueBadInput = target.validity.badInput;

    this.newLabel = {
      ...this.newLabel,
      default_value: target.value === '' ? undefined : Number(target.value),
    };
  }

  private getLabelInput(): LabelDefinitionInput {
    const input: LabelDefinitionInput = {
      ...this.newLabel,
      name: this.newLabel.name?.trim(),
      default_value: this.getEffectiveDefaultValue(),
    };

    /*
     * Clearing an existing copy condition requires
     * the explicit unset flag in Gerrit's REST API.
     */
    if (
      this.isEditing &&
      this.labelToEdit?.copy_condition &&
      !input.copy_condition
    ) {
      input.unset_copy_condition = true;
    }

    return input;
  }

  private canSaveLabel() {
    return (
      this.isProjectOwner &&
      !this.saving &&
      !!this.newLabel.name?.trim() &&
      !this.valuesError &&
      !this.getDefaultValueError() &&
      (!this.isEditing || Object.keys(this.getLabelChanges()).length > 0)
    );
  }

  private async handleCreateConfirm() {
    if (!this.repo || !this.canSaveLabel() || this.disableSaveWithoutReview) {
      return;
    }

    const repo = this.repo;
    const input = this.getLabelInput();
    const name = input.name;

    if (!name) return;

    this.saving = true;

    let failed = false;

    const errFn: ErrorCallback = response => {
      failed = true;

      if (this.repo === repo) {
        firePageError(response);
      }
    };

    try {
      const response =
        this.isEditing && this.labelToEdit
          ? await this.restApiService.updateRepoLabel(
              repo,
              this.labelToEdit.name,
              input,
              errFn
            )
          : await this.restApiService.createRepoLabel(repo, name, input, errFn);

      if (
        failed ||
        (response instanceof Response && !response.ok) ||
        this.repo !== repo
      ) {
        return;
      }

      this.closeLabelEditor();

      await this.getLabels();
    } catch {
      if (!failed && this.repo === repo) {
        fireError(this, 'Unable to save label.');
      }
    } finally {
      this.saving = false;
    }
  }

  private legacyHandleCreateConfirm() {
    if (!this.repo) return;
    if (!this.newLabel.name) {
      return;
    }

    if (
      this.isEditing &&
      this.labelToEdit?.copy_condition &&
      !this.newLabel.copy_condition
    ) {
      this.newLabel.unset_copy_condition = true;
    }

    const errFn: ErrorCallback = response => {
      firePageError(response);
    };

    const promise =
      this.isEditing && this.labelToEdit
        ? this.restApiService.updateRepoLabel(
            this.repo,
            this.labelToEdit.name,
            this.newLabel,
            errFn
          )
        : this.restApiService.createRepoLabel(
            this.repo,
            this.newLabel.name,
            this.newLabel,
            errFn
          );

    promise.then(() => {
      this.createDialog?.close();
      this.newLabel = this.getEmptyLabel();
      this.labelToEdit = undefined;
      this.isEditing = false;
      this.legacyGetLabels(this.filter, this.offset);
    });
  }

  private getLabelChanges(): Partial<LabelDefinitionInput> {
    const original = this.labelToEdit;
    if (!original) return {};

    const updated = this.getLabelInput();

    const changes: Partial<LabelDefinitionInput> = {};

    if ((updated.description ?? '') !== (original.description ?? '')) {
      changes.description = updated.description;
    }

    if (updated.function !== original.function) {
      changes.function = updated.function;
    }

    // JSON formatting, key order and equivalent score spellings are not edits.
    const sortedValues = (values: LabelDefinitionInput['values']) =>
      Object.entries(values ?? {})
        .sort(([a], [b]) => Number(a) - Number(b))
        .map(([score, description]) => [Number(score), description]);
    if (
      JSON.stringify(sortedValues(updated.values)) !==
      JSON.stringify(sortedValues(original.values))
    ) {
      changes.values = updated.values;
    }

    if (updated.default_value !== (original.default_value ?? 0)) {
      changes.default_value = updated.default_value;
    }

    if (
      JSON.stringify(updated.branches ?? []) !==
      JSON.stringify(original.branches ?? [])
    ) {
      changes.branches = updated.branches;
    }

    if ((updated.can_override ?? false) !== (original.can_override ?? false)) {
      changes.can_override = updated.can_override;
    }

    if ((updated.copy_condition ?? '') !== (original.copy_condition ?? '')) {
      changes.copy_condition = updated.copy_condition;
    }

    if (
      (updated.allow_post_submit ?? false) !==
      (original.allow_post_submit ?? false)
    ) {
      changes.allow_post_submit = updated.allow_post_submit;
    }

    if (
      (updated.ignore_self_approval ?? false) !==
      (original.ignore_self_approval ?? false)
    ) {
      changes.ignore_self_approval = updated.ignore_self_approval;
    }

    if (updated.unset_copy_condition) {
      changes.unset_copy_condition = true;
    }

    return changes;
  }

  private getReviewInput(): BatchLabelInput {
    if (!this.isEditing || !this.labelToEdit) {
      return {
        create: [this.getLabelInput()],
      };
    }

    return {
      update: {
        [this.labelToEdit.name]: this.getLabelChanges(),
      },
    };
  }

  private async handleSaveForReview() {
    if (!this.repo || !this.canSaveLabel() || !this.showSaveForReviewButton) {
      return;
    }

    const repo = this.repo;
    const input = this.getReviewInput();

    this.saving = true;

    let failed = false;

    const errFn: ErrorCallback = response => {
      failed = true;

      if (this.repo === repo) {
        firePageError(response);
      }
    };

    try {
      const change = await this.restApiService.saveRepoLabelsForReview(
        repo,
        input,
        errFn
      );

      if (failed || !change || this.repo !== repo) {
        return;
      }

      this.closeLabelEditor();

      this.getNavigation().setUrl(createChangeUrl({change}));
    } catch {
      if (!failed && this.repo === repo) {
        fireError(this, 'Unable to save label for review.');
      }
    } finally {
      this.saving = false;
    }
  }

  private async legacyHandleSaveForReview(e: Event) {
    if (!this.repo) return;
    if (!this.newLabel.name) {
      return;
    }
    const button = e.target as GrButton;
    button.loading = true;

    const errFn: ErrorCallback = response => {
      firePageError(response);
    };

    if (
      this.isEditing &&
      this.labelToEdit?.copy_condition &&
      !this.newLabel.copy_condition
    ) {
      this.newLabel.unset_copy_condition = true;
    }

    const input: BatchLabelInput = {};
    if (this.isEditing && this.labelToEdit) {
      const updatedLabel: Partial<LabelDefinitionInput> = {};
      const original = this.labelToEdit;
      const updated = this.newLabel;

      if (updated.description !== original.description) {
        updatedLabel.description = updated.description;
      }
      if (updated.function !== original.function) {
        updatedLabel.function = updated.function;
      }
      if (JSON.stringify(updated.values) !== JSON.stringify(original.values)) {
        updatedLabel.values = updated.values;
      }
      if (updated.default_value !== original.default_value) {
        updatedLabel.default_value = updated.default_value;
      }
      if (
        JSON.stringify(updated.branches) !== JSON.stringify(original.branches)
      ) {
        updatedLabel.branches = updated.branches;
      }
      if (updated.can_override !== original.can_override) {
        updatedLabel.can_override = updated.can_override;
      }
      if (updated.copy_condition !== original.copy_condition) {
        updatedLabel.copy_condition = updated.copy_condition;
      }
      if (updated.allow_post_submit !== original.allow_post_submit) {
        updatedLabel.allow_post_submit = updated.allow_post_submit;
      }
      if (updated.ignore_self_approval !== original.ignore_self_approval) {
        updatedLabel.ignore_self_approval = updated.ignore_self_approval;
      }
      if (updated.unset_copy_condition) {
        updatedLabel.unset_copy_condition = updated.unset_copy_condition;
      }
      input.update = {[this.newLabel.name]: updatedLabel};
    } else {
      input.create = [this.newLabel];
    }

    const promise = this.restApiService.saveRepoLabelsForReview(
      this.repo,
      input,
      errFn
    );

    try {
      const change = await promise;
      if (change) {
        this.getNavigation().setUrl(createChangeUrl({change}));
      }
    } finally {
      button.loading = false;
      this.createDialog?.close();
      this.newLabel = this.getEmptyLabel();
      this.labelToEdit = undefined;
      this.isEditing = false;
      await this.legacyGetLabels(this.filter, this.offset);
    }
  }

  private handleDeleteClick(label: LabelDefinitionInfo) {
    if (this.modernLayout) {
      if (!this.isProjectOwner || this.saving) return;
    }
    this.labelToDelete = label;
    assertIsDefined(this.deleteDialog, 'deleteDialog');
    this.deleteDialog.showModal();
  }

  private handleDeleteCancel() {
    if (this.modernLayout) {
      if (this.saving) return;
      this.closeDeleteDialog();
    } else {
      assertIsDefined(this.deleteDialog, 'deleteDialog');
      this.deleteDialog.close();
      this.labelToDelete = undefined;
    }
  }

  private closeDeleteDialog() {
    this.deleteDialog?.close();
    this.labelToDelete = undefined;
  }

  private async handleDeleteConfirm() {
    if (
      !this.repo ||
      !this.labelToDelete ||
      !this.isProjectOwner ||
      this.disableSaveWithoutReview ||
      this.saving
    ) {
      return;
    }

    const repo = this.repo;
    const name = this.labelToDelete.name;

    this.saving = true;

    let failed = false;

    const errFn: ErrorCallback = response => {
      failed = true;

      if (this.repo === repo) {
        firePageError(response);
      }
    };

    const input: DeleteLabelInput = {};

    try {
      const response = await this.restApiService.deleteRepoLabel(
        repo,
        name,
        input,
        errFn
      );

      if (
        failed ||
        (response instanceof Response && !response.ok) ||
        this.repo !== repo
      ) {
        return;
      }

      const views = new Map(this.valuesViews);

      views.delete(name);

      this.valuesViews = views;

      this.closeDeleteDialog();

      await this.getLabels();
    } catch {
      if (!failed && this.repo === repo) {
        fireError(this, 'Unable to delete label.');
      }
    } finally {
      this.saving = false;
    }
  }

  private legacyHandleDeleteConfirm() {
    if (!this.repo || !this.labelToDelete) return;

    const errFn: ErrorCallback = response => {
      firePageError(response);
    };

    const deleteInput: DeleteLabelInput = {};

    this.restApiService
      .deleteRepoLabel(this.repo, this.labelToDelete.name, deleteInput, errFn)
      .then(() => {
        this.deleteDialog?.close();
        this.labelToDelete = undefined;
        this.legacyGetLabels(this.filter, this.offset);
      });
  }

  private async handleDeleteForReviewConfirm() {
    if (
      !this.repo ||
      !this.labelToDelete ||
      !this.isProjectOwner ||
      !this.showSaveForReviewButton ||
      this.saving
    ) {
      return;
    }

    const repo = this.repo;

    this.saving = true;

    let failed = false;

    const errFn: ErrorCallback = response => {
      failed = true;

      if (this.repo === repo) {
        firePageError(response);
      }
    };

    const input: BatchLabelInput = {
      delete: [this.labelToDelete.name],
    };

    try {
      const change = await this.restApiService.saveRepoLabelsForReview(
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
        fireError(this, 'Unable to delete label for review.');
      }
    } finally {
      this.saving = false;
    }
  }

  private async legacyHandleDeleteForReviewConfirm() {
    if (!this.repo || !this.labelToDelete) return;

    const errFn: ErrorCallback = response => {
      firePageError(response);
    };

    const input: BatchLabelInput = {
      delete: [this.labelToDelete.name],
    };

    const promise = this.restApiService.saveRepoLabelsForReview(
      this.repo,
      input,
      errFn
    );

    try {
      const change = await promise;
      if (change) {
        this.getNavigation().setUrl(createChangeUrl({change}));
      }
    } finally {
      this.deleteDialog?.close();
      this.labelToDelete = undefined;
      await this.legacyGetLabels(this.filter, this.offset);
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gr-repo-labels': GrRepoLabels;
  }
}
