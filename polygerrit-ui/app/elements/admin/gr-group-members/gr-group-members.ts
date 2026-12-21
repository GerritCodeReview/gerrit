/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {FIELD_HEIGHT, groupMembersStyles} from './gr-group-members-styles';
import {ViewportLayoutController} from '../../lit/viewport-layout-controller';
import '../../shared/gr-account-label/gr-account-label';
import '../../shared/gr-icon/gr-icon';
import '../../shared/gr-autocomplete/gr-autocomplete';
import '../../shared/gr-button/gr-button';
import '../gr-confirm-delete-item-dialog/gr-confirm-delete-item-dialog';
import '@material/web/button/outlined-button';
import '@material/web/iconbutton/icon-button';
import '@material/web/textfield/outlined-text-field';
import type {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import {getSafeAdminWebLinkUrl} from '../../../utils/admin-web-link-util';
import {getBaseUrl} from '../../../utils/url-util';
import {
  AccountId,
  AccountInfo,
  GroupId,
  GroupInfo,
  GroupName,
  NumericChangeId,
  ServerInfo,
} from '../../../types/common';
import {AutocompleteQuery} from '../../shared/gr-autocomplete/gr-autocomplete';
import {AutocompleteSuggestion} from '../../../utils/autocomplete-util';
import {
  fireAlert,
  firePageError,
  fireTitleChange,
} from '../../../utils/event-util';
import {getAppContext} from '../../../services/app-context';
import {ErrorCallback} from '../../../api/rest';
import {assertNever} from '../../../utils/common-util';
import {GrButton} from '../../shared/gr-button/gr-button';
import {materialStyles} from '../../../styles/gr-material-styles';
import {fontStyles} from '../../../styles/gr-font-styles';
import {sharedStyles} from '../../../styles/shared-styles';
import {html, LitElement, nothing, PropertyValues} from 'lit';
import {customElement, property, query, state} from 'lit/decorators.js';
import {subscribe} from '../../lit/subscription-controller';
import {configModelToken} from '../../../models/config/config-model';
import {resolve} from '../../../models/dependency';
import {modalStyles} from '../../../styles/gr-modal-styles';
import {throwingErrorCallback} from '../../shared/gr-rest-api-interface/gr-rest-apis/gr-rest-api-helper';
import {ValueChangedEvent} from '../../../types/events';
import {getAccountDisplayName} from '../../../utils/display-name-util';

const SAVING_ERROR_TEXT =
  'Group may not exist, or you may not have ' + 'permission to add it';

const URL_REGEX = '^(?:[a-z]+:)?//';
const SUGGESTIONS_LIMIT = 15;
const ITEMS_PER_PAGE = 10;

interface ListPage<T> {
  rows: {item: T; index: number}[];
  total: number;
  count: number;
  page: number;
  pageCount: number;
}

function getListPage<T>(
  items: readonly T[],
  filter: string,
  page: number,
  searchFields: (item: T) => (string | undefined)[]
): ListPage<T> {
  const terms = filter.trim().toLowerCase().split(/\s+/).filter(Boolean);
  // Keep the original index for the existing Remove button handlers.
  const matches = items
    .map((item, index) => {
      return {item, index};
    })
    .filter(({item}) => {
      if (!terms.length) return true;
      const fields = searchFields(item).map(field =>
        (field ?? '').toLowerCase()
      );
      return terms.every(term => fields.some(field => field.includes(term)));
    });
  const pageCount = Math.max(1, Math.ceil(matches.length / ITEMS_PER_PAGE));
  page = Math.min(Math.max(1, page), pageCount);
  const start = (page - 1) * ITEMS_PER_PAGE;
  return {
    rows: matches.slice(start, start + ITEMS_PER_PAGE),
    total: items.length,
    count: matches.length,
    page,
    pageCount,
  };
}

export enum ItemType {
  MEMBER = 'member',
  INCLUDED_GROUP = 'includedGroup',
}

declare global {
  interface HTMLElementTagNameMap {
    'gr-group-members': GrGroupMembers;
  }
}

@customElement('gr-group-members')
export class GrGroupMembers extends LitElement {
  @query('#modal') protected modal!: HTMLDialogElement;

  @property({type: String})
  groupId?: GroupId;

  private loadId = 0;

  private requestedGroupId?: GroupId;

  private loadedGroupId?: GroupId;

  @state() protected groupMemberSearchId?: number;

  @state() protected groupMemberSearchName?: string;

  @state() protected includedGroupSearchId?: string;

  @state() protected includedGroupSearchName?: string;

  @state() private memberFilter = '';

  @state() private includedGroupFilter = '';

  @state() private memberPage = 1;

  @state() private includedGroupPage = 1;

  @state() private addingMember = false;

  @state() private addingIncludedGroup = false;

  @state() protected loading = true;

  /* private but used in test */
  @state() groupName?: GroupName;

  @state() protected groupMembers?: AccountInfo[];

  /* private but used in test */
  @state() includedGroups?: GroupInfo[];

  /* private but used in test */
  @state() itemName?: string;

  @state() protected itemType?: ItemType;

  @state() protected queryMembers?: AutocompleteQuery;

  @state() protected queryIncludedGroup?: AutocompleteQuery;

  /* private but used in test */
  @state() groupOwner = false;

  @state() protected isAdmin = false;

  /* private but used in test */
  @state() itemId?: AccountId | GroupId;

  private readonly restApiService = getAppContext().restApiService;

  private readonly getConfigModel = resolve(this, configModelToken);

  private serverConfig?: ServerInfo;

  private get canModify() {
    return this.isAdmin || this.groupOwner;
  }

  private get membersPage() {
    return getListPage(
      this.groupMembers ?? [],
      this.memberFilter,
      this.memberPage,
      member => [
        member.name,
        member.username,
        member.email,
        getAccountDisplayName(this.serverConfig, member),
      ]
    );
  }

  private get groupsPage() {
    return getListPage(
      this.includedGroups ?? [],
      this.includedGroupFilter,
      this.includedGroupPage,
      group => [group.name, group.description]
    );
  }

  constructor() {
    super();
    new ViewportLayoutController(this);
    subscribe(
      this,
      () => this.getConfigModel().serverConfig$,
      config => {
        this.serverConfig = config;
      }
    );
    this.queryMembers = input =>
      this.getAccountSuggestions(input, this.serverConfig);
    this.queryIncludedGroup = input => this.getGroupSuggestions(input);
  }

  static override get styles() {
    return [
      materialStyles,
      fontStyles,
      sharedStyles,
      modalStyles,
      groupMembersStyles,
    ];
  }

  override connectedCallback() {
    super.connectedCallback();

    fireTitleChange('Members');
  }

  override willUpdate(changedProperties: PropertyValues) {
    if (
      changedProperties.has('groupId') &&
      this.requestedGroupId !== this.groupId
    ) {
      void this.loadGroupDetails();
    }
    // Clamp the current page when an add/remove refresh changes the list size.
    if (changedProperties.has('groupMembers')) {
      this.memberPage = this.membersPage.page;
    }
    if (changedProperties.has('includedGroups')) {
      this.includedGroupPage = this.groupsPage.page;
    }
  }

  override render() {
    return html`
      <div class="main membersPage">
        <div
          id="loading"
          class="loadingState"
          role="status"
          ?hidden=${!this.loading}
        >
          Loading...
        </div>
        <div id="loadedContent" ?hidden=${this.loading}>
          ${this.renderHeading()}
          <div id="form">
            ${this.renderMembersCard()} ${this.renderIncludedGroupsCard()}
          </div>
        </div>
      </div>
      <dialog id="modal" tabindex="-1">
        <gr-confirm-delete-item-dialog
          class="confirmDialog"
          .item=${this.itemName}
          .itemTypeName=${this.computeItemTypeName(this.itemType)}
          @confirm=${this.handleDeleteConfirm}
          @cancel=${this.handleConfirmDialogCancel}
        ></gr-confirm-delete-item-dialog>
      </dialog>
    `;
  }

  private renderHeading() {
    return html`
      <header class="pageHeading">
        <gr-icon icon="person" aria-hidden="true"></gr-icon>
        <h1 id="Title">Members</h1>
        <p>Manage group members and included groups.</p>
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

  private renderButtonContent(
    icon: string,
    label: string,
    mobileLabel?: string
  ) {
    return html`
      <span class="buttonContent">
        <gr-icon icon=${icon} aria-hidden="true"></gr-icon>
        ${
          mobileLabel === undefined
            ? html`<span>${label}</span>`
            : html`
              <span class="desktopAddLabel">${label}</span>
              <span class="mobileAddLabel">${mobileLabel}</span>
            `
        }
      </span>
    `;
  }

  private renderListToolbar(type: ItemType) {
    const isMember = type === ItemType.MEMBER;
    const filter = isMember ? this.memberFilter : this.includedGroupFilter;
    const adding = isMember ? this.addingMember : this.addingIncludedGroup;
    const label = isMember ? 'Search members' : 'Search included groups';
    const filterId = isMember ? 'memberFilter' : 'includedGroupFilter';
    const addLabel = isMember ? 'Add member' : 'Add group';
    return html`
      <div class="listToolbar ${this.canModify ? '' : 'readOnly'}">
        <md-outlined-text-field
          id=${filterId}
          class="listFilter"
          aria-label=${label}
          placeholder=${label}
          .value=${filter}
          has-leading-icon
          ?has-trailing-icon=${!!filter}
          @input=${(e: Event) =>
            this.setFilter(
              type,
              (e.currentTarget as MdOutlinedTextField).value
            )}
        >
          <gr-icon
            slot="leading-icon"
            icon="search"
            aria-hidden="true"
          ></gr-icon>
          ${
            filter
              ? html`
                <md-icon-button
                  slot="trailing-icon"
                  class="clearFilterButton"
                  aria-label=${
                    isMember
                      ? 'Clear member search'
                      : 'Clear included group search'
                  }
                  title="Clear search"
                  @click=${() => {
                    this.setFilter(type, '');
                    this.shadowRoot?.getElementById(filterId)?.focus();
                  }}
                >
                  <gr-icon icon="close" aria-hidden="true"></gr-icon>
                </md-icon-button>
              `
              : nothing
          }
        </md-outlined-text-field>
        ${
          this.canModify
            ? html`
              <md-outlined-button
                class="toggleAddButton"
                aria-label=${
                  adding ? `Cancel ${addLabel.toLowerCase()}` : addLabel
                }
                aria-expanded=${adding ? 'true' : 'false'}
                aria-controls=${isMember ? 'addMemberRow' : 'addGroupRow'}
                has-icon
                @click=${() => this.toggleAdd(type)}
              >
                <gr-icon
                  slot="icon"
                  icon=${
                    adding ? 'close' : isMember ? 'person_add' : 'group_add'
                  }
                  aria-hidden="true"
                ></gr-icon>
                <span class="desktopAddLabel"
                  >${adding ? 'Cancel' : addLabel}</span
                >
                <span class="mobileAddLabel">${adding ? 'Cancel' : 'Add'}</span>
              </md-outlined-button>
            `
            : nothing
        }
      </div>
    `;
  }

  private renderListFooter<T>(type: ItemType, list: ListPage<T>) {
    const {count, total, page, pageCount} = list;
    const start = count ? (page - 1) * ITEMS_PER_PAGE + 1 : 0;
    const end = Math.min(page * ITEMS_PER_PAGE, count);
    const firstPage = Math.max(1, Math.min(page - 1, pageCount - 2));
    const pageNumbers = Array.from(
      {length: Math.min(3, pageCount)},
      (_, index) => firstPage + index
    );
    return html`
      <div class="listFooter">
        <span class="resultCount" role="status">
          ${
            count
              ? `Showing ${start} – ${end} of ${count}`
              : 'Showing 0 results'
          }
          ${count !== total ? `(filtered from ${total})` : ''}
        </span>
        ${
          count
            ? html`
              <nav
                class="pagination"
                aria-label=${
                  type === ItemType.MEMBER
                    ? 'Group members pagination'
                    : 'Included groups pagination'
                }
              >
                <md-outlined-button
                  class="pageButton"
                  ?disabled=${page === 1}
                  aria-label="Previous page"
                  has-icon
                  @click=${() => this.setPage(type, page - 1)}
                >
                  <gr-icon
                    slot="icon"
                    icon="chevron_left"
                    aria-hidden="true"
                  ></gr-icon>
                  Previous
                </md-outlined-button>
                ${pageNumbers.map(number =>
                  number === page
                    ? html`
                        <span
                          class="pageNumber"
                          aria-current="page"
                          aria-label=${`Page ${page} of ${pageCount}`}
                          >${number}</span
                        >
                      `
                    : html`
                        <md-outlined-button
                          class="pageButton pageNumber"
                          aria-label=${`Go to page ${number} of ${pageCount}`}
                          @click=${() => this.setPage(type, number)}
                          >${number}</md-outlined-button
                        >
                      `
                )}
                <span
                  class="mobilePageNumber"
                  aria-current="page"
                  aria-label=${`Page ${page} of ${pageCount}`}
                  >${page} / ${pageCount}</span
                >
                <md-outlined-button
                  class="pageButton"
                  ?disabled=${page === pageCount}
                  aria-label="Next page"
                  trailing-icon
                  @click=${() => this.setPage(type, page + 1)}
                >
                  Next
                  <gr-icon
                    slot="icon"
                    icon="chevron_right"
                    aria-hidden="true"
                  ></gr-icon>
                </md-outlined-button>
              </nav>
            `
            : nothing
        }
      </div>
    `;
  }

  private renderMembersCard() {
    const list = this.membersPage;
    const members = this.groupMembers ?? [];
    return html`
      <section class="memberCard" aria-labelledby="members">
        <header class="cardHeading">
          ${this.renderSectionIcon('group')}
          <div class="cardHeadingContent">
            <div class="cardHeadingTitle">
              <h2 id="members">Group members</h2>
              <span class="itemCount"
                >${`${members.length} ${members.length === 1 ? 'member' : 'members'}`}</span
              >
            </div>
            <p>Add individual users to this group.</p>
          </div>
        </header>
        ${this.renderListToolbar(ItemType.MEMBER)}
        <div
          id="addMemberRow"
          class="addRow"
          ?hidden=${!this.canModify || !this.addingMember}
        >
          <gr-autocomplete
            id="groupMemberSearchInput"
            aria-label="Name or email address"
            .text=${this.groupMemberSearchName ?? ''}
            .value=${`${this.groupMemberSearchId ?? ''}`}
            .query=${this.queryMembers}
            .verticalOffset=${FIELD_HEIGHT + 1}
            .showBlueFocusBorder=${true}
            placeholder="Name or email address"
            @text-changed=${this.handleGroupMemberTextChanged}
            @value-changed=${this.handleGroupMemberValueChanged}
          ></gr-autocomplete>
          <gr-button
            id="saveGroupMember"
            class="addButton"
            primary
            aria-label="Add member"
            ?disabled=${!this.groupMemberSearchId}
            @click=${this.handleSavingGroupMember}
          >
            ${this.renderButtonContent('person_add', 'Add member', 'Add')}
          </gr-button>
        </div>
        <div class="memberList">
          ${
            list.count
              ? html`
                <table
                  id="groupMembers"
                  class="memberTable"
                  role="table"
                  aria-label="Group members"
                >
                  <thead role="rowgroup">
                    <tr class="headerRow" role="row">
                      <th class="nameHeader" scope="col">Name</th>
                      <th class="emailAddressHeader" scope="col">
                        Email address
                      </th>
                      <th
                        class="deleteHeader"
                        scope="col"
                        ?hidden=${!this.canModify}
                      >
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody role="rowgroup">
                    ${list.rows.map(({item, index}) =>
                      this.renderGroupMember(item, index)
                    )}
                  </tbody>
                </table>
              `
              : members.length
              ? this.renderEmptyState(
                  'search',
                  'No matching members',
                  'Try a different name, username or email address.',
                  true
                )
              : this.renderEmptyState(
                  'group',
                  'No group members',
                  'Users added here will appear in this list.'
                )
          }
        </div>
        ${this.renderListFooter(ItemType.MEMBER, list)}
      </section>
    `;
  }

  private renderIncludedGroupsCard() {
    const list = this.groupsPage;
    const groups = this.includedGroups ?? [];
    return html`
      <section class="memberCard" aria-labelledby="includedGroupsHeading">
        <header class="cardHeading">
          ${this.renderSectionIcon('groups')}
          <div class="cardHeadingContent">
            <div class="cardHeadingTitle">
              <h2 id="includedGroupsHeading">Included groups</h2>
              <span class="itemCount"
                >${`${groups.length} ${groups.length === 1 ? 'group' : 'groups'}`}</span
              >
            </div>
            <p>Include members of other groups in this group.</p>
          </div>
        </header>
        ${this.renderListToolbar(ItemType.INCLUDED_GROUP)}
        <div
          id="addGroupRow"
          class="addRow"
          ?hidden=${!this.canModify || !this.addingIncludedGroup}
        >
          <gr-autocomplete
            id="includedGroupSearchInput"
            aria-label="Group name"
            .text=${this.includedGroupSearchName ?? ''}
            .value=${this.includedGroupSearchId ?? ''}
            .query=${this.queryIncludedGroup}
            .verticalOffset=${FIELD_HEIGHT + 1}
            .showBlueFocusBorder=${true}
            placeholder="Group name"
            @text-changed=${this.handleIncludedGroupTextChanged}
            @value-changed=${this.handleIncludedGroupValueChanged}
          ></gr-autocomplete>
          <gr-button
            id="saveIncludedGroups"
            class="addButton"
            primary
            aria-label="Add group"
            ?disabled=${!this.includedGroupSearchId}
            @click=${this.handleSavingIncludedGroups}
          >
            ${this.renderButtonContent('group_add', 'Add group', 'Add')}
          </gr-button>
        </div>
        <div class="memberList">
          ${
            list.count
              ? html`
                <table
                  id="includedGroups"
                  class="memberTable"
                  role="table"
                  aria-label="Included groups"
                >
                  <thead role="rowgroup">
                    <tr class="headerRow" role="row">
                      <th class="groupNameHeader" scope="col">Group name</th>
                      <th class="descriptionHeader" scope="col">Description</th>
                      <th
                        class="deleteIncludedHeader"
                        scope="col"
                        ?hidden=${!this.canModify}
                      >
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody role="rowgroup">
                    ${list.rows.map(({item, index}) =>
                      this.renderIncludedGroup(item, index)
                    )}
                  </tbody>
                </table>
              `
              : groups.length
              ? this.renderEmptyState(
                  'search',
                  'No matching included groups',
                  'Try a different group name or description.',
                  true
                )
              : this.renderEmptyState(
                  'groups',
                  'No included groups',
                  'Groups added here will appear in this list.'
                )
          }
        </div>
        ${this.renderListFooter(ItemType.INCLUDED_GROUP, list)}
      </section>
    `;
  }

  private renderEmptyState(
    icon: string,
    title: string,
    description: string,
    showDescription = this.canModify
  ) {
    return html`
      <div class="emptyState" role="status">
        <gr-icon icon=${icon} aria-hidden="true"></gr-icon>
        <strong>${title}</strong>
        ${showDescription ? html`<p>${description}</p>` : nothing}
      </div>
    `;
  }

  private renderGroupMember(member: AccountInfo, index: number) {
    return html`
      <tr class="memberRow" role="row">
        <td class="nameColumn" role="cell">
          <span class="memberIdentity">
            <span class="memberAvatar" aria-hidden="true">
              <gr-icon icon="person"></gr-icon>
            </span>
            <gr-account-label .account=${member} clickable></gr-account-label>
          </span>
        </td>
        <td
          class="detailColumn secondaryValue"
          role="cell"
          ?data-empty=${!member.email}
        >
          ${member.email || '—'}
        </td>
        <td class="deleteColumn" role="cell" ?hidden=${!this.canModify}>
          <gr-button
            class="deleteMembersButton removeButton"
            link
            data-index=${index}
            aria-label="Remove member"
            @click=${this.handleDeleteMember}
          >
            ${this.renderButtonContent('delete', 'Remove')}
          </gr-button>
        </td>
      </tr>
    `;
  }

  private renderIncludedGroup(group: GroupInfo, index: number) {
    return html`
      <tr class="memberRow" role="row">
        <td class="nameColumn" role="cell">
          ${this.renderIncludedGroupIdentity(group)}
        </td>
        <td
          class="detailColumn secondaryValue"
          role="cell"
          ?data-empty=${!group.description}
        >
          ${group.description || '—'}
        </td>
        <td class="deleteColumn" role="cell" ?hidden=${!this.canModify}>
          <gr-button
            class="deleteIncludedGroupButton removeButton"
            link
            data-index=${index}
            aria-label="Remove included group"
            @click=${this.handleDeleteIncludedGroup}
          >
            ${this.renderButtonContent('delete', 'Remove')}
          </gr-button>
        </td>
      </tr>
    `;
  }

  private renderIncludedGroupIdentity(group: GroupInfo) {
    const content = html`
      <span class="memberAvatar" aria-hidden="true">
        <gr-icon icon="groups"></gr-icon>
      </span>
      <span class="includedGroupName">${group.name}</span>
    `;
    const url = this.computeGroupUrl(group.url);
    if (url) {
      return html`
        <a
          class="memberIdentity"
          href=${url}
          rel="noopener"
        >
          ${content}
        </a>
      `;
    }

    return html`<span class="memberIdentity">${content}</span>`;
  }

  private setFilter(type: ItemType, filter: string) {
    if (type === ItemType.MEMBER) {
      this.memberFilter = filter;
      this.memberPage = 1;
    } else {
      this.includedGroupFilter = filter;
      this.includedGroupPage = 1;
    }
  }

  private setPage(type: ItemType, page: number) {
    if (type === ItemType.MEMBER) {
      this.memberPage = page;
    } else {
      this.includedGroupPage = page;
    }
  }

  private toggleAdd(type: ItemType) {
    if (!this.canModify) return;
    if (type === ItemType.MEMBER) {
      this.addingMember = !this.addingMember;
      if (!this.addingMember) {
        this.groupMemberSearchName = '';
        this.groupMemberSearchId = undefined;
      }
    } else {
      this.addingIncludedGroup = !this.addingIncludedGroup;
      if (!this.addingIncludedGroup) {
        this.includedGroupSearchName = '';
        this.includedGroupSearchId = '';
      }
    }
  }

  getAccountSuggestions(
    input: string,
    config?: ServerInfo,
    canSee?: NumericChangeId,
    filterActive = false
  ) {
    return this.restApiService
      .queryAccounts(
        input,
        SUGGESTIONS_LIMIT,
        canSee,
        filterActive,
        throwingErrorCallback
      )
      .then(accounts => {
        if (!accounts) return [];
        const accountSuggestions = [];
        for (const account of accounts) {
          accountSuggestions.push({
            name: getAccountDisplayName(config, account),
            value: account._account_id?.toString(),
          });
        }
        return accountSuggestions;
      });
  }

  /* private but used in test */
  async loadGroupDetails() {
    const groupId = this.groupId;
    this.requestedGroupId = groupId;
    const loadId = ++this.loadId;
    this.loadedGroupId = undefined;
    this.groupName = undefined;
    this.groupMembers = undefined;
    this.includedGroups = undefined;
    this.groupOwner = false;
    this.isAdmin = false;
    this.memberFilter = '';
    this.includedGroupFilter = '';
    this.memberPage = 1;
    this.includedGroupPage = 1;
    this.addingMember = false;
    this.addingIncludedGroup = false;
    this.groupMemberSearchId = undefined;
    this.groupMemberSearchName = '';
    this.includedGroupSearchId = '';
    this.includedGroupSearchName = '';
    this.itemId = undefined;
    this.itemType = undefined;
    this.itemName = undefined;
    this.modal?.close();
    this.loading = !!groupId;
    if (!groupId) return;

    const isCurrent = () => this.groupId === groupId && this.loadId === loadId;
    const errFn: ErrorCallback = response => {
      if (isCurrent()) firePageError(response);
    };
    try {
      const config = await this.restApiService.getGroupConfig(groupId, errFn);
      if (!isCurrent() || !config?.name) return;
      const name = config.name;
      const [isAdmin, isOwner, members, includedGroups] = await Promise.all([
        this.restApiService.getIsAdmin(),
        this.restApiService.getIsGroupOwner(name),
        this.restApiService.getGroupMembers(name),
        this.restApiService.getIncludedGroup(name),
      ]);
      if (!isCurrent()) return;
      this.groupName = name;
      this.isAdmin = !!isAdmin;
      this.groupOwner = !!isOwner;
      this.groupMembers = members;
      this.includedGroups = includedGroups;
      this.loadedGroupId = groupId;
    } catch {
      if (isCurrent()) fireAlert(this, 'Unable to load group members.');
    } finally {
      if (isCurrent()) this.loading = false;
    }
  }

  /* private but used in test */
  computeGroupUrl(value?: string) {
    const url = getSafeAdminWebLinkUrl(value);
    if (!url) return;

    const r = new RegExp(URL_REGEX, 'i');
    if (r.test(url)) {
      return url;
    }

    // For GWT compatibility
    if (url.startsWith('#')) {
      return getBaseUrl() + url.slice(1);
    }
    return getBaseUrl() + url;
  }

  /* private but used in test */
  handleSavingGroupMember() {
    const groupId = this.groupId;
    const groupName = this.groupName;
    const loadId = this.loadId;
    const isCurrent = () =>
      this.groupId === groupId &&
      this.loadedGroupId === groupId &&
      this.loadId === loadId;
    if (!groupName || !isCurrent()) {
      return Promise.reject(new Error('group name undefined'));
    }
    return this.restApiService
      .saveGroupMember(groupName, this.groupMemberSearchId as AccountId)
      .then(config => {
        if (!config || !isCurrent()) {
          return;
        }
        this.restApiService.getGroupMembers(groupName).then(members => {
          if (isCurrent()) this.groupMembers = members;
        });
        this.groupMemberSearchName = '';
        this.groupMemberSearchId = undefined;
        this.addingMember = false;
      });
  }

  /* private but used in test */
  handleDeleteConfirm() {
    const groupId = this.groupId;
    const groupName = this.groupName;
    const loadId = this.loadId;
    const isCurrent = () =>
      this.groupId === groupId &&
      this.loadedGroupId === groupId &&
      this.loadId === loadId;
    if (!groupName || !isCurrent()) {
      return Promise.reject(new Error('group name undefined'));
    }
    if (this.itemType === ItemType.MEMBER) {
      return this.restApiService
        .deleteGroupMember(groupName, this.itemId! as AccountId)
        .then(itemDeleted => {
          if (itemDeleted.status === 204 && isCurrent()) {
            this.modal.close();
            this.restApiService.getGroupMembers(groupName).then(members => {
              if (isCurrent()) this.groupMembers = members;
            });
          }
        });
    } else if (this.itemType === ItemType.INCLUDED_GROUP) {
      return this.restApiService
        .deleteIncludedGroup(groupName, this.itemId! as GroupId)
        .then(itemDeleted => {
          if (
            (itemDeleted.status === 204 || itemDeleted.status === 205) &&
            isCurrent()
          ) {
            this.modal.close();
            this.restApiService
              .getIncludedGroup(groupName)
              .then(includedGroup => {
                if (isCurrent()) this.includedGroups = includedGroup;
              });
          }
        });
    }
    return Promise.reject(new Error('Unrecognized item type'));
  }

  /* private but used in test */
  computeItemTypeName(itemType?: ItemType): string {
    if (itemType === undefined) return '';
    switch (itemType) {
      case ItemType.INCLUDED_GROUP:
        return 'Included Group';
      case ItemType.MEMBER:
        return 'Member';
      default:
        assertNever(itemType, 'unknown item type: ${itemType}');
    }
  }

  private handleConfirmDialogCancel() {
    this.modal.close();
  }

  private handleDeleteMember(e: Event) {
    if (!this.groupMembers) return;

    const el = e.currentTarget as GrButton;
    const index = Number(el.getAttribute('data-index')!);
    const keys = this.groupMembers[index];
    if (!keys) return;
    const item =
      keys.username || keys.name || keys.email || keys._account_id?.toString();
    if (!item) return;
    this.itemName = item;
    this.itemId = keys._account_id;
    this.itemType = ItemType.MEMBER;
    this.modal.showModal();
  }

  /* private but used in test */
  handleSavingIncludedGroups() {
    const groupId = this.groupId;
    const groupName = this.groupName;
    const loadId = this.loadId;
    const isCurrent = () =>
      this.groupId === groupId &&
      this.loadedGroupId === groupId &&
      this.loadId === loadId;
    if (!groupName || !isCurrent() || !this.includedGroupSearchId) {
      return Promise.reject(
        new Error('group name or includedGroupSearchId undefined')
      );
    }
    return this.restApiService
      .saveIncludedGroup(
        groupName,
        this.includedGroupSearchId.replace(/\+/g, ' ') as GroupId,
        (errResponse, err) => {
          if (errResponse) {
            if (errResponse.status === 404) {
              fireAlert(this, SAVING_ERROR_TEXT);
              return;
            }
            throw Error(errResponse.statusText);
          }
          throw err;
        }
      )
      .then(config => {
        if (!config || !isCurrent()) {
          return;
        }
        this.restApiService.getIncludedGroup(groupName).then(includedGroup => {
          if (isCurrent()) this.includedGroups = includedGroup;
        });
        this.includedGroupSearchName = '';
        this.includedGroupSearchId = '';
        this.addingIncludedGroup = false;
      });
  }

  private handleDeleteIncludedGroup(e: Event) {
    if (!this.includedGroups) return;

    const el = e.currentTarget as GrButton;
    const index = Number(el.getAttribute('data-index')!);
    const keys = this.includedGroups[index];
    if (!keys) return;

    const id = decodeURIComponent(keys.id).replace(/\+/g, ' ') as GroupId;
    const name = keys.name;
    const item = name || id;
    if (!item) return;
    this.itemName = item;
    this.itemId = id;
    this.itemType = ItemType.INCLUDED_GROUP;
    this.modal.showModal();
  }

  /* private but used in test */
  getGroupSuggestions(input: string) {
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
          groups.push({name, value: decodeURIComponent(group.id)});
        }
        return groups;
      });
  }

  private handleGroupMemberTextChanged(e: ValueChangedEvent) {
    if (this.loading) return;
    this.groupMemberSearchName = e.detail.value;
  }

  private handleGroupMemberValueChanged(e: ValueChangedEvent<number>) {
    if (this.loading) return;
    this.groupMemberSearchId = e.detail.value;
  }

  private handleIncludedGroupTextChanged(e: ValueChangedEvent) {
    if (this.loading) return;
    this.includedGroupSearchName = e.detail.value;
  }

  private handleIncludedGroupValueChanged(e: ValueChangedEvent) {
    if (this.loading) return;
    this.includedGroupSearchId = e.detail.value;
  }
}
