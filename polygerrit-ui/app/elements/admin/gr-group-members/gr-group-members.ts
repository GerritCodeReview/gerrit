/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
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
import {ListLayoutController} from '../../shared/gr-list-view/gr-list-view';
import {fontStyles} from '../../../styles/gr-font-styles';
import {sharedStyles} from '../../../styles/shared-styles';
import {css, html, LitElement, nothing, PropertyValues} from 'lit';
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
const FIELD_HEIGHT = 44;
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
    this.queryMembers = input =>
      this.getAccountSuggestions(input, this.serverConfig);
    this.queryIncludedGroup = input => this.getGroupSuggestions(input);
  }

  override connectedCallback() {
    super.connectedCallback();

    fireTitleChange('Members');
  }

  static override get styles() {
    return [
      materialStyles,
      fontStyles,
      sharedStyles,
      modalStyles,
      css`
        :host {
          --members-surface: var(--background-color-primary);
          --members-divider: var(--border-color);
          --members-accent: var(--link-color);
          --members-error: var(--error-text-color, #b3261e);
          --members-field-height: ${FIELD_HEIGHT}px;
          --members-radius: 8px;
          --members-card-padding: 16px;
          --members-card-gap: 16px;
          --members-subtle-surface: color-mix(
            in srgb,
            var(--members-surface) 94%,
            var(--primary-text-color)
          );
          display: block;
          min-width: 0;
          width: 100%;
        }
        .main.membersPage {
          background-color: transparent;
          box-sizing: border-box;
          margin: 0 auto;
          max-width: 680px;
          min-width: 0;
          width: 100%;
        }
        #loadedContent,
        #form {
          min-width: 0;
          width: 100%;
        }
        #form {
          display: flex;
          flex-direction: column;
          gap: var(--members-card-gap);
        }
        [hidden] {
          display: none !important;
        }
        .pageHeading {
          align-items: center;
          display: var(--admin-detail-heading-display, grid);
          grid-template-columns: auto minmax(0, 1fr);
          column-gap: 10px;
          row-gap: 4px;
          margin: 0 0 16px;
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
          line-height: 32px;
          grid-column: 2;
          grid-row: 1;
          margin: 0;
          overflow-wrap: anywhere;
        }
        .pageHeading p {
          grid-column: 2;
          grid-row: 2;
          color: var(--deemphasized-text-color);
          font-size: 13px;
          line-height: 20px;
          margin: 0;
        }
        .memberCard {
          background-color: var(--members-surface);
          border: 1px solid var(--members-divider);
          border-radius: 12px;
          box-shadow: 0 1px 3px
            color-mix(in srgb, var(--primary-text-color) 8%, transparent);
          box-sizing: border-box;
          display: flex;
          flex-direction: column;
          gap: 16px;
          min-width: 0;
          padding: var(--members-card-padding);
        }
        .cardHeading {
          align-items: center;
          display: grid;
          grid-template-columns: auto minmax(0, 1fr);
          gap: 12px;
          min-width: 0;
        }
        .cardIcon {
          align-items: center;
          background-color: color-mix(
            in srgb,
            var(--members-surface) 88%,
            var(--members-accent)
          );
          border-radius: 10px;
          color: var(--members-accent);
          display: flex;
          height: 40px;
          justify-content: center;
          width: 40px;
        }
        .cardIcon gr-icon {
          --gr-icon-size: 24px;
          color: inherit;
        }
        .cardHeadingContent {
          display: flex;
          flex-direction: column;
          gap: 4px;
          min-width: 0;
        }
        .cardHeadingTitle {
          align-items: baseline;
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          gap: 4px 12px;
          min-width: 0;
        }
        .cardHeading h2 {
          color: var(--primary-text-color);
          font-size: 17px;
          font-weight: var(--font-weight-bold, 700);
          line-height: 24px;
          margin: 0;
          overflow-wrap: anywhere;
        }
        .cardHeading p {
          color: var(--deemphasized-text-color);
          font-size: 13px;
          line-height: 20px;
          margin: 0;
        }
        .itemCount {
          color: var(--deemphasized-text-color);
          font-size: 12px;
          white-space: nowrap;
        }
        .addRow {
          align-items: center;
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto;
          gap: 10px;
          min-width: 0;
        }
        gr-autocomplete {
          --gr-autocomplete-height: var(--members-field-height);
          --gr-autocomplete-text-field-border-radius: var(--members-radius);
          --gr-autocomplete-text-field-padding: 0;
          --view-background-color: var(--members-surface);
          --prominent-border-color: var(--members-divider);
          --input-focus-border-color: var(--members-accent);
          --md-outlined-text-field-container-shape: var(--members-radius);
          --md-outlined-text-field-outline-color: var(--members-divider);
          --md-outlined-text-field-hover-outline-color: var(
            --deemphasized-text-color
          );
          --md-outlined-text-field-focus-outline-color: var(--members-accent);
          --md-outlined-text-field-input-text-font: var(--font-family);
          --md-outlined-text-field-input-text-size: 14px;
          --md-outlined-text-field-input-text-line-height: 20px;
          --md-outlined-field-leading-space: 12px;
          --md-outlined-field-trailing-space: 12px;
          --md-outlined-field-top-space: 12px;
          --md-outlined-field-bottom-space: 12px;
          box-sizing: border-box;
          display: block;
          min-height: var(--members-field-height);
          min-width: 0;
          width: 100%;
        }
        /* Local filtering and add controls */
        .listToolbar {
          align-items: center;
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto;
          gap: 10px;
          min-width: 0;
        }
        .listToolbar.readOnly {
          grid-template-columns: minmax(0, 1fr);
        }
        .listFilter {
          --md-outlined-text-field-container-shape: var(--members-radius);
          --md-outlined-text-field-outline-color: var(--members-divider);
          --md-outlined-text-field-hover-outline-color: var(
            --deemphasized-text-color
          );
          --md-outlined-text-field-focus-outline-color: var(--members-accent);
          --md-outlined-text-field-input-text-color: var(--primary-text-color);
          --md-outlined-text-field-input-text-font: var(--font-family);
          --md-outlined-text-field-input-text-size: 14px;
          --md-outlined-text-field-input-text-line-height: 20px;
          --md-outlined-field-top-space: 12px;
          --md-outlined-field-bottom-space: 12px;
          background-color: var(--members-surface);
          border-radius: var(--members-radius);
          box-sizing: border-box;
          min-width: 0;
          width: 100%;
        }
        .listFilter gr-icon {
          --gr-icon-size: 20px;
          color: var(--deemphasized-text-color);
        }
        .clearFilterButton {
          --md-icon-button-icon-size: 20px;
          --md-icon-button-icon-color: var(--deemphasized-text-color);
        }
        .toggleAddButton,
        .pageButton {
          --md-outlined-button-container-shape: var(--members-radius);
          --md-outlined-button-container-height: 36px;
          --md-outlined-button-outline-color: var(--members-divider);
          --md-outlined-button-label-text-color: var(--members-accent);
          --md-outlined-button-hover-label-text-color: var(--members-accent);
          --md-outlined-button-focus-label-text-color: var(--members-accent);
          --md-outlined-button-pressed-label-text-color: var(--members-accent);
          --md-outlined-button-icon-color: var(--members-accent);
          --md-outlined-button-hover-icon-color: var(--members-accent);
          --md-outlined-button-focus-icon-color: var(--members-accent);
          --md-outlined-button-pressed-icon-color: var(--members-accent);
          --md-outlined-button-hover-state-layer-color: var(--members-accent);
          --md-outlined-button-pressed-state-layer-color: var(--members-accent);
          --md-outlined-button-label-text-font: var(--font-family);
          --md-outlined-button-label-text-size: 13px;
          --md-outlined-button-icon-size: 18px;
          --md-outlined-button-leading-space: 10px;
          --md-outlined-button-trailing-space: 10px;
          white-space: nowrap;
        }
        .toggleAddButton {
          --md-outlined-button-container-height: 44px;
        }
        .toggleAddButton gr-icon,
        .pageButton gr-icon {
          --gr-icon-size: 18px;
          color: inherit;
        }
        .addRow:not([hidden]) {
          background-color: var(--members-subtle-surface);
          border-radius: var(--members-radius);
          padding: 10px;
        }
        /* Each list has independent pagination. */
        .listFooter {
          align-items: center;
          display: flex;
          flex-wrap: wrap;
          gap: 10px 12px;
          justify-content: space-between;
          min-width: 0;
        }
        .resultCount {
          color: var(--deemphasized-text-color);
          font-size: 12px;
          line-height: 20px;
        }
        .pagination {
          align-items: center;
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          justify-content: center;
          margin: 0;
        }
        .pageNumber {
          --md-outlined-button-leading-space: 8px;
          --md-outlined-button-trailing-space: 8px;
          min-width: 36px;
        }
        .pageNumber[aria-current='page'],
        .mobilePageNumber {
          align-items: center;
          background-color: color-mix(
            in srgb,
            var(--members-accent) 14%,
            var(--members-surface)
          );
          border-radius: var(--members-radius);
          box-sizing: border-box;
          color: var(--members-accent);
          display: inline-flex;
          font-size: 13px;
          font-weight: var(--font-weight-medium);
          justify-content: center;
          min-height: 36px;
          padding-inline: 8px;
        }
        .mobilePageNumber {
          display: none;
        }
        :host(:not([desktop-layout])) .listFooter {
          justify-content: center;
        }
        :host(:not([desktop-layout])) .resultCount {
          flex-basis: 100%;
          text-align: center;
        }
        :host(:not([desktop-layout])) .pageNumber {
          display: none;
        }
        :host(:not([desktop-layout])) .mobilePageNumber {
          display: inline-flex;
        }
        :host([narrow-layout]) .toggleAddButton,
        :host([narrow-layout]) .pageButton {
          --md-outlined-button-leading-space: 8px;
          --md-outlined-button-trailing-space: 8px;
          --md-outlined-button-label-text-size: 12px;
        }
        :host([very-narrow-layout]) .listToolbar,
        :host([very-narrow-layout]) .addRow {
          grid-template-columns: minmax(0, 1fr);
        }
        :host([very-narrow-layout]) .toggleAddButton,
        :host([very-narrow-layout]) .addButton {
          justify-self: end;
        }
        .buttonContent {
          align-items: center;
          display: inline-flex;
          gap: 6px;
          justify-content: center;
          white-space: nowrap;
        }
        .buttonContent gr-icon {
          --gr-icon-size: 18px;
          color: inherit;
          flex: none;
        }
        .addButton {
          --gr-button-padding: 8px 14px;
          --md-elevated-button-container-shape: var(--members-radius);
          --md-elevated-button-container-height: 40px;
          --md-elevated-button-container-elevation: 0;
          --md-elevated-button-hover-container-elevation: 0;
          --md-elevated-button-focus-container-elevation: 0;
          --md-elevated-button-pressed-container-elevation: 0;
          font-size: 13px;
          white-space: nowrap;
        }
        .addButton::part(md-elevated-button) {
          width: 100%;
          min-height: 40px;
          box-shadow: none;
        }
        .memberList {
          border: 1px solid var(--members-divider);
          border-radius: var(--members-radius);
          min-width: 0;
        }
        .memberTable {
          border-collapse: separate;
          border-spacing: 0;
          table-layout: fixed;
          width: 100%;
        }
        .memberTable th,
        .memberTable td {
          box-sizing: border-box;
          color: var(--primary-text-color);
          font-size: 13px;
          line-height: 20px;
          min-width: 0;
          overflow-wrap: anywhere;
          padding: 12px;
          text-align: start;
          vertical-align: middle;
        }
        :host([desktop-layout]) .memberTable th,
        :host([desktop-layout]) .memberTable td {
          padding: 6px 12px;
        }
        :host([desktop-layout]) .memberTable th {
          padding-block: 8px;
        }

        .memberTable th {
          /* Match the shared list header in these independent tables. */
          background: color-mix(
            in srgb,
            var(--members-surface) 88%,
            var(--primary-text-color)
          );
          border-block-end: 1px solid var(--members-divider);
          font-weight: var(--font-weight-medium, 500);
        }
        .memberTable th:first-child {
          border-start-start-radius: 7px;
        }
        .memberTable th:last-child {
          border-start-end-radius: 7px;
        }
        .memberTable tr + tr td {
          border-block-start: 1px solid var(--members-divider);
        }
        .nameHeader,
        .groupNameHeader {
          width: 37%;
        }
        .deleteHeader,
        .deleteIncludedHeader {
          width: 136px;
        }
        .memberTable .deleteColumn {
          text-align: end;
        }
        .nameColumn {
          font-weight: var(--font-weight-medium, 500);
        }
        .memberIdentity {
          align-items: center;
          display: flex;
          gap: 10px;
          min-width: 0;
        }
        .memberAvatar {
          align-items: center;
          background-color: color-mix(
            in srgb,
            var(--members-surface) 90%,
            var(--primary-text-color)
          );
          border-radius: 50%;
          color: var(--deemphasized-text-color);
          display: inline-flex;
          flex: 0 0 32px;
          height: 32px;
          justify-content: center;
          width: 32px;
        }
        #includedGroups a.memberIdentity {
          max-width: 100%;
          width: fit-content;
        }
        .includedGroupName {
          min-width: 0;
        }
        .memberAvatar gr-icon {
          --gr-icon-size: 18px;
          color: inherit;
        }
        gr-account-label {
          /* gr-account-label sizes its avatar to line-height-normal minus 2px. */
          --line-height-normal: 34px;

          line-height: 20px;
          max-width: 100%;
          min-width: 0;
        }
        .memberIdentity:has(> gr-account-label[avatarshown]) > .memberAvatar {
          display: none;
        }
        gr-account-label[avatarshown]::part(gr-account-label-text) {
          margin-inline-start: 7px;
        }
        /* Extend the existing account link and hovercard target over the
           fallback icon, without adding a second link. */
        #groupMembers .memberAvatar {
          pointer-events: none;
        }
        #groupMembers
          gr-account-label:not([avatarshown])::part(gr-account-label-text) {
          margin-inline-start: -42px;
          padding-inline-start: 42px;
          padding-block: 6px;
          position: relative;
        }
        a {
          color: var(--primary-text-color);
          text-decoration: none;
        }
        a.memberIdentity:hover .includedGroupName {
          text-decoration: underline;
        }
        .memberTable .secondaryValue {
          color: var(--deemphasized-text-color);
        }
        .removeButton {
          --gr-button-padding: 6px 12px;
          --gr-button-text-color: var(--members-error);
          --md-text-button-container-shape: 7px;
          --md-text-button-label-text-color: var(--members-error);
          --md-text-button-hover-label-text-color: var(--members-error);
          --md-text-button-focus-label-text-color: var(--members-error);
          --md-text-button-pressed-label-text-color: var(--members-error);
          --md-text-button-hover-state-layer-color: var(--members-error);
          --md-text-button-pressed-state-layer-color: var(--members-error);
          border: 1px solid var(--members-divider);
          border-radius: var(--members-radius);
          display: inline-block;
          font-size: 13px;
          white-space: nowrap;
        }
        :host([desktop-layout]) .removeButton {
          --gr-button-padding: 4px 10px;
        }

        .removeButton::part(md-text-button) {
          min-height: 32px;
        }
        .emptyState,
        .loadingState {
          color: var(--deemphasized-text-color);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 24px 12px;
          text-align: center;
          font-size: 13px;
          line-height: 20px;
        }
        .emptyState {
          background: var(--members-subtle-surface);
          border-radius: 7px;
        }
        .emptyState strong {
          color: var(--primary-text-color);
        }
        .emptyState p {
          margin: 0;
        }
        .emptyState gr-icon {
          --gr-icon-size: 24px;
        }
        .confirmDialog {
          max-width: calc(100vw - 32px);
        }
        /* Compact rows on mobile; no horizontally scrolling table. */
        :host(:not([desktop-layout])) .memberCard {
          gap: 10px;
        }

        :host(:not([desktop-layout])) .memberTable,
        :host(:not([desktop-layout])) .memberTable tbody {
          display: block;
          width: 100%;
        }
        :host(:not([desktop-layout])) .memberTable thead {
          display: none;
        }
        :host(:not([desktop-layout])) .memberTable tr {
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto;
          gap: 2px 8px;
          align-items: center;
          padding: 8px;
        }
        :host(:not([desktop-layout])) .memberTable tr.memberRow {
          min-height: 48px;
          box-sizing: border-box;
          padding-inline-start: 50px;
          position: relative;
        }
        :host(:not([desktop-layout])) .memberAvatar {
          inset-block-start: 50%;
          inset-inline-start: 8px;
          position: absolute;
          transform: translateY(-50%);
        }
        /* Keep both member avatars and fallback icons in the same position. */
        :host(:not([desktop-layout])) #groupMembers .memberIdentity {
          margin-inline-start: -42px;
        }
        :host(:not([desktop-layout])) #groupMembers .memberAvatar {
          position: static;
          transform: none;
        }
        :host(:not([desktop-layout])) .memberTable tr + tr {
          border-block-start: 1px solid var(--members-divider);
        }
        :host(:not([desktop-layout])) .memberTable td {
          border: none;
          display: block;
          padding: 0;
          width: auto;
        }
        :host(:not([desktop-layout])) .nameColumn {
          grid-column: 1;
          grid-row: 1;
        }
        :host(:not([desktop-layout])) .detailColumn {
          grid-column: 1;
          grid-row: 2;
        }
        :host(:not([desktop-layout])) .detailColumn[data-empty] {
          display: none;
        }
        :host(:not([desktop-layout])) .deleteColumn {
          grid-column: 2;
          grid-row: 1 / span 2;
        }
        :host([narrow-layout]) {
          --members-card-padding: 12px;
        }
        :host([narrow-layout]) .buttonContent {
          gap: 4px;
        }
        :host([narrow-layout]) .buttonContent gr-icon {
          --gr-icon-size: 16px;
        }
        :host([narrow-layout]) .addButton {
          --gr-button-padding: 8px 10px;
        }
        :host([narrow-layout]) .removeButton {
          --gr-button-padding: 6px 8px;
        }
        :host([desktop-layout]) {
          --members-card-padding: 24px;
          --members-card-gap: 16px;
        }
        :host([desktop-layout]) .pageHeading {
          column-gap: 12px;
          margin-block-end: 24px;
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
        :host([desktop-layout]) .cardIcon {
          height: 44px;
          width: 44px;
        }
        :host([desktop-layout]) .cardHeading h2 {
          font-size: 18px;
          line-height: 26px;
        }
        :host([desktop-layout]) .addButton {
          min-width: 116px;
        }
        .mobileAddLabel {
          display: none;
        }
        :host(:not([desktop-layout])) .desktopAddLabel {
          display: none;
        }
        :host(:not([desktop-layout])) .mobileAddLabel {
          display: inline;
        }
      `,
    ];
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

  private get canModify() {
    return this.isAdmin || this.groupOwner;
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
        ${mobileLabel === undefined
          ? html`<span>${label}</span>`
          : html`
              <span class="desktopAddLabel">${label}</span>
              <span class="mobileAddLabel">${mobileLabel}</span>
            `}
      </span>
    `;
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
          ${filter
            ? html`
                <md-icon-button
                  slot="trailing-icon"
                  class="clearFilterButton"
                  aria-label=${isMember
                    ? 'Clear member search'
                    : 'Clear included group search'}
                  title="Clear search"
                  @click=${() => {
                    this.setFilter(type, '');
                    this.shadowRoot?.getElementById(filterId)?.focus();
                  }}
                >
                  <gr-icon icon="close" aria-hidden="true"></gr-icon>
                </md-icon-button>
              `
            : nothing}
        </md-outlined-text-field>
        ${this.canModify
          ? html`
              <md-outlined-button
                class="toggleAddButton"
                aria-label=${adding
                  ? `Cancel ${addLabel.toLowerCase()}`
                  : addLabel}
                aria-expanded=${adding ? 'true' : 'false'}
                aria-controls=${isMember ? 'addMemberRow' : 'addGroupRow'}
                has-icon
                @click=${() => this.toggleAdd(type)}
              >
                <gr-icon
                  slot="icon"
                  icon=${adding
                    ? 'close'
                    : isMember
                    ? 'person_add'
                    : 'group_add'}
                  aria-hidden="true"
                ></gr-icon>
                <span class="desktopAddLabel"
                  >${adding ? 'Cancel' : addLabel}</span
                >
                <span class="mobileAddLabel">${adding ? 'Cancel' : 'Add'}</span>
              </md-outlined-button>
            `
          : nothing}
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
          ${count
            ? `Showing ${start} – ${end} of ${count}`
            : 'Showing 0 results'}
          ${count !== total ? `(filtered from ${total})` : ''}
        </span>
        ${count
          ? html`
              <nav
                class="pagination"
                aria-label=${type === ItemType.MEMBER
                  ? 'Group members pagination'
                  : 'Included groups pagination'}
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
          : nothing}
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
                >${members.length}
                ${members.length === 1 ? 'member' : 'members'}</span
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
          ${list.count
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
              )}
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
                >${groups.length}
                ${groups.length === 1 ? 'group' : 'groups'}</span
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
          ${list.count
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
              )}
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
        <a class="memberIdentity" href=${url} rel="noopener"> ${content} </a>
      `;
    }

    return html`<span class="memberIdentity">${content}</span>`;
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
