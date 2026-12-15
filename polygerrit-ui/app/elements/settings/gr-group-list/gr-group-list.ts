/**
 * @license
 * Copyright 2016 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '@material/web/textfield/outlined-text-field';
import '@material/web/iconbutton/outlined-icon-button';
import '../../shared/gr-icon/gr-icon';
import {GroupId, GroupInfo} from '../../../types/common';
import {getAppContext} from '../../../services/app-context';
import {sharedStyles} from '../../../styles/shared-styles';
import {materialStyles} from '../../../styles/gr-material-styles';
import {css, html, LitElement, nothing} from 'lit';
import {customElement, state} from 'lit/decorators.js';
import {createGroupUrl} from '../../../models/views/group';
import {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';

const PAGE_SIZE = 25;

declare global {
  interface HTMLElementTagNameMap {
    'gr-group-list': GrGroupList;
  }
}

@customElement('gr-group-list')
export class GrGroupList extends LitElement {
  @state() protected _groups: GroupInfo[] = [];

  @state() private filter = '';

  @state() private page = 1;

  @state() private loading = true;

  @state() private loadFailed = false;

  private readonly restApiService = getAppContext().restApiService;

  static override get styles() {
    return [
      sharedStyles,
      materialStyles,
      css`
        :host {
          display: block;
          min-width: 0;
          container: group-list / inline-size;
          --md-sys-color-primary: var(--link-color);
          --md-sys-color-on-surface: var(--primary-text-color);
          --md-sys-color-on-surface-variant: var(--deemphasized-text-color);
          --md-focus-ring-color: var(--link-color);
        }
        .toolbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: var(--spacing-m);
          margin-bottom: var(--spacing-m);
        }
        #filter {
          flex: 1;
          min-width: 0;
          max-width: 480px;
          --md-outlined-text-field-container-shape: 8px;
          --md-outlined-field-top-space: 10px;
          --md-outlined-field-bottom-space: 10px;
          --md-outlined-text-field-outline-color: var(--border-color);
          --md-outlined-text-field-focus-outline-color: var(--link-color);
        }
        .pageSize,
        .range {
          color: var(--deemphasized-text-color);
          font-size: var(--font-size-small);
          white-space: nowrap;
        }
        .tableContainer {
          border: 1px solid var(--border-color);
          border-radius: 8px;
          overflow: hidden;
        }
        #groups {
          width: 100%;
          table-layout: fixed;
          border-collapse: collapse;
        }
        #groups th,
        #groups td {
          padding: 10px 12px;
          overflow-wrap: anywhere;
          vertical-align: middle;
          text-align: left;
        }
        #groups th {
          background: var(--table-header-background-color);
          color: var(--deemphasized-text-color);
          font-size: var(--font-size-small);
          font-weight: var(--font-weight-medium);
        }
        #groups tbody tr {
          border-top: 1px solid var(--border-color);
        }
        .nameColumn {
          width: 34%;
        }
        .visibleCell {
          width: 160px;
        }
        .groupName {
          display: flex;
          align-items: center;
          gap: var(--spacing-m);
          min-width: 0;
        }
        .groupIcon {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 32px;
          height: 32px;
          flex: none;
          border-radius: 8px;
          background: var(--background-color-secondary);
          background: color-mix(
            in srgb,
            var(--link-color) 12%,
            var(--background-color-primary)
          );
        }
        .groupIcon gr-icon {
          color: var(--link-color);
        }
        .groupLink {
          display: flex;
          align-items: center;
          gap: var(--spacing-m);
          color: var(--link-color);
          font-weight: var(--font-weight-medium);
          text-decoration: none;
          min-width: 0;
        }
        .groupLink:hover {
          text-decoration: none;
        }
        @media (hover: hover) and (pointer: fine) {
          .groupLink:hover .groupLabel {
            text-decoration: underline;
          }
        }
        .groupLabel {
          min-width: 0;
          overflow-wrap: anywhere;
        }
        .groupLink:focus-visible,
        .pageNumber:focus-visible {
          outline: 2px solid var(--link-color);
          outline-offset: 2px;
          border-radius: 4px;
        }
        .descriptionCell {
          color: var(--deemphasized-text-color);
        }
        .visibility {
          display: inline-flex;
          align-items: center;
          gap: var(--spacing-xs);
          padding: 4px 8px;
          border-radius: 999px;
          background: var(--background-color-secondary);
          color: var(--deemphasized-text-color);
          font-size: var(--font-size-small);
          line-height: 1.4;
        }
        .mobileVisibility {
          display: none;
        }
        .visibility gr-icon {
          color: inherit;
          --gr-icon-size: 16px;
          flex: none;
        }
        .visibility.visible {
          color: var(--positive-green-text-color);
          background: color-mix(
            in srgb,
            var(--positive-green-text-color) 12%,
            var(--background-color-primary)
          );
        }
        .chevron {
          display: none;
        }
        .emptyState {
          padding: var(--spacing-xl) var(--spacing-m);
          border: 1px dashed var(--border-color);
          border-radius: 8px;
          text-align: center;
          color: var(--deemphasized-text-color);
        }
        .pagination {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: var(--spacing-m);
          margin-top: var(--spacing-m);
        }
        .pageActions,
        .pageNumbers {
          display: flex;
          align-items: center;
          gap: var(--spacing-xs);
        }
        md-outlined-icon-button {
          --md-outlined-icon-button-container-width: 36px;
          --md-outlined-icon-button-container-height: 36px;
          --md-outlined-icon-button-container-shape: 8px;
          --md-outlined-icon-button-outline-color: var(--border-color);
          --md-outlined-icon-button-icon-color: var(--link-color);
        }
        md-outlined-icon-button gr-icon {
          color: inherit;
        }
        .pageNumber {
          box-sizing: border-box;
          min-width: 36px;
          height: 36px;
          padding: 0 8px;
          border: 1px solid transparent;
          border-radius: 8px;
          background: transparent;
          color: var(--primary-text-color);
          font: inherit;
          cursor: pointer;
        }
        .pageNumber:hover {
          background: var(--background-color-secondary);
        }
        .pageNumber[aria-current='page'] {
          border-color: var(--border-color);
          color: var(--link-color);
          background: var(--background-color-secondary);
          background: color-mix(
            in srgb,
            var(--link-color) 12%,
            var(--background-color-primary)
          );
          font-weight: var(--font-weight-medium);
        }
        @container group-list (max-width: 640px) {
          .toolbar {
            flex-direction: column;
            align-items: flex-start;
            gap: 8px;
            margin-bottom: 12px;
          }
          #filter {
            flex: none;
            width: 100%;
            max-width: none;
          }
          .pageSize {
            padding: 4px 8px;
            border: 1px solid var(--border-color);
            border-radius: 6px;
            line-height: 18px;
          }
          .tableContainer {
            border: 0;
            border-radius: 0;
            overflow: visible;
          }
          #groups,
          #groups tbody {
            display: block;
          }
          #groups thead {
            position: absolute;
            width: 1px;
            height: 1px;
            overflow: hidden;
            clip-path: inset(50%);
          }
          #groups tbody {
            display: grid;
            gap: 8px;
          }
          #groups tbody tr {
            display: grid;
            grid-template-columns: minmax(0, 1fr);
            align-content: center;
            row-gap: 4px;
            position: relative;
            box-sizing: border-box;
            min-height: 64px;
            padding-block: 10px;
            padding-inline: 56px 36px;
            border: 1px solid var(--border-color);
            border-radius: 8px;
            background: var(--background-color-primary);
          }
          #groups td {
            padding: 0;
            width: auto;
            min-width: 0;
          }
          .groupName,
          .groupLink {
            display: block;
            position: static;
          }
          .groupLabel {
            display: block;
            line-height: 20px;
          }
          /* Centre the icon and chevron against the entire card, not only
             the name. Keep them inside the native group link. */
          .groupIcon,
          .chevron {
            position: absolute;
            top: 50%;
            transform: translateY(-50%);
          }
          .groupIcon {
            inset-inline-start: 12px;
          }
          .chevron {
            display: block;
            inset-inline-end: 12px;
            color: var(--deemphasized-text-color);
            --gr-icon-size: 20px;
          }
          #groups .descriptionCell {
            font-size: var(--font-size-small);
            line-height: 1.4;
          }
          #groups .descriptionCell:empty {
            display: none;
          }
          .visibility {
            max-width: 100%;
            box-sizing: border-box;
            gap: 4px;
            padding: 2px 8px;
            line-height: 18px;
          }
          .desktopVisibility {
            display: none;
          }
          .mobileVisibility {
            display: inline;
          }
          .visibility gr-icon {
            --gr-icon-size: 14px;
          }
          /* Stretch the actual internal link over the card, preserving native
             keyboard activation, modifier clicks and the context menu. */
          .groupLink::after {
            content: '';
            position: absolute;
            inset: 0;
            border-radius: 8px;
          }
          .groupLink:focus-visible {
            outline: none;
          }
          .groupLink:focus-visible::after {
            outline: 2px solid var(--link-color);
            outline-offset: 2px;
          }
          /* A mobile card uses a whole-card state, not a text underline.
             This also applies when a narrow view is operated with a mouse. */
          .groupLink:hover,
          .groupLink:active,
          .groupLink:focus,
          .groupLink:hover .groupLabel,
          .groupLink:active .groupLabel,
          .groupLink:focus .groupLabel {
            text-decoration: none;
          }
          @media (hover: hover) and (pointer: fine) {
            #groups tbody tr:has(.groupLink:hover) {
              background: var(--background-color-secondary);
            }
          }
          #groups tbody tr:has(.groupLink:active) {
            background: var(--background-color-secondary);
            background: color-mix(
              in srgb,
              var(--link-color) 10%,
              var(--background-color-primary)
            );
          }
          .pagination {
            display: grid;
            grid-template-columns: 44px minmax(0, 1fr) 44px;
            align-items: center;
            column-gap: 12px;
            margin-top: 16px;
          }
          .range {
            grid-column: 2;
            grid-row: 1;
            text-align: center;
            white-space: normal;
            min-width: 0;
          }
          .pageActions {
            display: contents;
          }
          .pageNumbers {
            display: none;
          }
          #previous {
            grid-column: 1;
            grid-row: 1;
          }
          #next {
            grid-column: 3;
            grid-row: 1;
          }
          md-outlined-icon-button {
            --md-outlined-icon-button-container-width: 44px;
            --md-outlined-icon-button-container-height: 44px;
          }
        }
        @container group-list (width > 640px) {
          #groups tbody tr:nth-child(even) > td {
            background: var(--settings-row-background, transparent);
          }
        }
      `,
    ];
  }

  override render() {
    const groups = this.filteredGroups;
    const pageCount = Math.max(1, Math.ceil(groups.length / PAGE_SIZE));
    const page = Math.min(this.page, pageCount);
    const start = (page - 1) * PAGE_SIZE;
    const visibleGroups = groups.slice(start, start + PAGE_SIZE);
    return html`
      <div class="toolbar">
        <md-outlined-text-field
          id="filter"
          aria-label="Search groups"
          placeholder="Search groups"
          type="text"
          autocomplete="off"
          .value=${this.filter}
          @input=${this.handleFilterInput}
          ><gr-icon
            icon="search"
            slot="leading-icon"
            aria-hidden="true"
          ></gr-icon
        ></md-outlined-text-field>
        <span class="pageSize">25 per page</span>
      </div>
      ${this.loading || this.loadFailed || !groups.length
        ? html` <div class="emptyState" role="status">
            ${this.loading
              ? 'Loading groups…'
              : this.loadFailed
              ? 'Unable to load groups.'
              : this.filter.trim()
              ? 'No matching groups.'
              : 'You are not a member of any groups.'}
          </div>`
        : html`
            <div class="tableContainer">
              <table id="groups" role="table" aria-label="Groups">
                <thead role="rowgroup">
                  <tr role="row">
                    <th class="nameColumn" scope="col" role="columnheader">
                      Group
                    </th>
                    <th scope="col" role="columnheader">Description</th>
                    <th class="visibleCell" scope="col" role="columnheader">
                      Visible to all
                    </th>
                  </tr>
                </thead>
                <tbody role="rowgroup">
                  ${visibleGroups.map(group => this.renderGroup(group))}
                </tbody>
              </table>
            </div>
            ${this.renderPagination(groups.length, page, pageCount)}
          `}
    `;
  }

  private renderGroup(group: GroupInfo) {
    const href = this._computeGroupPath(group);
    const visible = !!group.options?.visible_to_all;
    const icon = html`<span class="groupIcon"
      ><gr-icon icon="group" aria-hidden="true"></gr-icon
    ></span>`;
    return html`
      <tr role="row">
        <td class="nameColumn" role="cell">
          <div class="groupName">
            ${href
              ? html` <a class="groupLink" href=${href}>
                  ${icon}
                  <span class="groupLabel">${group.name || group.id}</span>
                  <gr-icon
                    class="chevron"
                    icon="chevron_right"
                    aria-hidden="true"
                  ></gr-icon>
                </a>`
              : html`${icon}<span class="groupLabel">${group.name}</span>`}
          </div>
        </td>
        <td class="descriptionCell" role="cell">${group.description ?? ''}</td>
        <td class="visibleCell" role="cell">
          <span class=${visible ? 'visibility visible' : 'visibility'}>
            <gr-icon
              icon=${visible ? 'visibility' : 'visibility_off'}
              aria-hidden="true"
            ></gr-icon>
            <span class="desktopVisibility">${visible ? 'Yes' : 'No'}</span>
            <span class="mobileVisibility"
              >${visible ? 'Visible to all' : 'Not visible to all'}</span
            >
          </span>
        </td>
      </tr>
    `;
  }

  private renderPagination(total: number, page: number, pageCount: number) {
    const first = (page - 1) * PAGE_SIZE + 1;
    const last = Math.min(page * PAGE_SIZE, total);
    const groupLabel = total === 1 ? 'group' : 'groups';
    const range = `${first}–${last} of ${total} ${groupLabel}`;
    // Always show the first and last pages and the current page's neighbours.
    const pages = [...new Set([1, page - 1, page, page + 1, pageCount])]
      .filter(p => p >= 1 && p <= pageCount)
      .sort((a, b) => a - b);
    return html`
      <div class="pagination" role="group" aria-label="Group pagination">
        <span class="range" role="status">${range}</span>
        <div class="pageActions">
          <md-outlined-icon-button
            id="previous"
            aria-label="Previous page"
            title="Previous page"
            ?disabled=${page === 1}
            @click=${() => this.setPage(page - 1, pageCount)}
          >
            <gr-icon icon="chevron_left" aria-hidden="true"></gr-icon>
          </md-outlined-icon-button>
          <div class="pageNumbers">
            ${pages.map(
              (p, i) => html`
                ${i > 0 && p - pages[i - 1] > 1
                  ? html`<span aria-hidden="true">…</span>`
                  : nothing}
                <button
                  type="button"
                  class="pageNumber"
                  aria-label=${`Page ${p}`}
                  aria-current=${p === page ? 'page' : nothing}
                  @click=${() => this.setPage(p, pageCount)}
                >
                  ${p}
                </button>
              `
            )}
          </div>
          <md-outlined-icon-button
            id="next"
            aria-label="Next page"
            title="Next page"
            ?disabled=${page === pageCount}
            @click=${() => this.setPage(page + 1, pageCount)}
          >
            <gr-icon icon="chevron_right" aria-hidden="true"></gr-icon>
          </md-outlined-icon-button>
        </div>
      </div>
    `;
  }

  async loadData() {
    this.loading = true;
    this.loadFailed = false;
    try {
      const groups = await this.restApiService.getAccountGroups();
      if (!groups) {
        this.loadFailed = true;
      } else {
        // Do not sort the array returned by the REST API in place.
        this._groups = [...groups].sort((a, b) =>
          (a.name || '').localeCompare(b.name || '')
        );
        this.page = 1;
      }
    } catch (error) {
      this.loadFailed = true;
      throw error;
    } finally {
      this.loading = false;
    }
  }

  private get filteredGroups() {
    const filter = this.filter.trim().toLowerCase();
    return this._groups.filter(group =>
      [group.name, group.description].some(value =>
        (value || '').toLowerCase().includes(filter)
      )
    );
  }

  private handleFilterInput(event: Event) {
    this.filter = (event.currentTarget as MdOutlinedTextField).value;
    this.page = 1;
  }

  private setPage(page: number, pageCount: number) {
    this.page = Math.min(Math.max(page, 1), pageCount);
  }

  _computeGroupPath(group?: GroupInfo) {
    if (!group?.id) return;
    // Group ID is already encoded from the API
    // Decode it here to match with our router encoding behavior
    const decodedGroupId = decodeURIComponent(group.id) as GroupId;
    return createGroupUrl({groupId: decodedGroupId});
  }
}
