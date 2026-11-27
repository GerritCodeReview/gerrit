/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../plugins/gr-endpoint-decorator/gr-endpoint-decorator';
import '../../plugins/gr-endpoint-param/gr-endpoint-param';
import '../../shared/gr-button/gr-button';
import '../../shared/gr-dialog/gr-dialog';
import '../../shared/gr-icon/gr-icon';
import '../gr-create-change-dialog/gr-create-change-dialog';
import '../gr-create-change-dialog/gr-create-file-edit-dialog';
import {navigationToken} from '../../core/gr-navigation/gr-navigation';
import {
  BranchName,
  ConfigInfo,
  RepoName,
  RevisionPatchSetNum,
} from '../../../types/common';
import {GrCreateChangeDialog} from '../gr-create-change-dialog/gr-create-change-dialog';
import {
  fireAlert,
  firePageError,
  fireTitleChange,
} from '../../../utils/event-util';
import {getAppContext} from '../../../services/app-context';
import {ErrorCallback} from '../../../api/rest';
import {fontStyles} from '../../../styles/gr-font-styles';
import {materialStyles} from '../../../styles/gr-material-styles';
import {ListLayoutController} from '../../shared/gr-list-view/gr-list-view';
import {sharedStyles} from '../../../styles/shared-styles';
import {css, html, LitElement, nothing, PropertyValues} from 'lit';
import {customElement, property, query, state} from 'lit/decorators.js';
import {assertIsDefined} from '../../../utils/common-util';
import {createEditUrl} from '../../../models/views/change';
import {resolve} from '../../../models/dependency';
import {modalStyles} from '../../../styles/gr-modal-styles';
import {GrCreateFileEditDialog} from '../gr-create-change-dialog/gr-create-file-edit-dialog';

const GC_MESSAGE = 'Garbage collection completed successfully.';
const CONFIG_BRANCH = 'refs/meta/config' as BranchName;
const CONFIG_PATH = 'project.config';
const EDIT_CONFIG_SUBJECT = 'Edit Repo Config';
const INITIAL_PATCHSET = 1 as RevisionPatchSetNum;
const CREATE_CHANGE_FAILED_MESSAGE = 'Failed to create change.';
const CREATE_CHANGE_SUCCEEDED_MESSAGE = 'Navigating to change';

declare global {
  interface HTMLElementTagNameMap {
    'gr-repo-commands': GrRepoCommands;
  }
}

@customElement('gr-repo-commands')
export class GrRepoCommands extends LitElement {
  @query('#createChangeModal')
  private readonly createChangeModal?: HTMLDialogElement;

  @query('#createNewChangeModal')
  private readonly createNewChangeModal?: GrCreateChangeDialog;

  @query('#createFileEditDialog')
  private readonly createFileEditDialog?: GrCreateFileEditDialog;

  @property({type: String})
  repo?: RepoName;

  @property({type: Object})
  createEdit?: {
    branch: BranchName;
    path: string;
  };

  @state() private loading = true;

  @state() private repoConfig?: ConfigInfo;

  @state() private canCreateChange = false;

  @state() private creatingChange = false;

  @state() private editingConfig = false;

  @state() private runningGC = false;

  private readonly restApiService = getAppContext().restApiService;

  private readonly getNavigation = resolve(this, navigationToken);

  /** Make sure that this dialog is only activated once. */
  private createFileEditDialogWasActivated = false;

  constructor() {
    super();
    new ListLayoutController(this);
  }

  override connectedCallback() {
    super.connectedCallback();
    fireTitleChange('Repo Commands');
  }

  static override get styles() {
    return [
      materialStyles,
      fontStyles,
      sharedStyles,
      modalStyles,
      css`
        :host {
          --commands-surface: var(
            --admin-header-surface,
            var(--background-color-primary)
          );
          --commands-divider: var(--admin-nav-divider, var(--border-color));
          --commands-accent: var(--link-color);
          --commands-card-radius: 12px;
          --commands-card-padding: 16px;
          --commands-card-gap: 16px;
          --commands-row-gap: 16px;
          --commands-button-height: 40px;
          --commands-button-radius: 8px;
          --commands-code-surface: color-mix(
            in srgb,
            var(--commands-surface) 94%,
            var(--primary-text-color)
          );
          --commands-shadow: 0 1px 3px
            color-mix(in srgb, var(--primary-text-color) 8%, transparent);
          box-sizing: border-box;
          display: block;
          max-width: 100%;
          min-width: 0;
          width: 100%;
        }
        .main.commandsPage {
          background-color: transparent;
          box-sizing: border-box;
          display: block;
          margin: 0 auto;
          max-width: 1120px;
          min-width: 0;
          padding: 0;
          width: 100%;
        }
        #loadedContent,
        #form {
          box-sizing: border-box;
          max-width: 100%;
          min-width: 0;
          width: 100%;
        }
        #form {
          display: flex;
          flex-direction: column;
          gap: var(--commands-card-gap);
        }
        #loading[hidden],
        #loadedContent[hidden] {
          display: none;
        }
        .pageHeading {
          align-items: center;
          display: var(--admin-detail-heading-display, grid);
          column-gap: 10px;
          row-gap: 4px;
          grid-template-columns: auto minmax(0, 1fr);
          margin: 0 0 24px;
          min-width: 0;
        }
        .pageHeading > gr-icon {
          --gr-icon-size: 22px;
          color: var(--primary-text-color);
          grid-column: 1;
          grid-row: 1;
        }
        .pageHeading h1 {
          color: var(--primary-text-color);
          font-size: 24px;
          font-weight: var(--font-weight-bold, 700);
          grid-column: 2;
          grid-row: 1;
          line-height: 32px;
          margin: 0;
          min-width: 0;
          overflow-wrap: anywhere;
          white-space: normal;
        }
        .pageHeading p {
          color: var(--deemphasized-text-color);
          font-size: 13px;
          font-weight: var(--font-weight-normal, 400);
          grid-column: 2;
          grid-row: 2;
          line-height: 20px;
          margin: 0;
          min-width: 0;
          overflow-wrap: anywhere;
        }
        .commandCard {
          background-color: var(--commands-surface);
          border: 1px solid var(--commands-divider);
          border-radius: var(--commands-card-radius);
          box-shadow: var(--commands-shadow);
          box-sizing: border-box;
          display: block;
          margin: 0;
          max-width: 100%;
          min-width: 0;
          padding: var(--commands-card-padding);
          width: 100%;
        }
        .cardHeading {
          align-items: center;
          border-block-end: 1px solid var(--commands-divider);
          display: flex;
          gap: 12px;
          margin: 0;
          min-width: 0;
          padding-block-end: 14px;
        }
        .cardIcon {
          align-items: center;
          background-color: color-mix(
            in srgb,
            var(--commands-surface) 88%,
            var(--commands-accent)
          );
          border-radius: 10px;
          color: var(--commands-accent);
          display: flex;
          flex: 0 0 40px;
          height: 40px;
          justify-content: center;
          width: 40px;
        }
        .cardIcon gr-icon {
          --gr-icon-size: 24px;
          color: inherit;
        }
        :host([desktop-layout]) .cardIcon {
          flex-basis: 44px;
          height: 44px;
          width: 44px;
        }
        .cardHeading h2 {
          color: var(--primary-text-color);
          font-size: 17px;
          font-weight: var(--font-weight-bold, 700);
          line-height: 24px;
          margin: 0;
          min-width: 0;
          overflow-wrap: anywhere;
        }
        .commandRow {
          align-items: start;
          box-sizing: border-box;
          display: grid;
          gap: var(--commands-row-gap);
          grid-template-columns: minmax(0, 1fr);
          min-width: 0;
          padding-block: 18px;
        }
        .commandRow + .commandRow {
          border-block-start: 1px solid var(--commands-divider);
        }
        .commandRow:last-child {
          padding-block-end: 0;
        }
        .commandContent {
          display: flex;
          flex-direction: column;
          gap: 6px;
          min-width: 0;
        }
        .commandContent h3 {
          color: var(--primary-text-color);
          font-size: 14px;
          font-weight: var(--font-weight-medium, 500);
          line-height: 22px;
          margin: 0;
          min-width: 0;
          overflow-wrap: anywhere;
        }
        .commandContent p {
          color: var(--deemphasized-text-color);
          font-size: 13px;
          line-height: 20px;
          margin: 0;
          min-width: 0;
          overflow-wrap: anywhere;
          white-space: normal;
        }
        .commandContent code {
          background-color: var(--commands-code-surface);
          border-radius: 4px;
          box-decoration-break: clone;
          color: var(--primary-text-color);
          font-family: var(--monospace-font-family, monospace);
          font-size: 12px;
          overflow-wrap: anywhere;
          padding: 2px 4px;
          white-space: normal;
        }
        .commandActions {
          align-items: center;
          display: flex;
          flex-wrap: wrap;
          gap: var(--spacing-s);
          justify-content: flex-start;
          min-width: 0;
        }
        .commandButton {
          --gr-button-padding: 8px 14px;
          box-sizing: border-box;
          display: inline-block;
          flex: 0 0 auto;
          font-size: 13px;
          font-weight: var(--font-weight-medium, 500);
          margin: 0;
          max-width: 100%;
          white-space: nowrap;
        }
        .buttonContent {
          align-items: center;
          display: inline-flex;
          gap: 6px;
          justify-content: center;
          min-width: 0;
          white-space: nowrap;
        }
        .buttonContent gr-icon {
          --gr-icon-size: 18px;
          color: inherit;
          flex: none;
        }
        .commandButton::part(md-elevated-button) {
          --md-elevated-button-container-shape: var(--commands-button-radius);
          --md-elevated-button-container-height: var(--commands-button-height);
          --md-elevated-button-container-elevation: 0;
          --md-elevated-button-hover-container-elevation: 0;
          --md-elevated-button-focus-container-elevation: 0;
          --md-elevated-button-pressed-container-elevation: 0;
          border-radius: var(--commands-button-radius);
          box-shadow: none;
          box-sizing: border-box;
          min-height: var(--commands-button-height);
          width: 100%;
        }
        .commandButton[primary] {
          border-radius: var(--commands-button-radius);
        }
        .secondaryButton {
          --button-background-color: var(--commands-surface);
          --gr-button-text-color: var(--primary-text-color);
          background-color: var(--commands-surface);
          border: 1px solid var(--commands-divider);
          border-radius: var(--commands-button-radius);
        }
        .secondaryButton::part(md-elevated-button),
        .secondaryButton::part(md-text-button) {
          border-radius: calc(var(--commands-button-radius) - 1px);
          box-shadow: none;
          box-sizing: border-box;
          min-height: calc(var(--commands-button-height) - 2px);
          width: 100%;
        }
        .secondaryButton::part(md-text-button) {
          --md-text-button-container-shape: calc(
            var(--commands-button-radius) - 1px
          );
          --md-text-button-container-height: calc(
            var(--commands-button-height) - 2px
          );
          --md-text-button-label-text-color: var(--primary-text-color);
          --md-text-button-hover-label-text-color: var(--primary-text-color);
          --md-text-button-focus-label-text-color: var(--primary-text-color);
          --md-text-button-pressed-label-text-color: var(--primary-text-color);
          --md-text-button-hover-state-layer-color: var(--primary-text-color);
          --md-text-button-pressed-state-layer-color: var(--primary-text-color);
        }
        .pluginCard {
          display: block;
        }
        .pluginContent {
          box-sizing: border-box;
          display: block;
          max-width: 100%;
          min-width: 0;
          padding-block-start: 16px;
          width: 100%;
        }
        .pluginContent > gr-endpoint-decorator {
          box-sizing: border-box;
          display: block;
          max-width: 100%;
          min-width: 0;
          width: 100%;
        }
        .pluginCard:not(:has(gr-endpoint-decorator > :not(gr-endpoint-param))) {
          display: none;
        }
        .loadingMessage {
          align-items: center;
          background-color: var(--commands-surface);
          border: 1px solid var(--commands-divider);
          border-radius: var(--commands-card-radius);
          color: var(--deemphasized-text-color);
          display: flex;
          font-size: 14px;
          justify-content: center;
          min-height: 64px;
          padding: 24px 16px;
          text-align: center;
        }
        #createChangeDialog {
          box-sizing: border-box;
          max-width: calc(100vw - 32px);
        }
        :host([narrow-layout]) {
          --commands-card-padding: 12px;
          --commands-card-gap: 12px;
          --commands-row-gap: 12px;
        }
        :host([narrow-layout]) .pageHeading {
          column-gap: 8px;
          margin-block-end: 20px;
        }
        :host([narrow-layout]) .pageHeading h1 {
          font-size: 22px;
          line-height: 30px;
        }
        :host([narrow-layout]) .commandButton {
          --gr-button-padding: 8px 12px;
          font-size: 12px;
        }
        :host([desktop-layout]) {
          --commands-card-padding: 24px;
          --commands-card-gap: 24px;
          --commands-row-gap: 24px;
        }
        :host([desktop-layout]) .pageHeading {
          column-gap: var(--spacing-m);
          margin-block-end: 28px;
        }
        :host([desktop-layout]) .pageHeading > gr-icon {
          --gr-icon-size: 26px;
        }
        :host([desktop-layout]) .pageHeading h1 {
          font-size: 26px;
          line-height: 34px;
        }
        :host([desktop-layout]) .pageHeading p {
          font-size: 14px;
        }
        :host([desktop-layout]) .cardHeading h2 {
          font-size: 18px;
          line-height: 26px;
        }
        :host([desktop-layout]) .commandRow {
          align-items: center;
          grid-template-columns: minmax(0, 1fr) auto;
          padding-block: 20px;
        }
        :host([desktop-layout]) .commandRow:last-child {
          padding-block-end: 0;
        }
        :host([desktop-layout]) .commandContent h3 {
          font-size: 15px;
        }
        :host([desktop-layout]) .commandContent p {
          font-size: 13px;
          line-height: 22px;
        }
        :host([desktop-layout]) .commandActions {
          justify-content: flex-end;
        }
        :host([desktop-layout]) .commandButton {
          min-width: 164px;
        }
        :host([compact-desktop-layout]) {
          --commands-card-padding: 20px;
          --commands-card-gap: 20px;
          --commands-row-gap: 16px;
        }
        :host([compact-desktop-layout]) .commandButton {
          min-width: 152px;
        }
        :host([narrow-layout]) .buttonContent {
          gap: 4px;
        }
        :host([narrow-layout]) .buttonContent gr-icon {
          --gr-icon-size: 16px;
        }
      `,
    ];
  }

  override render() {
    return html`
      <div class="main commandsPage">
        ${this.renderHeading()}
        <div
          id="loading"
          class="loadingMessage"
          role="status"
          ?hidden=${!this.loading}
        >
          Loading...
        </div>
        <div id="loadedContent" ?hidden=${this.loading}>
          <div id="form">
            ${this.renderChangesAndConfiguration()}
            ${this.renderRepoGarbageCollector()} ${this.renderPluginCommands()}
          </div>
        </div>
      </div>
      ${this.renderCreateChangeDialog()}
      <gr-create-file-edit-dialog
        id="createFileEditDialog"
        .repo=${this.repo}
        .branch=${this.createEdit?.branch}
        .path=${this.createEdit?.path}
      ></gr-create-file-edit-dialog>
    `;
  }

  private renderHeading() {
    return html`<header class="pageHeading">
      <gr-icon icon="terminal" aria-hidden="true"></gr-icon>
      <h1 id="Title">Repository Commands</h1>
      <p>Create changes, manage configuration and maintain this repository.</p>
    </header>`;
  }

  private renderChangesAndConfiguration() {
    return html`<section class="commandCard" aria-labelledby="changesHeading">
      <header class="cardHeading">
        <span class="cardIcon" aria-hidden="true">
          <gr-icon icon="settings"></gr-icon>
        </span>
        <h2 id="changesHeading">Changes and configuration</h2>
      </header>
      ${this.renderCreateChangeCommand()} ${this.renderEditRepoConfigCommand()}
    </section>`;
  }

  private renderCreateChangeCommand() {
    return html`
      <div class="commandRow">
        <div class="commandContent">
          <h3>Create change</h3>
          <p>
            Creates an empty work-in-progress change that can be used to edit
            files online and send the modifications for review.
          </p>
        </div>
        <div class="commandActions">
          <gr-button
            id="createChange"
            class="commandButton"
            primary
            ?loading=${this.creatingChange}
            ?disabled=${this.creatingChange}
            @click=${() => this.createNewChange()}
          >
            <span class="buttonContent">
              <gr-icon icon="add" aria-hidden="true"></gr-icon>
              <span>Create Change</span>
            </span>
          </gr-button>
        </div>
      </div>
    `;
  }

  private renderEditRepoConfigCommand() {
    return html`
      <div class="commandRow">
        <div class="commandContent">
          <h3>Edit repository config</h3>
          <p>
            Creates a work-in-progress change that allows you to edit the
            <code>project.config</code> file in the
            <code>refs/meta/config</code> branch and send the modifications for
            review.
          </p>
        </div>
        <div class="commandActions">
          <gr-button
            id="editRepoConfig"
            class="commandButton secondaryButton"
            flatten
            ?loading=${this.editingConfig}
            ?disabled=${this.editingConfig}
            @click=${() => this.handleEditRepoConfig()}
          >
            <span class="buttonContent">
              <gr-icon icon="edit" aria-hidden="true"></gr-icon>
              <span>Edit Repo Config</span>
            </span>
          </gr-button>
        </div>
      </div>
    `;
  }

  private renderRepoGarbageCollector() {
    const action = this.repoConfig?.actions?.['gc'];
    if (!action?.enabled) return nothing;
    return html`
      <section class="commandCard" aria-labelledby="maintenanceHeading">
        <header class="cardHeading">
          <span class="cardIcon" aria-hidden="true">
            <gr-icon icon="build"></gr-icon>
          </span>
          <h2 id="maintenanceHeading">Maintenance</h2>
        </header>
        <div class="commandRow">
          <div class="commandContent">
            <h3>Garbage collection</h3>
            <p>
              Optimise repository storage by running Git garbage collection and
              repository housekeeping.
            </p>
          </div>
          <div class="commandActions">
            <gr-button
              id="runGC"
              class="commandButton secondaryButton"
              flatten
              title=${action.title || ''}
              ?loading=${this.runningGC}
              ?disabled=${this.runningGC}
              @click=${() => this.handleRunningGC()}
            >
              <span class="buttonContent">
                <gr-icon icon="refresh" aria-hidden="true"></gr-icon>
                <span>${action.label}</span>
              </span>
            </gr-button>
          </div>
        </div>
      </section>
    `;
  }

  private renderPluginCommands() {
    return html`<section
      class="commandCard pluginCard"
      aria-labelledby="pluginCommandsHeading"
    >
      <header class="cardHeading">
        <span class="cardIcon" aria-hidden="true">
          <gr-icon icon="extension"></gr-icon>
        </span>
        <h2 id="pluginCommandsHeading">Additional commands</h2>
      </header>
      <div class="pluginContent">
        <gr-endpoint-decorator name="repo-command">
          <gr-endpoint-param
            name="config"
            .value=${this.repoConfig}
          ></gr-endpoint-param>
          <gr-endpoint-param
            name="repoName"
            .value=${this.repo}
          ></gr-endpoint-param>
        </gr-endpoint-decorator>
      </div>
    </section>`;
  }

  private renderCreateChangeDialog() {
    return html`<dialog id="createChangeModal" tabindex="-1">
      <gr-dialog
        id="createChangeDialog"
        confirm-label="Create"
        ?disabled=${!this.canCreateChange}
        @confirm=${() => this.handleCreateChange()}
        @cancel=${() => this.handleCloseCreateChange()}
      >
        <div class="header" slot="header">Create Change</div>
        <div class="main" slot="main">
          <gr-create-change-dialog
            id="createNewChangeModal"
            .repoName=${this.repo}
            @can-create-change=${() => this.handleCanCreateChange()}
          ></gr-create-change-dialog>
        </div>
      </gr-dialog>
    </dialog>`;
  }

  override updated(changedProperties: PropertyValues) {
    if (changedProperties.has('createEdit') && this.createEdit) {
      if (!this.createFileEditDialogWasActivated) {
        this.createFileEditDialog?.activate();
        this.createFileEditDialogWasActivated = true;
      }
    }
  }

  override willUpdate(changedProperties: PropertyValues) {
    if (changedProperties.has('repo')) {
      this.loadRepo();
    }
  }

  // private but used in test
  loadRepo() {
    if (!this.repo) return;

    const errFn: ErrorCallback = response => {
      firePageError(response);
    };

    this.restApiService
      .getProjectConfig(this.repo, errFn)
      .then(config => {
        if (!config) return;
        this.repoConfig = config;
      })
      .finally(() => {
        this.loading = false;
      });
  }

  private handleRunningGC() {
    if (!this.repo) return;
    this.runningGC = true;
    return this.restApiService
      .runRepoGC(this.repo)
      .then(response => {
        if (response?.status === 200) {
          fireAlert(this, GC_MESSAGE);
        }
      })
      .finally(() => {
        this.runningGC = false;
      });
  }

  // private but used in test
  createNewChange() {
    assertIsDefined(this.createChangeModal, 'createChangeModal');
    this.createChangeModal.showModal();
  }

  // private but used in test
  handleCreateChange() {
    assertIsDefined(this.createNewChangeModal, 'createNewChangeModal');
    this.creatingChange = true;
    this.createNewChangeModal.handleCreateChange().finally(() => {
      this.creatingChange = false;
    });
    this.handleCloseCreateChange();
  }

  // private but used in test
  handleCloseCreateChange() {
    assertIsDefined(this.createChangeModal, 'createChangeModal');
    this.createChangeModal.close();
  }

  /**
   * Returns a Promise for testing.
   *
   * private but used in test
   */
  handleEditRepoConfig() {
    if (!this.repo) return;
    this.editingConfig = true;
    return this.restApiService
      .createChange(
        this.repo,
        CONFIG_BRANCH,
        EDIT_CONFIG_SUBJECT,
        undefined,
        false,
        true
      )
      .then(change => {
        const message = change
          ? CREATE_CHANGE_SUCCEEDED_MESSAGE
          : CREATE_CHANGE_FAILED_MESSAGE;
        fireAlert(this, message);
        if (!change) {
          return;
        }

        this.getNavigation().setUrl(
          createEditUrl({
            changeNum: change._number,
            repo: change.project,
            patchNum: INITIAL_PATCHSET,
            editView: {path: CONFIG_PATH},
          })
        );
      })
      .finally(() => {
        this.editingConfig = false;
      });
  }

  private handleCanCreateChange() {
    assertIsDefined(this.createNewChangeModal, 'createNewChangeModal');
    this.canCreateChange =
      !!this.createNewChangeModal.branch && !!this.createNewChangeModal.subject;
  }
}
