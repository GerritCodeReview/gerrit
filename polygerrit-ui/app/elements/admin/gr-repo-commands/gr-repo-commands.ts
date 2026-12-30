/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {repoCommandsStyles} from './gr-repo-commands-styles';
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
import {sharedStyles} from '../../../styles/shared-styles';
import {html, LitElement, nothing, PropertyValues} from 'lit';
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

  static override get styles() {
    return [
      materialStyles,
      fontStyles,
      sharedStyles,
      modalStyles,
      repoCommandsStyles,
    ];
  }

  override connectedCallback() {
    super.connectedCallback();
    fireTitleChange('Repo Commands');
  }

  override willUpdate(changedProperties: PropertyValues) {
    if (changedProperties.has('repo')) {
      this.loadRepo();
    }
  }

  override updated(changedProperties: PropertyValues) {
    if (changedProperties.has('createEdit') && this.createEdit) {
      if (!this.createFileEditDialogWasActivated) {
        this.createFileEditDialog?.activate();
        this.createFileEditDialogWasActivated = true;
      }
    }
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
        admin-layout
        id="createChangeDialog"
        confirm-label="Create"
        ?disabled=${!this.canCreateChange}
        @confirm=${() => this.handleCreateChange()}
        @cancel=${() => this.handleCloseCreateChange()}
      >
        <div class="header adminCreateDialogHeader" slot="header">
          <gr-icon icon="add" aria-hidden="true"></gr-icon>
          <div class="adminCreateDialogHeading">
            <h2>Create Change</h2>
            <p>Create a new change for review.</p>
          </div>
        </div>
        <div class="main" slot="main">
          <gr-create-change-dialog
            admin-layout
            id="createNewChangeModal"
            .repoName=${this.repo}
            @can-create-change=${() => this.handleCanCreateChange()}
          ></gr-create-change-dialog>
        </div>
      </gr-dialog>
    </dialog>`;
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
    this.createNewChangeModal?.focus();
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
