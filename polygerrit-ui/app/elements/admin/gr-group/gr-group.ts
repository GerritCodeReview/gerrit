/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {GROUP_FIELD_HEIGHT, groupStyles} from './gr-group-styles';
import '../../shared/gr-autocomplete/gr-autocomplete';
import '../../shared/gr-button/gr-button';
import '../../shared/gr-copy-clipboard/gr-copy-clipboard';
import '../../shared/gr-dialog/gr-dialog';
import '../../shared/gr-icon/gr-icon';
import '@material/web/checkbox/checkbox';
import '@material/web/textfield/outlined-text-field';
import {AutocompleteQuery} from '../../shared/gr-autocomplete/gr-autocomplete';
import {AutocompleteSuggestion} from '../../../utils/autocomplete-util';
import {GroupId, GroupInfo, GroupName} from '../../../types/common';
import {
  fire,
  firePageError,
  fireServerError,
  fireTitleChange,
} from '../../../utils/event-util';
import {resolve} from '../../../models/dependency';
import {getAppContext} from '../../../services/app-context';
import {ErrorCallback} from '../../../api/rest';
import {ValueChangedEvent} from '../../../types/events';
import {fontStyles} from '../../../styles/gr-font-styles';
import {sharedStyles} from '../../../styles/shared-styles';
import {navigationToken} from '../../core/gr-navigation/gr-navigation';
import {html, LitElement, nothing, PropertyValues} from 'lit';
import {customElement, property, query, state} from 'lit/decorators.js';
import {throwingErrorCallback} from '../../shared/gr-rest-api-interface/gr-rest-apis/gr-rest-api-helper';
import {modalStyles} from '../../../styles/gr-modal-styles';
import {configModelToken} from '../../../models/config/config-model';
import {subscribe} from '../../lit/subscription-controller';
import {AdminChildView, createAdminUrl} from '../../../models/views/admin';
import type {MdCheckbox} from '@material/web/checkbox/checkbox';
import type {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import {materialStyles} from '../../../styles/gr-material-styles';

const INTERNAL_GROUP_REGEX = /^[\da-f]{40}$/;

export interface GroupNameChangedDetail {
  name: GroupName;
  external: boolean;
}

declare global {
  interface HTMLElementTagNameMap {
    'gr-group': GrGroup;
  }

  interface HTMLElementEventMap {
    'name-changed': CustomEvent<GroupNameChangedDetail>;
  }
}

@customElement('gr-group')
export class GrGroup extends LitElement {
  private readonly query: AutocompleteQuery;

  @query('#deleteGroupModal')
  deleteGroupModal?: HTMLDialogElement;

  @property({type: String})
  groupId?: GroupId;

  @property({type: Boolean})
  canDelete?: boolean;

  @property({type: Boolean, attribute: 'admin-heading'})
  adminHeading = false;

  @state()
  private originalOwnerName?: string;

  @state()
  private originalDescriptionName?: string;

  @state()
  private originalOptionsVisibleToAll?: boolean;

  // Private but used in test.
  // private but used in test
  @state()
  isAdmin = false;

  // Private but used in test.
  @state()
  groupOwner = false;

  // Private but used in test.
  @state()
  groupIsInternal = false;

  // Private but used in test.
  @state()
  loading = true;

  // Private but used in test.
  @state()
  groupConfig?: GroupInfo;

  // Private but used in test.
  @state()
  groupConfigOwner?: string;

  // Private but used in test.
  @state()
  originalName?: GroupName;

  @state()
  enableDeleteGroup?: boolean;

  @state()
  private savingName = false;

  @state()
  private savingOwner = false;

  @state()
  private savingDescription = false;

  @state()
  private savingOptions = false;

  @state()
  private deleting = false;

  @state()
  private loadError = false;

  private loadRequestId = 0;

  private readonly restApiService = getAppContext().restApiService;

  private readonly getNavigation = resolve(this, navigationToken);

  private readonly getConfigModel = resolve(this, configModelToken);

  constructor() {
    super();

    subscribe(
      this,
      () => this.getConfigModel().serverConfig$,
      config => {
        this.enableDeleteGroup = !!config?.groups.enable_delete_group;
      }
    );

    this.query = (input: string) => this.getGroupSuggestions(input);
  }

  static override get styles() {
    return [materialStyles, modalStyles, fontStyles, sharedStyles, groupStyles];
  }

  /* Group lifecycle */
  override willUpdate(changedProperties: PropertyValues) {
    if (changedProperties.has('groupId')) {
      void this.loadGroup();
    }
  }

  override render() {
    return html`
      <div class="main groupPage">
        <div
          id="loading"
          class="listMessage ${this.computeLoadingClass()}"
          role="status"
          ?hidden=${!this.loading}
        >
          Loading...
        </div>

        <div
          id="loadedContent"
          class=${this.computeLoadingClass()}
          ?hidden=${this.loading}
        >
          ${this.loading
            ? nothing
            : this.loadError || !this.groupConfig
            ? this.renderLoadError()
            : html`
                ${this.renderHeading()}

                <div id="form">
                  ${this.renderGroupDetails()} ${this.renderGroupOptions()}
                  ${this.renderGroupDeleteButton()}
                </div>
              `}
        </div>
      </div>
    `;
  }

  private renderHeading() {
    return html`
      <header class="pageHeading" ?data-admin-heading=${this.adminHeading}>
        <gr-icon icon="group" aria-hidden="true"></gr-icon>

        <h1 id="Title">${this.originalName}</h1>

        <p>Manage group details, ownership and visibility settings.</p>
      </header>
    `;
  }

  private renderSectionIcon(icon: string) {
    return html`
      <span class="cardIcon" aria-hidden="true">
        <gr-icon icon=${icon}></gr-icon>
      </span>
    `;
  }

  private renderButtonContent(icon: string, label: string) {
    return html`
      <span class="buttonContent">
        <gr-icon icon=${icon} aria-hidden="true"></gr-icon>
        <span>${label}</span>
      </span>
    `;
  }

  private renderLoadError() {
    return html`
      <div class="listMessage" role="status">
        <p>Unable to load group configuration.</p>

        <gr-button link @click=${() => this.loadGroup()}>
          ${this.renderButtonContent('refresh', 'Retry')}
        </gr-button>
      </div>
    `;
  }

  /* Group details */
  private renderGroupDetails() {
    const nameEdited = this.originalName !== this.groupConfig?.name;

    const ownerEdited =
      (this.originalOwnerName ?? '') !== (this.groupConfig?.owner ?? '');

    const descriptionEdited =
      (this.originalDescriptionName ?? '') !==
      (this.groupConfig?.description ?? '');

    return html`
      <section class="groupCard detailsCard" aria-labelledby="configurations">
        <header class="cardHeading">
          ${this.renderSectionIcon('group')}
          <h2
            id="configurations"
            class=${this.computeHeaderClass(
              nameEdited || ownerEdited || descriptionEdited
            )}
          >
            Group details
          </h2>
        </header>

        ${this.renderGroupUUID()} ${this.renderGroupName()}
        ${this.renderGroupOwner()} ${this.renderGroupDescription()}
      </section>
    `;
  }

  private renderGroupUUID() {
    const uuid = this.getGroupUUID() ?? '';

    return html`
      <div class="field">
        <h3 id="groupUUID" class="fieldLabel">Group UUID</h3>

        <div class="uuidContainer">
          <code class="uuidValue">${uuid}</code>

          <gr-copy-clipboard
            id="uuid"
            .text=${uuid}
            .hideInput=${true}
            buttonTitle="Copy Group UUID to clipboard"
            copyTargetName="Group UUID"
          ></gr-copy-clipboard>
        </div>
      </div>
    `;
  }

  private renderGroupName() {
    const name = this.groupConfig?.name ?? '';

    const groupNameEdited = this.originalName !== name;

    const disabled = this.computeGroupDisabled() || this.savingName;

    const error =
      groupNameEdited && !name.trim() ? 'Group name cannot be empty.' : '';

    return html`
      <div class="field">
        <h3
          id="groupName"
          class="fieldLabel ${this.computeHeaderClass(groupNameEdited)}"
        >
          Group name
        </h3>

        <div class="fieldRow">
          <div class="fieldControl">
            <md-outlined-text-field
              id="groupNameInput"
              aria-label="Group name"
              .value=${name}
              .error=${!!error}
              .errorText=${error}
              ?disabled=${disabled}
              @input=${this.handleNameInput}
            ></md-outlined-text-field>
          </div>

          <div class="fieldActions">
            <gr-button
              id="inputUpdateNameBtn"
              class="saveButton"
              primary
              ?loading=${this.savingName}
              ?disabled=${disabled ||
              !groupNameEdited ||
              !name.trim() ||
              !!error}
              @click=${this.handleSaveName}
            >
              <span class="buttonContent">
                <span>Rename Group</span>
              </span>
            </gr-button>
          </div>
        </div>
      </div>
    `;
  }

  private renderGroupOwner() {
    const owner = this.groupConfig?.owner ?? '';

    const groupOwnerNameEdited = (this.originalOwnerName ?? '') !== owner;

    const disabled = this.computeGroupDisabled() || this.savingOwner;

    return html`
      <div class="field">
        <h3
          id="groupOwner"
          class="fieldLabel ${this.computeHeaderClass(groupOwnerNameEdited)}"
        >
          Owners
        </h3>

        <div class="fieldRow">
          <div class="fieldControl">
            <gr-autocomplete
              id="groupOwnerInput"
              placeholder="Group owner"
              .text=${owner}
              .value=${this.groupConfigOwner ?? ''}
              .query=${this.query}
              .verticalOffset=${GROUP_FIELD_HEIGHT + 1}
              .showBlueFocusBorder=${true}
              ?disabled=${disabled}
              @text-changed=${this.handleOwnerTextChanged}
              @value-changed=${this.handleOwnerValueChanged}
            ></gr-autocomplete>
          </div>

          <div class="fieldActions">
            <gr-button
              id="inputUpdateOwnerBtn"
              class="saveButton"
              primary
              ?loading=${this.savingOwner}
              ?disabled=${disabled || !groupOwnerNameEdited || !owner.trim()}
              @click=${this.handleSaveOwner}
            >
              <span class="buttonContent">
                <span>Change Owners</span>
              </span>
            </gr-button>
          </div>
        </div>

        <p class="fieldHelp">
          The group responsible for managing this group and its membership.
        </p>
      </div>
    `;
  }

  /* Description */
  private renderGroupDescription() {
    const description = this.groupConfig?.description ?? '';

    const groupDescriptionEdited =
      (this.originalDescriptionName ?? '') !== description;

    const disabled = this.computeGroupDisabled() || this.savingDescription;

    return html`
      <div class="field">
        <h3
          id="descriptionHeading"
          class="fieldLabel ${this.computeHeaderClass(groupDescriptionEdited)}"
        >
          Description
        </h3>

        <md-outlined-text-field
          id="descriptionInput"
          class="description"
          type="textarea"
          rows="3"
          aria-label="Description"
          placeholder="Enter a group description"
          .value=${description}
          ?disabled=${disabled}
          @input=${this.handleDescriptionInput}
        ></md-outlined-text-field>

        <div class="fieldActions">
          <gr-button
            id="saveDescription"
            class="saveButton"
            primary
            ?loading=${this.savingDescription}
            ?disabled=${disabled || !groupDescriptionEdited}
            @click=${this.handleSaveDescription}
          >
            <span class="buttonContent">
              <span>Save Description</span>
            </span>
          </gr-button>
        </div>
      </div>
    `;
  }

  /* Group options */
  private renderGroupOptions() {
    const visibleToAll = Boolean(this.groupConfig?.options?.visible_to_all);

    const groupOptionsEdited =
      Boolean(this.originalOptionsVisibleToAll) !== visibleToAll;

    const disabled = this.computeGroupDisabled() || this.savingOptions;

    return html`
      <section class="groupCard" aria-labelledby="options">
        <header class="cardHeading">
          ${this.renderSectionIcon('settings')}
          <h2 id="options" class=${this.computeHeaderClass(groupOptionsEdited)}>
            Group options
          </h2>
        </header>

        <div class="optionRow">
          <div class="optionContent">
            <label for="visibleToAll">
              Make group visible to all registered users
            </label>

            <p class="fieldHelp" id="visibilityHelp">
              Allow registered users to see this group and its members.
            </p>
          </div>

          <md-checkbox
            id="visibleToAll"
            aria-label="Make group visible to all registered users"
            .checked=${visibleToAll}
            ?disabled=${disabled}
            @change=${this.handleOptionsChange}
          ></md-checkbox>
        </div>

        <div class="cardActions">
          <gr-button
            id="saveGroupOptions"
            class="saveButton"
            primary
            ?loading=${this.savingOptions}
            ?disabled=${disabled || !groupOptionsEdited}
            @click=${this.handleSaveOptions}
          >
            <span class="buttonContent">
              <span>Save Group Options</span>
            </span>
          </gr-button>
        </div>
      </section>
    `;
  }

  /* Delete group */
  private renderGroupDeleteButton() {
    if (
      this.computeGroupDisabled() ||
      !this.canDelete ||
      !this.enableDeleteGroup
    ) {
      return nothing;
    }

    return html`
      <section
        id="deleteGroupContainer"
        class="groupCard deleteCard"
        aria-labelledby="deleteGroup"
      >
        <div class="deleteContent">
          ${this.renderSectionIcon('delete')}
          <div>
            <h2 id="deleteGroup">Delete Group</h2>

            <p>Permanently remove this group from Gerrit.</p>
          </div>
        </div>

        <div class="fieldActions">
          <gr-button
            id="deleteGroupButton"
            class="deleteButton"
            link
            ?loading=${this.deleting}
            ?disabled=${this.deleting || this.isSaving()}
            @click=${this.openDeleteDialog}
          >
            ${this.renderButtonContent('delete', 'Delete Group')}
          </gr-button>
        </div>
      </section>

      <dialog
        id="deleteGroupModal"
        tabindex="-1"
        @cancel=${this.handleDeleteCancel}
      >
        <gr-dialog
          id="deleteGroupDialog"
          confirm-label="Delete"
          ?disabled=${this.deleting}
          .disableCancel=${this.deleting}
          @confirm=${this.handleDeleteGroup}
          @cancel=${this.closeDeleteDialog}
        >
          <div class="header" slot="header">Delete Group</div>

          <div class="main" slot="main">
            <div
              class="deleteDialogContent"
              aria-busy=${this.deleting ? 'true' : 'false'}
            >
              <p>
                Are you sure you want to delete the group
                <strong>${this.originalName}</strong>?
              </p>

              <p class="deleteWarning">
                This action is destructive and cannot be undone through Gerrit.
              </p>

              ${this.deleting
                ? html` <p role="status">Deleting group...</p> `
                : nothing}
            </div>
          </div>
        </gr-dialog>
      </dialog>
    `;
  }

  private isSaving() {
    return (
      this.savingName ||
      this.savingOwner ||
      this.savingDescription ||
      this.savingOptions
    );
  }

  private openDeleteDialog() {
    if (
      this.deleting ||
      this.isSaving() ||
      this.computeGroupDisabled() ||
      !this.canDelete ||
      !this.enableDeleteGroup
    ) {
      return;
    }

    this.deleteGroupModal?.showModal();
  }

  private closeDeleteDialog() {
    if (this.deleting) return;

    this.deleteGroupModal?.close();
  }

  private handleDeleteCancel(e: Event) {
    if (e.target !== this.deleteGroupModal) return;

    e.preventDefault();

    this.closeDeleteDialog();
  }

  // Private but used in test.
  async loadGroup() {
    const groupId = this.groupId;
    const requestId = ++this.loadRequestId;

    this.deleteGroupModal?.close();
    this.savingName = false;
    this.savingOwner = false;
    this.savingDescription = false;
    this.savingOptions = false;
    this.deleting = false;

    this.loading = true;
    this.loadError = false;

    this.groupConfig = undefined;
    this.groupConfigOwner = undefined;
    this.groupIsInternal = false;

    this.isAdmin = false;
    this.groupOwner = false;

    this.originalName = undefined;
    this.originalOwnerName = undefined;
    this.originalDescriptionName = undefined;
    this.originalOptionsVisibleToAll = undefined;

    if (!groupId) {
      this.loading = false;
      return;
    }

    const isCurrentRequest = () =>
      this.isConnected &&
      requestId === this.loadRequestId &&
      this.groupId === groupId;

    const errFn: ErrorCallback = response => {
      if (!isCurrentRequest()) return;

      this.loadError = true;
      if (response) firePageError(response);
    };

    try {
      const config = await this.restApiService.getGroupConfig(groupId, errFn);

      if (!isCurrentRequest()) return;

      if (!config || !config.name) {
        this.loadError = true;
        return;
      }

      if (config.description === undefined) {
        config.description = '';
      }

      this.originalName = config.name;
      this.originalOwnerName = config.owner;
      this.originalDescriptionName = config.description;

      this.originalOptionsVisibleToAll = config.options?.visible_to_all;

      this.groupIsInternal = INTERNAL_GROUP_REGEX.test(config.id);

      this.groupConfig = config;

      fireTitleChange(config.name);

      const [isAdmin, isOwner] = await Promise.all([
        this.restApiService.getIsAdmin(),
        this.restApiService.getIsGroupOwner(config.name),
      ]);

      if (!isCurrentRequest()) return;

      this.isAdmin = !!isAdmin;
      this.groupOwner = !!isOwner;
    } catch {
      if (!isCurrentRequest()) return;

      this.loadError = true;
    } finally {
      if (isCurrentRequest()) {
        this.loading = false;
      }
    }
  }

  // Private but used in test.
  computeLoadingClass() {
    return this.loading ? 'loading' : '';
  }

  /* Rename group */
  // Private but used in test.
  async handleSaveName() {
    const groupId = this.groupId;
    const loadRequestId = this.loadRequestId;
    const isCurrentRequest = () =>
      this.isConnected &&
      this.groupId === groupId &&
      this.loadRequestId === loadRequestId;
    const groupConfig = this.groupConfig;

    if (!groupId || !groupConfig || !groupConfig.name) {
      return;
    }

    const groupName = groupConfig.name;

    if (
      this.savingName ||
      this.computeGroupDisabled() ||
      !groupName.trim() ||
      this.originalName === groupName
    ) {
      return;
    }

    this.savingName = true;

    try {
      const response = await this.restApiService.saveGroupName(
        groupId,
        groupName
      );

      if (response.status === 200 && isCurrentRequest()) {
        this.originalName = groupName;

        const detail: GroupNameChangedDetail = {
          name: groupName,
          external: !this.groupIsInternal,
        };

        fire(this, 'name-changed', detail);
        fireTitleChange(groupName);

        this.requestUpdate();
      }
    } catch {
      // The REST API helper reports network errors. Keep unsaved edits.
    } finally {
      if (isCurrentRequest()) this.savingName = false;
    }
  }

  /* Change group owner */
  // Private but used in test.
  async handleSaveOwner() {
    const groupId = this.groupId;
    const loadRequestId = this.loadRequestId;
    const isCurrentRequest = () =>
      this.isConnected &&
      this.groupId === groupId &&
      this.loadRequestId === loadRequestId;

    if (
      !groupId ||
      !this.groupConfig ||
      this.savingOwner ||
      this.computeGroupDisabled()
    ) {
      return;
    }

    const ownerName = this.groupConfig.owner;

    if (!ownerName?.trim() || ownerName === this.originalOwnerName) {
      return;
    }

    let owner = ownerName;

    if (this.groupConfigOwner) {
      owner = decodeURIComponent(this.groupConfigOwner);
    }

    this.savingOwner = true;

    try {
      const response = await this.restApiService.saveGroupOwner(groupId, owner);
      if (!response?.ok) return;

      if (!isCurrentRequest()) return;

      this.originalOwnerName = ownerName;
      this.groupConfigOwner = undefined;
    } catch {
      // The REST API helper reports network errors. Keep unsaved edits.
    } finally {
      if (isCurrentRequest()) this.savingOwner = false;
    }
  }

  /* Save description */
  // Private but used in test.
  async handleSaveDescription() {
    const groupId = this.groupId;
    const loadRequestId = this.loadRequestId;
    const isCurrentRequest = () =>
      this.isConnected &&
      this.groupId === groupId &&
      this.loadRequestId === loadRequestId;
    const description = this.groupConfig?.description;

    if (
      !groupId ||
      description === undefined ||
      this.savingDescription ||
      this.computeGroupDisabled() ||
      description === this.originalDescriptionName
    ) {
      return;
    }

    this.savingDescription = true;

    try {
      const response = await this.restApiService.saveGroupDescription(
        groupId,
        description
      );
      if (!response?.ok) return;

      if (!isCurrentRequest()) return;

      this.originalDescriptionName = description;
    } catch {
      // The REST API helper reports network errors. Keep unsaved edits.
    } finally {
      if (isCurrentRequest()) this.savingDescription = false;
    }
  }

  /* Save options */
  // Private but used in test.
  async handleSaveOptions() {
    const groupId = this.groupId;
    const loadRequestId = this.loadRequestId;
    const isCurrentRequest = () =>
      this.isConnected &&
      this.groupId === groupId &&
      this.loadRequestId === loadRequestId;

    if (
      !groupId ||
      !this.groupConfig ||
      this.savingOptions ||
      this.computeGroupDisabled()
    ) {
      return;
    }

    const visible = Boolean(this.groupConfig.options?.visible_to_all);

    if (visible === Boolean(this.originalOptionsVisibleToAll)) {
      return;
    }

    this.savingOptions = true;

    try {
      const response = await this.restApiService.saveGroupOptions(groupId, {
        visible_to_all: visible,
      });
      if (!response?.ok) return;

      if (!isCurrentRequest()) return;

      this.originalOptionsVisibleToAll = visible;
    } catch {
      // The REST API helper reports network errors. Keep unsaved edits.
    } finally {
      if (isCurrentRequest()) this.savingOptions = false;
    }
  }

  /* Delete group */
  async handleDeleteGroup() {
    const groupId = this.groupId;
    const loadRequestId = this.loadRequestId;
    const isCurrentRequest = () =>
      this.isConnected &&
      this.groupId === groupId &&
      this.loadRequestId === loadRequestId;
    const groupName = this.originalName;

    if (
      !groupId ||
      !groupName ||
      this.deleting ||
      this.isSaving() ||
      this.computeGroupDisabled() ||
      !this.canDelete ||
      !this.enableDeleteGroup
    ) {
      return;
    }

    this.deleting = true;

    try {
      const response = await this.restApiService.deleteGroup(groupName);
      if (!response?.ok) {
        if (response && isCurrentRequest()) fireServerError(response);
        return;
      }

      this.restApiService.invalidateGroupsCache();

      if (!isCurrentRequest()) return;

      this.deleteGroupModal?.close();

      this.getNavigation().setUrl(
        createAdminUrl({
          adminView: AdminChildView.GROUPS,
        })
      );
    } catch {
      // The REST API helper reports network errors. Keep unsaved edits.
    } finally {
      if (isCurrentRequest()) this.deleting = false;
    }
  }

  /* Helpers */
  private computeHeaderClass(configChanged: boolean) {
    return configChanged ? 'edited' : '';
  }

  private getGroupSuggestions(input: string) {
    return this.restApiService
      .getSuggestedGroups(
        input,
        /* project=*/ undefined,
        /* n=*/ undefined,
        throwingErrorCallback
      )
      .then(response => {
        const groups: AutocompleteSuggestion[] = [];

        for (const [name, group] of Object.entries(response ?? {})) {
          groups.push({
            name,
            value: decodeURIComponent(group.id),
          });
        }

        return groups;
      });
  }

  // Private but used in test.
  computeGroupDisabled() {
    return !(this.groupIsInternal && (this.isAdmin || this.groupOwner));
  }

  private getGroupUUID() {
    const id = this.groupConfig?.id;

    if (!id) return;

    return INTERNAL_GROUP_REGEX.test(id) ? id : decodeURIComponent(id);
  }

  /* Field handlers */
  private handleNameInput(e: Event) {
    if (!this.groupConfig || this.loading || this.savingName) {
      return;
    }

    const target = e.currentTarget as MdOutlinedTextField;

    this.groupConfig = {
      ...this.groupConfig,
      name: target.value as GroupName,
    };
  }

  private handleOwnerTextChanged(e: ValueChangedEvent) {
    if (!this.groupConfig || this.loading || this.savingOwner) {
      return;
    }

    this.groupConfig = {
      ...this.groupConfig,
      owner: e.detail.value,
    };

    this.groupConfigOwner = undefined;
  }

  private handleOwnerValueChanged(e: ValueChangedEvent) {
    if (this.loading || this.savingOwner) return;

    this.groupConfigOwner = e.detail.value;
  }

  private handleDescriptionInput(e: Event) {
    if (!this.groupConfig || this.loading || this.savingDescription) {
      return;
    }

    const target = e.currentTarget as MdOutlinedTextField;

    this.groupConfig = {
      ...this.groupConfig,
      description: target.value ?? '',
    };
  }

  private handleOptionsChange(e: Event) {
    if (!this.groupConfig || this.loading || this.savingOptions) {
      return;
    }

    const target = e.currentTarget as MdCheckbox;

    this.groupConfig = {
      ...this.groupConfig,
      options: {
        ...this.groupConfig.options,
        visible_to_all: target.checked,
      },
    };
  }
}
