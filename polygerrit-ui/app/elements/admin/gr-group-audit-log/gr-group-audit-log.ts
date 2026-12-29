/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {
  groupAuditLogLegacyStyles,
  groupAuditLogStyles,
} from './gr-group-audit-log-styles';
import {ViewportLayoutController} from '../../lit/viewport-layout-controller';
import '../../shared/gr-account-label/gr-account-label';
import '../../shared/gr-date-formatter/gr-date-formatter';
import '../../shared/gr-icon/gr-icon';
import '../../shared/gr-list-view/gr-list-view';
import {
  AccountInfo,
  GroupAuditEventInfo,
  GroupAuditGroupEventInfo,
  GroupId,
  GroupInfo,
  isGroupAuditGroupEventInfo,
  ServerInfo,
} from '../../../types/common';
import {firePageError, fireTitleChange} from '../../../utils/event-util';
import {getAppContext} from '../../../services/app-context';
import {ErrorCallback} from '../../../api/rest';
import {sharedStyles} from '../../../styles/shared-styles';
import {html, LitElement, PropertyValues} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {createGroupUrl} from '../../../models/views/group';
import {getAccountDisplayName} from '../../../utils/display-name-util';
import {resolve} from '../../../models/dependency';
import {configModelToken} from '../../../models/config/config-model';
import {subscribe} from '../../lit/subscription-controller';
import {tableStyles} from '../../../styles/gr-table-styles';
import {KnownExperimentId} from '../../../services/flags/flags';

const ITEMS_PER_PAGE = 30;

const DATE_FORMATTERS = (
  [
    {year: 'numeric', month: 'short', day: 'numeric'},
    {year: 'numeric', month: 'long', day: 'numeric'},
    {year: 'numeric', month: '2-digit', day: '2-digit'},
  ] as Intl.DateTimeFormatOptions[]
).flatMap(options =>
  [undefined, 'en-GB', 'en-US'].map(
    locale => new Intl.DateTimeFormat(locale, options)
  )
);

function normalizeSearch(value: string) {
  return value.toLowerCase().replace(/,/g, ' ').replace(/\s+/g, ' ').trim();
}

function searchableDates(value: string): string[] {
  const iso = value.replace(' ', 'T').replace(/(\.\d{3})\d+/, '$1');
  const date = new Date(/(?:Z|[+-]\d{2}:?\d{2})$/i.test(iso) ? iso : `${iso}Z`);
  if (Number.isNaN(date.getTime())) return [value];
  return [
    value,
    date.toISOString(),
    ...DATE_FORMATTERS.map(formatter => formatter.format(date)),
  ];
}

@customElement('gr-group-audit-log')
export class GrGroupAuditLog extends LitElement {
  @property({type: String})
  groupId?: GroupId;

  @state() private auditLog?: GroupAuditEventInfo[];

  @state() private loading = true;

  @state() private loadError = false;

  @state() private filter = '';

  @state() private offset = 0;

  @state() private serverConfig?: ServerInfo;

  private requestId = 0;

  private searchIndex = new WeakMap<GroupAuditEventInfo, string>();

  private readonly restApiService = getAppContext().restApiService;

  private readonly getConfigModel = resolve(this, configModelToken);

  private get modernLayout() {
    return getAppContext().flagsService.isEnabled(
      KnownExperimentId.ADMIN_MODERN_LAYOUT
    );
  }

  constructor() {
    super();
    if (this.modernLayout) {
      new ViewportLayoutController(this);
      subscribe(
        this,
        () => this.getConfigModel().serverConfig$,
        config => {
          this.serverConfig = config;
        }
      );
    }
  }

  static override get styles() {
    return [
      sharedStyles,
      tableStyles,
      groupAuditLogLegacyStyles,
      groupAuditLogStyles,
    ];
  }

  override connectedCallback() {
    this.toggleAttribute('modern-layout', this.modernLayout);
    super.connectedCallback();
    fireTitleChange('Audit Log');
  }

  override willUpdate(changedProperties: PropertyValues) {
    if (changedProperties.has('groupId')) {
      if (this.modernLayout) {
        this.filter = '';
        this.offset = 0;
        void this.getAuditLogs();
      } else {
        this.legacyGetAuditLogs();
      }
    }
    if (this.modernLayout) {
      if (changedProperties.has('serverConfig')) {
        this.searchIndex = new WeakMap();
        this.offset = 0;
      }
    }
  }

  override render() {
    return this.modernLayout
      ? this.renderModernLayout()
      : this.renderLegacyLayout();
  }

  private renderModernLayout() {
    const matches = this.getFilteredAuditLog();
    const entries = matches.slice(this.offset, this.offset + ITEMS_PER_PAGE);
    return html`
      <gr-list-view
        ?modern-layout=${this.modernLayout}
        local-filter
        local-pagination
        .filterPlaceholder=${'Filter by date, member or user'}
        .filter=${this.filter}
        .items=${matches}
        .itemsPerPage=${ITEMS_PER_PAGE}
        .offset=${this.offset}
        .loading=${this.loading}
        @local-filter-changed=${this.handleFilterChanged}
        @local-page-changed=${this.handlePageChanged}
      >
        <header class="pageHeading" slot="heading">
          <gr-icon icon="history" aria-hidden="true"></gr-icon>
          <h1>Audit log</h1>
          <p>View the history of membership changes in this group.</p>
        </header>
        <table id="list" class="genericList" aria-label="Group audit log">
          <thead>
            <tr class="headerRow">
              <th scope="col" class="date">Date</th>
              <th scope="col" class="auditType">Type</th>
              <th scope="col" class="member">Member</th>
              <th scope="col" class="by-user">By user</th>
            </tr>
          </thead>
          <tbody>
            ${this.loading
              ? this.renderMessage('Loading…')
              : this.loadError
              ? this.renderMessage('Unable to load audit log.')
              : entries.length
              ? entries.map(event => this.renderAuditLog(event))
              : this.renderMessage(
                  this.filter.trim()
                    ? 'No matching audit events found.'
                    : 'No audit events found.'
                )}
          </tbody>
        </table>
        ${!this.loading && !this.loadError && matches.length
          ? html`
              <div class="resultCount" role="status">
                Showing ${this.offset + 1}–${this.offset + entries.length} of
                ${matches.length} events
              </div>
            `
          : ''}
      </gr-list-view>
    `;
  }

  private renderLegacyLayout() {
    return html`
      <table id="list" class="genericList">
        <tbody>
          <tr class="headerRow">
            <th class="date topHeader">Date</th>
            <th class="type topHeader">Type</th>
            <th class="member topHeader">Member</th>
            <th class="by-user topHeader">By User</th>
          </tr>
          ${this.renderLoading()}
        </tbody>
        ${this.renderAuditLogTable()}
      </table>
    `;
  }

  private renderMessage(message: string) {
    return html`<tr class="message">
      <td colspan="4">
        <div class="emptyState" role="status">
          <gr-icon
            icon=${this.filter.trim() ? 'search' : 'history'}
            aria-hidden="true"
          ></gr-icon>
          <p>${message}</p>
        </div>
      </td>
    </tr>`;
  }

  private renderAccount(account: AccountInfo | null | undefined) {
    if (!account) return html`<span class="identity">Deleted User</span>`;
    return html`
      <span class="identity">
        <span class="accountIdentity">
          <span class="accountAvatar" aria-hidden="true">
            <gr-icon icon="person"></gr-icon>
          </span>
          <gr-account-label .account=${account} clickable></gr-account-label>
        </span>
        <span class="accountId">${this.getIdForUser(account)}</span>
      </span>
    `;
  }

  private renderGroup(group: GroupInfo | null | undefined) {
    if (!group) return html`<span class="identity">Unknown group</span>`;
    return html`
      <a class="groupIdentity" href=${this.computeGroupUrl(group)}>
        <span class="groupAvatar" aria-hidden="true">
          <gr-icon icon="groups"></gr-icon>
        </span>
        <span class="groupName">${this.getNameForGroup(group)}</span>
      </a>
    `;
  }

  private renderAuditLog(audit: GroupAuditEventInfo) {
    const type = this.itemType(audit.type);
    return html`
      <tr class="table">
        <td class="date">
          <gr-date-formatter
            withTooltip
            .dateStr=${audit.date}
          ></gr-date-formatter>
        </td>
        <td class="auditType">
          <span
            class="adminStatus eventType ${type === 'Added'
              ? 'added'
              : type === 'Removed'
              ? 'removed'
              : ''}"
            data-tone=${type === 'Added'
              ? 'positive'
              : type === 'Removed'
              ? 'negative'
              : 'neutral'}
          >
            <gr-icon
              class="adminStatusIcon"
              icon=${type === 'Added'
                ? 'add'
                : type === 'Removed'
                ? 'remove'
                : 'help'}
              aria-hidden="true"
            ></gr-icon>
            <span class="eventTypeLabel">${type}</span>
          </span>
        </td>
        <td class="member">
          <span class="fieldLabel" aria-hidden="true">Member</span>
          ${this.isGroupEvent(audit)
            ? this.renderGroup(audit.member)
            : this.renderAccount(audit.member)}
        </td>
        <td class="by-user">
          <span class="fieldLabel" aria-hidden="true">By user</span>
          ${this.renderAccount(audit.user)}
        </td>
      </tr>
    `;
  }

  private legacyRenderAuditLog(audit: GroupAuditEventInfo) {
    return html`
      <tr class="table">
        <td class="date">
          <gr-date-formatter withTooltip .dateStr=${audit.date}>
          </gr-date-formatter>
        </td>
        <td class="type">${this.itemType(audit.type)}</td>
        <td class="member">
          ${this.isGroupEvent(audit)
            ? html`<a href=${this.computeGroupUrl(audit.member)}
                >${this.getNameForGroup(audit.member)}</a
              >`
            : html`<gr-account-label
                  .account=${audit.member}
                  clickable
                ></gr-account-label
                >${this.getIdForUser(audit.member)}`}
        </td>
        <td class="by-user">
          <gr-account-label clickable .account=${audit.user}></gr-account-label>
          ${this.getIdForUser(audit.user)}
        </td>
      </tr>
    `;
  }

  private renderLoading() {
    if (!this.loading) return;

    return html`
      <tr id="loading" class="loadingMsg loading">
        <td>Loading...</td>
      </tr>
    `;
  }

  private renderAuditLogTable() {
    if (this.loading) return;

    return html`
      <tbody>
        ${this.auditLog?.map(audit => this.legacyRenderAuditLog(audit))}
      </tbody>
    `;
  }

  private handleFilterChanged(event: CustomEvent<string>) {
    this.filter = event.detail;
    this.offset = 0;
  }

  private handlePageChanged(event: CustomEvent<number>) {
    const lastOffset =
      Math.max(
        0,
        Math.ceil(this.getFilteredAuditLog().length / ITEMS_PER_PAGE) - 1
      ) * ITEMS_PER_PAGE;
    this.offset = Math.max(0, Math.min(lastOffset, event.detail));
  }

  private accountSearchText(account: AccountInfo | null | undefined): string[] {
    if (!account) return ['Deleted User'];
    return [
      getAccountDisplayName(this.serverConfig, account),
      account.name ?? '',
      account.display_name ?? '',
      account.username ?? '',
      account.email ?? '',
      String(account._account_id ?? ''),
      ...(!account._account_id ? ['Deleted User'] : []),
    ];
  }

  private getFilteredAuditLog() {
    const terms = normalizeSearch(this.filter).split(' ').filter(Boolean);
    const events = this.auditLog ?? [];
    if (!terms.length) return events;
    return events.filter(event => {
      let searchable = this.searchIndex.get(event);
      if (searchable === undefined) {
        const member = this.isGroupEvent(event)
          ? [this.getNameForGroup(event.member), event.member?.id ?? '']
          : this.accountSearchText(event.member);
        searchable = normalizeSearch(
          [
            ...searchableDates(event.date),
            this.itemType(event.type),
            event.type,
            ...member,
            ...this.accountSearchText(event.user),
          ].join(' ')
        );
        this.searchIndex.set(event, searchable);
      }
      const text = searchable;
      return terms.every(term => text.includes(term));
    });
  }

  async getAuditLogs() {
    const groupId = this.groupId;
    const requestId = ++this.requestId;
    this.auditLog = undefined;
    this.searchIndex = new WeakMap();
    this.loading = !!groupId;
    this.loadError = false;
    this.offset = 0;
    if (!groupId) return;
    const isCurrent = () =>
      this.requestId === requestId && this.groupId === groupId;
    const errFn: ErrorCallback = response => {
      if (!isCurrent()) return;
      this.loadError = true;
      if (response?.status === 404) firePageError(response);
    };
    try {
      const auditLog = await this.restApiService.getGroupAuditLog(
        groupId,
        errFn
      );
      if (isCurrent()) {
        this.auditLog = auditLog ?? [];
        this.loadError ||= auditLog === undefined;
      }
    } catch {
      if (isCurrent()) this.loadError = true;
    } finally {
      if (isCurrent()) this.loading = false;
    }
  }

  // private but used in test
  legacyGetAuditLogs() {
    if (!this.groupId) return;

    const errFn: ErrorCallback = response => {
      firePageError(response);
    };

    this.loading = true;
    return this.restApiService
      .getGroupAuditLog(this.groupId, errFn)
      .then(auditLog => {
        this.auditLog = auditLog ?? [];
      })
      .finally(() => {
        this.loading = false;
      });
  }

  private itemType(type: string) {
    if (this.modernLayout) {
      switch (type) {
        case 'ADD_GROUP':
        case 'ADD_USER':
          return 'Added';
        case 'REMOVE_GROUP':
        case 'REMOVE_USER':
          return 'Removed';
        default:
          return type;
      }
    } else {
      let item;
      switch (type) {
        case 'ADD_GROUP':
        case 'ADD_USER':
          item = 'Added';
          break;
        case 'REMOVE_GROUP':
        case 'REMOVE_USER':
          item = 'Removed';
          break;
        default:
          item = '';
      }
      return item;
    }
  }

  isGroupEvent(event: GroupAuditEventInfo): event is GroupAuditGroupEventInfo {
    return isGroupAuditGroupEventInfo(event);
  }

  private computeGroupUrl(group?: GroupInfo) {
    if (!group?.id) return '';
    return createGroupUrl({groupId: group.id});
  }

  getIdForUser(account: AccountInfo) {
    return account._account_id ? ` (${account._account_id})` : '';
  }

  getNameForGroup(group: GroupInfo) {
    if (this.modernLayout) {
      if (group?.name) return group.name;
      if (!group?.id) return '';
      try {
        return decodeURIComponent(group.id);
      } catch {
        return group.id;
      }
    } else {
      if (group && group.name) {
        return group.name;
      } else if (group && group.id) {
        // The URL encoded id of the member
        return decodeURIComponent(group.id);
      }
      return '';
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gr-group-audit-log': GrGroupAuditLog;
  }
}
