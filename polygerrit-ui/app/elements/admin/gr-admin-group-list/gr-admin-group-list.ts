/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {
  adminGroupListLegacyStyles,
  adminGroupListStyles,
} from './gr-admin-group-list-styles';
import {ViewportLayoutController} from '../../lit/viewport-layout-controller';
import '../../shared/gr-dialog/gr-dialog';
import '../../shared/gr-icon/gr-icon';
import '../gr-create-group-dialog/gr-create-group-dialog';
import {GrCreateGroupDialog} from '../gr-create-group-dialog/gr-create-group-dialog';
import '../../shared/gr-list-view/gr-list-view';
import {GroupId, GroupInfo, GroupName} from '../../../types/common';
import {fireServerError, fireTitleChange} from '../../../utils/event-util';
import {getAppContext} from '../../../services/app-context';
import {sharedStyles} from '../../../styles/shared-styles';
import {materialStyles} from '../../../styles/gr-material-styles';
import {html, LitElement, nothing, PropertyValues} from 'lit';
import {customElement, property, query, state} from 'lit/decorators.js';
import {assertIsDefined} from '../../../utils/common-util';
import {
  AdminChildView,
  AdminViewState,
  createAdminUrl,
} from '../../../models/views/admin';
import {createGroupUrl} from '../../../models/views/group';
import {whenVisible} from '../../../utils/dom-util';
import {modalStyles} from '../../../styles/gr-modal-styles';
import {tableStyles} from '../../../styles/gr-table-styles';
import {KnownExperimentId} from '../../../services/flags/flags';

@customElement('gr-admin-group-list')
export class GrAdminGroupList extends LitElement {
  @query('#createModal')
  private createModal?: HTMLDialogElement;

  @query('#createNewModal')
  private createNewModal?: GrCreateGroupDialog;

  @property({type: Object})
  params?: AdminViewState;

  /**
   * Offset of currently visible query results.
   */
  @state() offset = 0;

  @state() hasNewGroupName = false;

  @state() createNewCapability = false;

  @state() groups: GroupInfo[] = [];

  @state() groupsPerPage = 25;

  @state() loading = true;

  @state() filter = '';

  @state() private queryError?: string;

  private groupsRequestId = 0;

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
    }
  }

  static override get styles() {
    return [
      sharedStyles,
      modalStyles,
      tableStyles,
      adminGroupListLegacyStyles,
      materialStyles,
      adminGroupListStyles,
    ];
  }

  override connectedCallback() {
    this.toggleAttribute('modern-layout', this.modernLayout);
    super.connectedCallback();
    this.getCreateGroupCapability();
    fireTitleChange('Groups');
  }

  override willUpdate(changedProperties: PropertyValues) {
    if (changedProperties.has('params')) {
      this.paramsChanged();
    }
  }

  override render() {
    return this.modernLayout
      ? this.renderModernLayout()
      : this.renderLegacyLayout();
  }

  private renderModernLayout() {
    return html`
      <gr-list-view
        ?modern-layout=${this.modernLayout}
        .createNew=${this.createNewCapability}
        .createNewText=${'Create Group'}
        .createNewIcon=${'add'}
        .filterPlaceholder=${'Filter groups'}
        .filter=${this.filter}
        .items=${this.groups}
        .itemsPerPage=${this.groupsPerPage}
        .loading=${this.loading}
        .offset=${this.offset}
        .path=${createAdminUrl({
          adminView: AdminChildView.GROUPS,
        })}
        @create-clicked=${this.handleCreateClicked}
      >
        ${this.renderHeading()}

        <slot name="admin-tabs" slot="after-heading"></slot>

        ${this.renderTable()}
      </gr-list-view>

      ${this.renderCreateGroupDialog()}
    `;
  }

  private renderLegacyLayout() {
    return html`
      <gr-list-view
        .createNew=${this.createNewCapability}
        .createNewText=${'Create Group'}
        .filter=${this.filter}
        .items=${this.groups}
        .itemsPerPage=${this.groupsPerPage}
        .loading=${this.loading}
        .offset=${this.offset}
        .path=${createAdminUrl({adminView: AdminChildView.GROUPS})}
        @create-clicked=${() => this.handleCreateClicked()}
      >
        <table id="list" class="genericList">
          <tbody>
            <tr class="headerRow">
              <th class="name topHeader">Group Name</th>
              <th class="description topHeader">Group Description</th>
              <th class="visibleToAll topHeader">Visible To All</th>
            </tr>
            <tr
              id="loading"
              class="loadingMsg ${this.loading ? 'loading' : ''}"
            >
              <td>Loading...</td>
            </tr>
          </tbody>
          <tbody class=${this.loading ? 'loading' : ''}>
            ${this.groups
              .slice(0, this.groupsPerPage)
              .map(group => this.legacyRenderGroupList(group))}
          </tbody>
        </table>
      </gr-list-view>
      <dialog id="createModal" tabindex="-1">
        <gr-dialog
          id="createDialog"
          class="confirmDialog"
          ?disabled=${!this.hasNewGroupName}
          confirm-label="Create"
          confirm-on-enter
          @confirm=${() => this.legacyHandleCreateGroup()}
          @cancel=${() => this.handleCloseCreate()}
        >
          <div class="header" slot="header">Create Group</div>
          <div class="main" slot="main">
            <gr-create-group-dialog
              id="createNewModal"
              @has-new-group-name=${this.handleHasNewGroupName}
            ></gr-create-group-dialog>
          </div>
        </gr-dialog>
      </dialog>
    `;
  }

  private renderHeading() {
    return html`
      <div class="pageHeading" slot="heading">
        <gr-icon icon="groups" aria-hidden="true"></gr-icon>

        <h1>Groups</h1>

        <p>Browse and manage groups.</p>
      </div>
    `;
  }

  private renderTable() {
    return html`
      <table
        id="list"
        class="genericList"
        role="table"
        aria-label="Groups"
        aria-busy=${this.loading ? 'true' : 'false'}
      >
        <thead role="rowgroup">
          <tr class="headerRow" role="row">
            <th class="name topHeader" scope="col" role="columnheader">
              Group name
            </th>

            <th class="visibleToAll topHeader" scope="col" role="columnheader">
              Visibility
            </th>

            <th class="description topHeader" scope="col" role="columnheader">
              Description
            </th>
          </tr>
        </thead>

        <tbody role="rowgroup">
          <tr
            id="loading"
            class="loadingMsg ${this.loading ? 'loading' : ''}"
            role="row"
          >
            <td colspan="3" role="cell">Loading...</td>
          </tr>
        </tbody>

        <tbody class=${this.loading ? 'loading' : ''} role="rowgroup">
          ${this.groups
            .slice(0, this.groupsPerPage)
            .map(group => this.renderGroupList(group))}
          ${!this.loading && !this.groups.length
            ? html`
                <tr class="emptyRow" role="row">
                  <td colspan="3" role="cell">
                    ${this.queryError
                      ? html`<span role="alert">${this.queryError}</span>`
                      : 'No matching groups found.'}
                  </td>
                </tr>
              `
            : nothing}
        </tbody>
      </table>
    `;
  }

  private renderGroupList(group: GroupInfo) {
    return html`
      <tr class="table" role="row">
        <td class="name" role="cell">${this.renderGroupName(group)}</td>

        <td class="visibleToAll" role="cell">
          ${this.renderGroupVisibility(group)}
        </td>

        <td class="description" role="cell" ?data-empty=${!group.description}>
          ${group.description || html`<span class="emptyValue">—</span>`}
        </td>
      </tr>
    `;
  }

  private legacyRenderGroupList(group: GroupInfo) {
    return html`
      <tr class="table">
        <td class="name">
          <a href=${this.computeGroupUrl(group.id)}>${group.name}</a>
        </td>
        <td class="description">${group.description}</td>
        <td class="visibleToAll">
          ${group.options?.visible_to_all === true ? 'Y' : 'N'}
        </td>
      </tr>
    `;
  }

  private renderGroupName(group: GroupInfo) {
    return html`
      <div class="groupNameContent">
        <a class="groupNameLink" href=${this.computeGroupUrl(group.id)}>
          <gr-icon class="groupIcon" icon="groups" aria-hidden="true"></gr-icon>
          <span class="groupNameText">${group.name}</span>

          <gr-icon
            class="groupChevron"
            icon="chevron_right"
            aria-hidden="true"
          ></gr-icon>
        </a>
      </div>
    `;
  }

  private renderGroupVisibility(group: GroupInfo) {
    const visibleToAll = group.options?.visible_to_all === true;

    return visibleToAll
      ? html`
          <span
            class="adminStatus groupVisibility visible"
            data-tone="positive"
          >
            <gr-icon
              class="adminStatusIcon"
              icon="visibility"
              aria-hidden="true"
            ></gr-icon>
            Visible to all
          </span>
        `
      : html`
          <span
            class="adminStatus groupVisibility restricted"
            data-tone="neutral"
            title="This group is not visible to all users"
          >
            <gr-icon
              class="adminStatusIcon"
              icon="lock"
              aria-hidden="true"
            ></gr-icon>
            Restricted
          </span>
        `;
  }

  private renderCreateGroupDialog() {
    return html`
      <dialog id="createModal" tabindex="-1">
        <gr-dialog
          admin-layout
          id="createDialog"
          class="confirmDialog"
          ?disabled=${!this.hasNewGroupName}
          confirm-label="Create"
          confirm-on-enter
          @confirm=${() => this.handleCreateGroup()}
          @cancel=${() => this.handleCloseCreate()}
        >
          <div class="header adminCreateDialogHeader" slot="header">
            <gr-icon icon="add" aria-hidden="true"></gr-icon>
            <div class="adminCreateDialogHeading">
              <h2>Create Group</h2>
              <p>Configure a new group.</p>
            </div>
          </div>

          <div class="main" slot="main">
            <gr-create-group-dialog
              admin-layout
              id="createNewModal"
              @has-new-group-name=${this.handleHasNewGroupName}
            ></gr-create-group-dialog>
          </div>
        </gr-dialog>
      </dialog>
    `;
  }

  // private but used in test
  paramsChanged() {
    this.filter = this.params?.filter ?? '';
    this.offset = Number(this.params?.offset ?? 0);
    this.maybeOpenCreateModal(this.params);
    return this.modernLayout
      ? this.getGroups(this.filter, this.groupsPerPage, this.offset)
      : this.legacyGetGroups(this.filter, this.groupsPerPage, this.offset);
  }

  /**
   * Opens the create overlay if the route has a hash 'create'
   *
   * private but used in test
   */
  async maybeOpenCreateModal(params?: AdminViewState) {
    if (!params?.openCreateModal) return;
    await this.updateComplete;
    if (
      (!this.modernLayout || this.isConnected) &&
      this.createModal &&
      !this.createModal.open
    ) {
      this.createModal.showModal();
    }
  }

  computeGroupUrl(encodedId: string) {
    const groupId = decodeURIComponent(encodedId) as GroupId;

    return createGroupUrl({groupId});
  }

  private async getCreateGroupCapability() {
    const account = await this.restApiService.getAccount();
    if (!account) return;
    const capabilities = await this.restApiService.getAccountCapabilities([
      'createGroup',
    ]);
    if (this.modernLayout || capabilities?.createGroup) {
      this.createNewCapability = capabilities?.createGroup === true;
    }
  }

  private async getGroups(
    filter: string,
    groupsPerPage: number,
    offset?: number
  ) {
    const requestId = ++this.groupsRequestId;

    this.groups = [];
    this.loading = true;

    this.queryError = undefined;

    try {
      let queryError: Promise<string> | undefined;
      const groups =
        filter.includes(':') && !filter.trim().startsWith('^')
          ? await this.restApiService.getGroups(
              filter,
              groupsPerPage,
              offset,
              response => {
                if (response?.status === 400) {
                  queryError = response.text().catch(() => '');
                } else if (response) {
                  fireServerError(response);
                }
              }
            )
          : await this.restApiService.getGroups(filter, groupsPerPage, offset);
      const serverQueryError = await queryError;

      if (requestId !== this.groupsRequestId) return;

      if (serverQueryError !== undefined) {
        this.queryError =
          serverQueryError.trim() || 'Invalid group search query.';
        return;
      }

      if (!groups) return;

      this.groups = Object.entries(groups).map(([name, group]) => {
        return {
          ...group,
          name: name as GroupName,
        };
      });
    } finally {
      if (requestId === this.groupsRequestId) {
        this.loading = false;
      }
    }
  }

  private legacyGetGroups(
    filter: string,
    groupsPerPage: number,
    offset?: number
  ) {
    this.groups = [];
    this.loading = true;
    return this.restApiService
      .getGroups(filter, groupsPerPage, offset)
      .then(groups => {
        if (!groups) return;
        this.groups = Object.keys(groups).map(key => {
          const group = groups[key];
          group.name = key as GroupName;
          return group;
        });
      })
      .finally(() => {
        this.loading = false;
      });
  }

  private refreshGroupsList() {
    this.restApiService.invalidateGroupsCache();
    return this.modernLayout
      ? this.getGroups(this.filter, this.groupsPerPage, this.offset)
      : this.legacyGetGroups(this.filter, this.groupsPerPage, this.offset);
  }

  async handleCreateGroup() {
    assertIsDefined(this.createNewModal, 'createNewModal');

    await this.createNewModal.handleCreateGroup();

    return this.refreshGroupsList();
  }

  legacyHandleCreateGroup() {
    assertIsDefined(this.createNewModal, 'createNewModal');
    this.createNewModal.handleCreateGroup().then(() => {
      this.refreshGroupsList();
    });
  }

  handleCloseCreate() {
    assertIsDefined(this.createModal, 'createModal');

    this.createModal.close();
  }

  handleCreateClicked() {
    assertIsDefined(this.createModal, 'createModal');

    this.createModal.showModal();

    whenVisible(this.createModal, () => {
      assertIsDefined(this.createNewModal, 'createNewModal');

      this.createNewModal.focus();
    });
  }

  private handleHasNewGroupName() {
    assertIsDefined(this.createNewModal, 'createNewModal');

    this.hasNewGroupName = !!this.createNewModal.name;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gr-admin-group-list': GrAdminGroupList;
  }
}
