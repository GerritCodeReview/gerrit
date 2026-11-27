/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../shared/gr-dialog/gr-dialog';
import '../../shared/gr-icon/gr-icon';
import '../gr-create-group-dialog/gr-create-group-dialog';
import {ListLayoutController} from '../../shared/gr-list-view/gr-list-view';
import {GroupId, GroupInfo, GroupName} from '../../../types/common';
import {GrCreateGroupDialog} from '../gr-create-group-dialog/gr-create-group-dialog';
import {fireServerError, fireTitleChange} from '../../../utils/event-util';
import {getAppContext} from '../../../services/app-context';
import {sharedStyles} from '../../../styles/shared-styles';
import {materialStyles} from '../../../styles/gr-material-styles';
import {css, html, LitElement, nothing, PropertyValues} from 'lit';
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

const GROUP_SEARCH_OPERATORS = new Set([
  'name',
  'inname',
  'description',
  'owner',
  'uuid',
  'member',
  'subgroup',
  'is',
  'limit',
]);

/**
 * Catch common incomplete or unsupported group queries before sending them.
 * Gerrit remains responsible for parsing and validating the complete query.
 */
export function validateGroupListQuery(filter: string): string | undefined {
  if (filter.trim().startsWith('^') || !filter.includes(':')) {
    return undefined;
  }
  // Keep quoted phrases intact (Gerrit accepts double quotes and braces).
  const tokens =
    filter.match(/"[^"]*"|\{[^{}]*\}|[():]|[^\s"{}():]+|\S/g) ?? [];
  const isValue = (token?: string): token is string =>
    !!token &&
    ![':', '(', ')', 'AND', 'OR', 'NOT', '-', '"', '{', '}'].includes(token);
  const unquote = (value: string) =>
    value.startsWith('"') || value.startsWith('{') ? value.slice(1, -1) : value;
  let depth = 0;
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token === '"' || token === '{' || token === '}') {
      return 'Complete the quoted search value.';
    }
    if (token === '(') {
      depth++;
      continue;
    }
    if (token === ')') {
      if (--depth < 0) return 'Check the parentheses in the search query.';
      continue;
    }
    if (token === ':') {
      return 'Enter a search operator before the colon, such as name:Administrators.';
    }
    if (tokens[i + 1] !== ':') continue;

    const operator = token.replace(/^-/, '');
    if (!GROUP_SEARCH_OPERATORS.has(operator)) {
      return `Unsupported group search operator: ${operator}.`;
    }

    // An unquoted field value can itself contain colons (for example a URL).
    // Consume the complete value, rather than treating each colon as a new
    // search operator.
    i += 2;
    if (!isValue(tokens[i])) return `Enter a value for ${operator}:`;
    let value = unquote(tokens[i]);
    if (!value.trim()) return `Enter a value for ${operator}:`;
    while (tokens[i + 1] === ':') {
      i += 2;
      if (!isValue(tokens[i])) return `Complete the value for ${operator}:`;
      value += `:${unquote(tokens[i])}`;
    }

    if (operator === 'is' && !['visible', 'visibletoall'].includes(value)) {
      return 'Use is:visible or is:visibletoall.';
    }
    if (operator === 'limit' && (!/^\d+$/.test(value) || Number(value) <= 0)) {
      return 'Enter a positive whole number for limit:.';
    }
  }
  if (depth !== 0) return 'Complete the parentheses in the search query.';
  if (['AND', 'OR', 'NOT', '-'].includes(tokens[tokens.length - 1])) {
    return 'Complete the search expression.';
  }
  return undefined;
}

declare global {
  interface HTMLElementTagNameMap {
    'gr-admin-group-list': GrAdminGroupList;
  }
}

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

  constructor() {
    super();
    new ListLayoutController(this);
  }

  override connectedCallback() {
    super.connectedCallback();

    this.getCreateGroupCapability();

    fireTitleChange('Groups');
  }

  static override get styles() {
    return [
      materialStyles,
      sharedStyles,
      modalStyles,
      css`
        :host {
          --group-list-inline-padding: 12px;

          /*
           * Keep the shared gr-list-view heading and
           * administration tabs aligned with the list.
           */
          --repo-list-inline-padding: var(--group-list-inline-padding);

          --group-list-surface: var(--background-color-primary);
          --group-list-accent: var(--link-color);
          --group-list-divider: var(--border-color);
          --group-card-radius: 12px;

          --group-visible-color: #318653;
          --group-restricted-color: var(--deemphasized-text-color);

          --group-list-header-surface: color-mix(
            in srgb,
            var(--group-list-surface) 94%,
            var(--primary-text-color)
          );

          --group-list-hover-surface: color-mix(
            in srgb,
            var(--group-list-surface) 97%,
            var(--primary-text-color)
          );

          --group-list-pressed-surface: color-mix(
            in srgb,
            var(--group-list-surface) 92%,
            var(--group-list-accent)
          );

          --group-list-shadow: 0 1px 3px
            color-mix(in srgb, var(--primary-text-color) 12%, transparent);

          box-sizing: border-box;
          display: block;
          max-width: 100%;
          min-width: 0;
          padding: 0 var(--group-list-inline-padding) 16px;
        }

        /* Page heading */

        .pageHeading {
          align-items: start;
          display: grid;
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
        }

        .pageHeading p {
          color: var(--deemphasized-text-color);
          font-size: 13px;
          grid-row: 2;
          line-height: 18px;
        }

        /* Group listing */

        .genericList {
          background-color: transparent;
          border-collapse: collapse;
          border-spacing: 0;
          box-sizing: border-box;
          display: block;
          max-width: 100%;
          min-width: 0;
          width: 100%;
        }

        .genericList tbody {
          display: block;
          max-width: 100%;
          min-width: 0;
          width: 100%;
        }

        .genericList thead {
          display: none;
        }

        .genericList th,
        .genericList td {
          box-sizing: border-box;
          min-width: 0;
          text-align: start;
          vertical-align: middle;
        }

        /* Mobile group cards */

        .genericList tr.table {
          align-items: center;
          background-color: var(--group-list-surface);
          border: 1px solid var(--group-list-divider);
          border-radius: var(--group-card-radius);
          box-shadow: var(--group-list-shadow);
          box-sizing: border-box;
          column-gap: 8px;
          cursor: pointer;
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto 18px;
          isolation: isolate;
          margin-block-end: var(--spacing-s);
          max-width: 100%;
          min-height: 54px;
          min-width: 0;
          padding: 12px;
          position: relative;
          row-gap: 6px;
          transition: background-color 120ms ease, border-color 120ms ease;
          width: 100%;
        }

        .genericList tr.table:last-child {
          margin-block-end: 0;
        }

        .genericList tr.table td {
          border: none;
          box-sizing: border-box;
          display: block;
          max-width: 100%;
          min-width: 0;
          padding: 0;
          white-space: normal;
          width: auto;
        }

        /* Group name */

        .genericList tr.table td.name {
          grid-column: 1;
          grid-row: 1;
          position: static;
        }

        .groupNameContent {
          align-items: flex-start;
          display: flex;
          gap: 10px;
          min-width: 0;
          position: static;
        }

        .groupNameContent > gr-icon {
          --gr-icon-size: 20px;

          color: var(--primary-text-color);
          flex-shrink: 0;
          margin-block-start: 1px;
        }

        .groupNameLink {
          color: var(--primary-text-color);
          display: block;
          flex: 1 1 auto;
          font-size: 15px;
          font-weight: var(--font-weight-medium);
          line-height: 22px;
          max-width: 100%;
          min-width: 0;
          overflow-wrap: anywhere;
          position: static;
          text-decoration: none;
          white-space: normal;
          word-break: normal;
        }

        /* Clickable mobile cards */

        :host(:not([desktop-layout])) .groupNameLink::after {
          border-radius: var(--group-card-radius);
          content: '';
          cursor: pointer;
          inset: 0;
          position: absolute;
          z-index: 1;
          -webkit-tap-highlight-color: transparent;
        }

        :host(:not([desktop-layout])) .groupNameLink:hover {
          text-decoration: none;
        }

        :host(:not([desktop-layout])) .groupNameLink:focus-visible {
          outline: none;
        }

        :host(:not([desktop-layout])) .groupNameLink:focus-visible::after {
          outline: 2px solid var(--group-list-accent);
          outline-offset: -2px;
        }

        :host(:not([desktop-layout]))
          .genericList
          tr.table:has(.groupNameLink:active) {
          background-color: var(--group-list-pressed-surface);
          border-color: var(--group-list-accent);
        }

        /* Vertically centred navigation chevron */

        .groupChevron {
          --gr-icon-size: 20px;

          color: var(--primary-text-color);
          display: block;
          inset-block-start: 50%;
          inset-inline-end: 12px;
          margin: 0;
          pointer-events: none;
          position: absolute;
          transform: translateY(-50%);
          z-index: 2;
        }

        :host(:not([desktop-layout]))
          .genericList
          tr.table:has(.groupNameLink:active)
          .groupChevron {
          color: var(--group-list-accent);
        }

        /* Group description */

        .genericList tr.table td.description {
          color: var(--deemphasized-text-color);
          font-size: 12px;
          grid-column: 1 / 3;
          line-height: 18px;
          overflow-wrap: anywhere;
          padding-inline-start: 30px;
        }

        .genericList tr.table td.description[data-empty] {
          display: none;
        }

        /* Group visibility */

        .genericList tr.table td.visibleToAll {
          align-self: start;
          grid-column: 2;
          grid-row: 1;
          justify-self: end;
          padding-block-start: 1px;
        }

        .groupVisibility {
          --group-visibility-color: var(--group-restricted-color);

          align-items: center;
          background-color: color-mix(
            in srgb,
            var(--group-visibility-color) 14%,
            var(--group-list-surface)
          );
          border-radius: 999px;
          color: var(--primary-text-color);
          display: inline-flex;
          font-size: 11px;
          font-weight: var(--font-weight-medium);
          gap: 6px;
          line-height: 20px;
          padding: 2px 7px;
          white-space: nowrap;
        }

        .groupVisibility::before {
          background-color: var(--group-visibility-color);
          border-radius: 50%;
          content: '';
          flex: 0 0 auto;
          height: 7px;
          width: 7px;
        }

        .groupVisibility.visible {
          --group-visibility-color: var(--group-visible-color);
        }

        .groupVisibility.restricted {
          --group-visibility-color: var(--group-restricted-color);
        }

        .emptyValue {
          color: var(--deemphasized-text-color);
        }

        /* Loading and empty states */

        .genericList .loadingMsg,
        .genericList .emptyRow {
          display: block;
        }

        .genericList .loadingMsg td,
        .genericList .emptyRow td {
          color: var(--deemphasized-text-color);
          display: block;
          font-size: 14px;
          padding: 32px 16px;
          text-align: center;
        }

        .genericList tbody.loading,
        .genericList .loadingMsg:not(.loading) {
          display: none;
        }

        :host(:not([desktop-layout])) .genericList tr.table {
          box-shadow: 0 2px 6px
            color-mix(in srgb, var(--primary-text-color) 8%, transparent);
          margin-block-end: 6px;
          min-height: 48px;
          padding: 8px;
          row-gap: 2px;
        }

        :host(:not([desktop-layout])) .genericList tr.table:last-child {
          margin-block-end: 0;
        }

        :host(:not([desktop-layout])) .groupNameContent {
          gap: 8px;
        }

        :host(:not([desktop-layout])) .groupNameLink {
          line-height: 20px;
        }

        :host(:not([desktop-layout])) .groupChevron {
          inset-inline-end: 8px;
        }

        :host(:not([desktop-layout])) .genericList tr.table td.description {
          line-height: 16px;
          padding-inline-start: 28px;
        }

        :host(:not([desktop-layout])) .groupVisibility {
          gap: 5px;
          line-height: 18px;
        }

        /* Narrow mobile layout */

        :host([narrow-layout]) {
          --group-list-inline-padding: 8px;
        }

        :host([narrow-layout]) .genericList tr.table {
          column-gap: 6px;
          padding: 8px;
        }

        :host([narrow-layout]) .groupChevron {
          inset-inline-end: 8px;
        }

        /*
         * Exceptionally narrow screens.
         *
         * Place visibility underneath the group name
         * rather than squeezing the name into a small
         * column.
         */
        :host([very-narrow-layout]) .genericList tr.table td.name {
          grid-column: 1 / 3;
          grid-row: 1;
        }

        :host([very-narrow-layout]) .genericList tr.table td.visibleToAll {
          grid-column: 1 / 3;
          grid-row: 2;
          justify-self: start;
          padding-inline-start: 28px;
        }

        /*
         * Desktop layout.
         *
         * Applied using ListLayoutController rather
         * than a shadow-root media query.
         */

        :host([desktop-layout]) {
          --group-list-inline-padding: 28px;

          padding: 32px var(--group-list-inline-padding) 24px;
        }

        /* Desktop heading */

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
          line-height: 20px;
        }

        /* Desktop group table */

        :host([desktop-layout]) .genericList {
          background-color: var(--group-list-surface);
          display: table;
          table-layout: fixed;
        }

        :host([desktop-layout]) .genericList thead {
          display: table-header-group;
        }

        :host([desktop-layout]) .genericList tbody {
          display: table-row-group;
        }

        :host([desktop-layout]) .genericList th,
        :host([desktop-layout]) .genericList td {
          padding: 8px 12px;
          text-align: start;
          vertical-align: middle;
        }

        :host([desktop-layout]) .genericList th {
          background-color: var(--group-list-header-surface);
          color: var(--primary-text-color);
          font-size: 13px;
          font-weight: var(--font-weight-medium);
          line-height: 20px;
          overflow-wrap: anywhere;
          padding-block: 8px;
        }

        :host([desktop-layout]) .genericList td {
          border-block-end: 1px solid var(--group-list-divider);
          color: var(--primary-text-color);
          font-size: 14px;
          line-height: 20px;
          overflow-wrap: anywhere;
        }

        :host([desktop-layout]) .genericList th.name {
          width: 28%;
        }

        :host([desktop-layout]) .genericList th.visibleToAll {
          width: 160px;
        }

        /* Reset mobile card layout */

        :host([desktop-layout]) .genericList tr.table {
          background-color: transparent;
          border: none;
          border-radius: 0;
          box-shadow: none;
          cursor: default;
          display: table-row;
          isolation: auto;
          margin: 0;
          min-height: 0;
          padding: 0;
          position: static;
          transition: none;
        }

        :host([desktop-layout]) .genericList tr.table:hover {
          background-color: var(--group-list-hover-surface);
        }

        :host([desktop-layout]) .genericList tr.table td {
          border-block-end: 1px solid var(--group-list-divider);
          display: table-cell;
          padding: 8px 12px;
          vertical-align: middle;
        }

        /* Desktop group name */

        :host([desktop-layout]) .groupNameContent {
          gap: var(--spacing-m);
        }

        :host([desktop-layout]) .groupNameContent > gr-icon {
          --gr-icon-size: 22px;

          margin-block-start: 0;
        }

        :host([desktop-layout]) .groupNameLink {
          display: inline;
          flex: 0 1 auto;
          font-size: 14px;
          line-height: 22px;
        }

        :host([desktop-layout]) .groupNameLink:hover {
          text-decoration: underline;
        }

        :host([desktop-layout]) .groupNameLink:focus-visible {
          border-radius: 4px;
          outline: 2px solid var(--group-list-accent);
          outline-offset: 2px;
        }

        :host([desktop-layout]) .groupChevron {
          display: none;
        }

        /* Desktop description */

        :host([desktop-layout]) .genericList tr.table td.description {
          color: var(--primary-text-color);
          font-size: 13px;
          line-height: 20px;
          padding-inline-start: 16px;
        }

        :host([desktop-layout])
          .genericList
          tr.table
          td.description[data-empty] {
          display: table-cell;
        }

        /* Desktop visibility */

        :host([desktop-layout]) .genericList tr.table td.visibleToAll {
          padding-block-start: 12px;
        }

        :host([desktop-layout]) .groupVisibility {
          font-size: 12px;
          gap: 5px;
        }

        :host([desktop-layout]) .groupVisibility::before {
          height: 8px;
          width: 8px;
        }

        /* Desktop loading and empty states */

        :host([desktop-layout]) .genericList .loadingMsg,
        :host([desktop-layout]) .genericList .emptyRow {
          display: table-row;
        }

        :host([desktop-layout]) .genericList .loadingMsg td,
        :host([desktop-layout]) .genericList .emptyRow td {
          display: table-cell;
          padding: 32px 16px;
          text-align: center;
        }

        :host([desktop-layout]) .genericList tbody.loading,
        :host([desktop-layout]) .genericList .loadingMsg:not(.loading) {
          display: none;
        }

        /* Compact desktop layout */

        :host([compact-desktop-layout]) {
          --group-list-inline-padding: 16px;
        }

        :host([compact-desktop-layout]) .pageHeading h1 {
          font-size: 24px;
        }

        :host([compact-desktop-layout]) .genericList th,
        :host([compact-desktop-layout]) .genericList tr.table td {
          padding-inline: 10px;
        }

        :host([compact-desktop-layout]) .genericList th.visibleToAll {
          width: 140px;
        }

        /*
         * Hover capability is independent of the
         * desktop/mobile width layout.
         */
        @media (hover: hover) and (pointer: fine) {
          :host(:not([desktop-layout]))
            .genericList
            tr.table:has(.groupNameLink:hover) {
            background-color: var(--group-list-hover-surface);
          }

          :host(:not([desktop-layout]))
            .genericList
            tr.table:has(.groupNameLink:active) {
            background-color: var(--group-list-pressed-surface);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .genericList tr.table {
            transition: none;
          }
        }
      `,
    ];
  }

  override render() {
    return html`
      <gr-list-view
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

            <th class="description topHeader" scope="col" role="columnheader">
              Description
            </th>

            <th class="visibleToAll topHeader" scope="col" role="columnheader">
              Visibility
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

        <td class="description" role="cell" ?data-empty=${!group.description}>
          ${group.description || html`<span class="emptyValue">—</span>`}
        </td>

        <td class="visibleToAll" role="cell">
          ${this.renderGroupVisibility(group)}
        </td>
      </tr>
    `;
  }

  private renderGroupName(group: GroupInfo) {
    return html`
      <div class="groupNameContent">
        <gr-icon icon="group" aria-hidden="true"></gr-icon>

        <a class="groupNameLink" href=${this.computeGroupUrl(group.id)}>
          ${group.name}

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
      ? html` <span class="groupVisibility visible"> Visible to all </span> `
      : html`
          <span
            class="groupVisibility restricted"
            title="This group is not visible to all users"
          >
            Restricted
          </span>
        `;
  }

  private renderCreateGroupDialog() {
    return html`
      <dialog id="createModal" tabindex="-1">
        <gr-dialog
          id="createDialog"
          class="confirmDialog"
          ?disabled=${!this.hasNewGroupName}
          confirm-label="Create"
          confirm-on-enter
          @confirm=${() => this.handleCreateGroup()}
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

  override willUpdate(changedProperties: PropertyValues) {
    if (changedProperties.has('params')) {
      this.paramsChanged();
    }
  }

  // private but used in test
  paramsChanged() {
    this.filter = this.params?.filter ?? '';
    this.offset = Number(this.params?.offset ?? 0);

    this.maybeOpenCreateModal(this.params);

    return this.getGroups(this.filter, this.groupsPerPage, this.offset);
  }

  /**
   * Opens the create overlay if the route has a hash 'create'.
   *
   * private but used in test
   */
  async maybeOpenCreateModal(params?: AdminViewState) {
    if (!params?.openCreateModal) return;

    await this.updateComplete;

    if (this.isConnected && this.createModal && !this.createModal.open) {
      this.createModal.showModal();
    }
  }

  // private but used in test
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

    this.createNewCapability = capabilities?.createGroup === true;
  }

  private async getGroups(
    filter: string,
    groupsPerPage: number,
    offset?: number
  ) {
    const requestId = ++this.groupsRequestId;

    this.groups = [];
    this.loading = true;

    this.queryError = validateGroupListQuery(filter);
    if (this.queryError) {
      this.loading = false;
      return;
    }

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

  private refreshGroupsList() {
    this.restApiService.invalidateGroupsCache();

    return this.getGroups(this.filter, this.groupsPerPage, this.offset);
  }

  // private but used in test
  async handleCreateGroup() {
    assertIsDefined(this.createNewModal, 'createNewModal');

    await this.createNewModal.handleCreateGroup();

    return this.refreshGroupsList();
  }

  // private but used in test
  handleCloseCreate() {
    assertIsDefined(this.createModal, 'createModal');

    this.createModal.close();
  }

  // private but used in test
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
