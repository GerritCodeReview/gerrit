/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../shared/gr-account-label/gr-account-label';
import '../../shared/gr-date-formatter/gr-date-formatter';
import '../../shared/gr-icon/gr-icon';
import '../../shared/gr-list-view/gr-list-view';
import {ListLayoutController} from '../../shared/gr-list-view/gr-list-view';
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
import {css, html, LitElement, PropertyValues} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {createGroupUrl} from '../../../models/views/group';
import {getAccountDisplayName} from '../../../utils/display-name-util';
import {resolve} from '../../../models/dependency';
import {configModelToken} from '../../../models/config/config-model';
import {subscribe} from '../../lit/subscription-controller';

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

/** Normalise whitespace and punctuation used in formatted dates. */
function normalizeSearch(value: string) {
  return value.toLowerCase().replace(/,/g, ' ').replace(/\s+/g, ' ').trim();
}

/** Gerrit timestamps are UTC unless an explicit offset is present. */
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

declare global {
  interface HTMLElementTagNameMap {
    'gr-group-audit-log': GrGroupAuditLog;
  }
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

  constructor() {
    super();
    new ListLayoutController(this);
    subscribe(
      this,
      () => this.getConfigModel().serverConfig$,
      config => {
        this.serverConfig = config;
      }
    );
  }

  override connectedCallback() {
    super.connectedCallback();
    fireTitleChange('Audit Log');
  }

  static override get styles() {
    return [
      sharedStyles,
      css`
        :host {
          --repo-list-inline-padding: 12px;
          --list-create-container-display: none;
          --audit-surface: var(--background-color-primary);
          --audit-divider: var(--border-color);
          --audit-avatar-size: calc(var(--line-height-normal) - 2px);
          --audit-header: color-mix(
            in srgb,
            var(--audit-surface) 94%,
            var(--primary-text-color)
          );
          --audit-hover: color-mix(
            in srgb,
            var(--audit-surface) 97%,
            var(--primary-text-color)
          );
          --audit-shadow: 0 1px 3px
            color-mix(in srgb, var(--primary-text-color) 12%, transparent);
          --audit-added: var(--positive-green-text-color, #318653);
          --audit-removed: var(--negative-red-text-color, #b3261e);
          box-sizing: border-box;
          display: block;
          max-width: 100%;
          min-width: 0;
          padding: 0 var(--repo-list-inline-padding) 16px;
          width: 100%;
        }
        .pageHeading {
          align-items: center;
          display: var(--admin-detail-heading-display, grid);
          column-gap: 10px;
          row-gap: 4px;
          grid-template-columns: auto minmax(0, 1fr);
          min-width: 0;
        }
        .pageHeading > gr-icon {
          --gr-icon-size: 24px;
          color: var(--primary-text-color);
          grid-column: 1;
          grid-row: 1;
        }
        .pageHeading h1,
        .pageHeading p {
          grid-column: 2;
          margin: 0;
          min-width: 0;
          overflow-wrap: anywhere;
        }
        .pageHeading h1 {
          color: var(--primary-text-color);
          font-size: 24px;
          font-weight: var(--font-weight-bold, 700);
          line-height: 32px;
          grid-row: 1;
        }
        .pageHeading p {
          color: var(--deemphasized-text-color);
          font-size: 13px;
          line-height: 20px;
          grid-row: 2;
        }
        .genericList {
          border-collapse: collapse;
          border-spacing: 0;
          box-sizing: border-box;
          width: 100%;
        }
        th,
        td {
          box-sizing: border-box;
          min-width: 0;
          text-align: start;
          vertical-align: middle;
          overflow-wrap: anywhere;
        }
        .fieldLabel {
          display: none;
        }
        .identity {
          align-items: center;
          display: flex;
          flex-wrap: wrap;
          gap: 2px 4px;
          min-width: 0;
          overflow-wrap: anywhere;
        }
        .accountIdentity {
          align-items: center;
          display: inline-flex;
          max-width: 100%;
          min-width: 0;
          position: relative;
        }
        .accountIdentity gr-account-label {
          min-width: 0;
          max-width: 100%;
        }
        .groupIdentity {
          align-items: center;
          display: inline-flex;
          gap: 4px;
          justify-self: start;
          max-width: 100%;
          min-width: 0;
        }
        .accountAvatar,
        .groupAvatar {
          align-items: center;
          background-color: color-mix(
            in srgb,
            var(--audit-surface) 90%,
            var(--primary-text-color)
          );
          border-radius: 50%;
          color: var(--deemphasized-text-color);
          display: inline-flex;
          flex: none;
          height: var(--audit-avatar-size);
          justify-content: center;
          width: var(--audit-avatar-size);
        }
        .accountAvatar gr-icon,
        .groupAvatar gr-icon {
          --gr-icon-size: 14px;
          color: inherit;
        }
        /* Keep the fallback within the account name's link and hovercard
           target without introducing another link. */
        .accountAvatar {
          inset-inline-start: 0;
          pointer-events: none;
          position: absolute;
          z-index: 1;
        }
        .accountIdentity:has(> gr-account-label[avatarshown]) > .accountAvatar {
          display: none;
        }
        .accountIdentity
          gr-account-label:not([avatarshown])::part(gr-account-label-text) {
          padding-inline-start: calc(var(--audit-avatar-size) + 3px);
          min-height: var(--audit-avatar-size);
        }
        .groupName {
          min-width: 0;
          overflow-wrap: anywhere;
        }
        .accountId {
          color: var(--deemphasized-text-color);
          font-size: 12px;
        }
        a {
          color: var(--primary-text-color);
          text-decoration: none;
          overflow-wrap: anywhere;
        }
        .groupIdentity:hover .groupName {
          text-decoration: underline;
        }
        .auditType,
        .eventType {
          overflow-wrap: normal;
          white-space: nowrap;
          word-break: normal;
        }
        .eventType {
          align-items: center;
          display: inline-flex;
          font-size: 13px;
          font-weight: var(--font-weight-medium, 500);
          gap: 8px;
          width: max-content;
          max-width: none;
        }
        .eventTypeLabel {
          flex: 0 0 auto;
          white-space: nowrap;
        }
        .eventType::before {
          background: currentColor;
          border-radius: 50%;
          content: '';
          flex: 0 0 8px;
          height: 8px;
          width: 8px;
        }
        .eventType.added {
          color: var(--audit-added);
        }
        .eventType.removed {
          color: var(--audit-removed);
        }
        .resultCount {
          color: var(--deemphasized-text-color);
          font-size: 12px;
          padding: 12px 16px;
          border-block-start: 1px solid var(--audit-divider);
        }
        .message td {
          color: var(--deemphasized-text-color);
          padding: 32px 16px;
          text-align: center;
        }
        .emptyState {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
        }
        .emptyState gr-icon {
          --gr-icon-size: 28px;
        }
        .emptyState p {
          margin: 0;
        }

        /* Desktop table, matching the modern plugin list. */
        :host([desktop-layout]) {
          --repo-list-inline-padding: 28px;
          padding-block: 32px 24px;
        }
        :host([desktop-layout]) .pageHeading {
          column-gap: var(--spacing-m);
        }
        :host([desktop-layout]) .pageHeading > gr-icon {
          --gr-icon-size: 28px;
        }
        :host([desktop-layout]) .pageHeading h1 {
          font-size: 26px;
          line-height: 34px;
        }
        :host([desktop-layout]) .pageHeading p {
          font-size: 14px;
        }
        :host([desktop-layout]) .genericList {
          table-layout: fixed;
          background: var(--audit-surface);
        }
        :host([desktop-layout]) th {
          background: var(--audit-header);
          font-size: 13px;
          font-weight: var(--font-weight-medium, 500);
          padding: 14px 16px;
        }
        :host([desktop-layout]) th.date {
          width: 20%;
        }
        :host([desktop-layout]) th.auditType {
          width: 15%;
        }
        :host([desktop-layout]) td {
          padding: 12px 16px;
          border-block-end: 1px solid var(--audit-divider);
          font-size: 14px;
          line-height: 22px;
        }
        :host([desktop-layout]) tr:last-child td {
          border-block-end: none;
        }
        :host([desktop-layout]) tr.table:hover {
          background: var(--audit-hover);
        }
        :host([desktop-layout]) .message td {
          padding: 32px 16px;
        }
        :host([compact-desktop-layout]) {
          --repo-list-inline-padding: 16px;
        }

        /* Mobile cards: no horizontal scrolling or squeezed columns. */
        :host(:not([desktop-layout])) {
          padding-block-start: 12px;
        }
        :host(:not([desktop-layout])) gr-list-view {
          --admin-list-filter-bottom-spacing: 12px;
        }
        :host(:not([desktop-layout])) .genericList,
        :host(:not([desktop-layout])) tbody {
          display: block;
          width: 100%;
        }
        :host(:not([desktop-layout])) thead {
          display: none;
        }
        :host(:not([desktop-layout])) tr.table {
          background: var(--audit-surface);
          border: 1px solid var(--audit-divider);
          border-radius: 12px;
          box-shadow: var(--audit-shadow);
          box-sizing: border-box;
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto;
          gap: 12px;
          padding: 14px;
          margin-block-end: 12px;
        }
        :host(:not([desktop-layout])) tr.table:last-child {
          margin-block-end: 0;
        }
        :host(:not([desktop-layout])) td {
          display: block;
          border: 0;
          padding: 0;
          font-size: 14px;
          line-height: 20px;
        }
        :host(:not([desktop-layout])) td.date {
          grid-column: 1;
          grid-row: 1;
          font-weight: var(--font-weight-medium, 500);
        }
        :host(:not([desktop-layout])) td.auditType {
          grid-column: 2;
          grid-row: 1;
          justify-self: end;
        }
        :host(:not([desktop-layout])) td.member,
        :host(:not([desktop-layout])) td.by-user {
          align-items: start;
          display: grid;
          grid-column: 1 / -1;
          grid-template-columns: 64px minmax(0, 1fr);
          gap: 8px;
        }
        :host(:not([desktop-layout])) td.member {
          border-block-start: 1px solid var(--audit-divider);
          padding-block-start: 12px;
        }
        :host(:not([desktop-layout])) .fieldLabel {
          display: block;
          color: var(--deemphasized-text-color);
          font-size: 12px;
        }
        :host(:not([desktop-layout])) .message {
          display: block;
          border: 1px solid var(--audit-divider);
          background: var(--audit-surface);
          border-radius: 12px;
        }
        :host(:not([desktop-layout])) .message td {
          padding: 32px 16px;
        }
        :host(:not([desktop-layout])) .resultCount {
          border: 0;
          padding: 12px 0 0;
          text-align: center;
        }
        :host([narrow-layout]) {
          --repo-list-inline-padding: 8px;
        }
        :host([narrow-layout]) tr.table {
          padding: 12px;
        }
      `,
    ];
  }

  override render() {
    const matches = this.getFilteredAuditLog();
    const entries = matches.slice(this.offset, this.offset + ITEMS_PER_PAGE);
    return html`
      <gr-list-view
        modern-layout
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
            class="eventType ${type === 'Added'
              ? 'added'
              : type === 'Removed'
              ? 'removed'
              : ''}"
          >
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

  override willUpdate(changedProperties: PropertyValues) {
    if (changedProperties.has('groupId')) {
      this.filter = '';
      this.offset = 0;
      void this.getAuditLogs();
    }
    if (changedProperties.has('serverConfig')) {
      this.searchIndex = new WeakMap();
      this.offset = 0;
    }
  }

  // Private but used in test.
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

  private itemType(type: string) {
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
  }

  // Private but used in test.
  isGroupEvent(event: GroupAuditEventInfo): event is GroupAuditGroupEventInfo {
    return isGroupAuditGroupEventInfo(event);
  }

  private computeGroupUrl(group?: GroupInfo) {
    if (!group?.id) return '';
    return createGroupUrl({groupId: group.id});
  }

  // Private but used in test.
  getIdForUser(account: AccountInfo) {
    return account._account_id ? ` (${account._account_id})` : '';
  }

  // Private but used in test.
  getNameForGroup(group: GroupInfo) {
    if (group?.name) return group.name;
    if (!group?.id) return '';
    try {
      return decodeURIComponent(group.id);
    } catch {
      return group.id;
    }
  }
}
