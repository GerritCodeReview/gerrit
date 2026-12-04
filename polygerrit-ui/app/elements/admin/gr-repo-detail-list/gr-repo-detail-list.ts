/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../shared/gr-account-label/gr-account-label';
import '../../shared/gr-button/gr-button';
import '../../shared/gr-copy-clipboard/gr-copy-clipboard';
import '../../shared/gr-date-formatter/gr-date-formatter';
import '../../shared/gr-dialog/gr-dialog';
import '../../shared/gr-icon/gr-icon';
import '../../shared/gr-tooltip-content/gr-tooltip-content';
import '../gr-create-pointer-dialog/gr-create-pointer-dialog';
import '../gr-confirm-delete-item-dialog/gr-confirm-delete-item-dialog';
import '@material/web/textfield/outlined-text-field';
import '@material/web/chips/assist-chip';
import type {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import '../../shared/gr-list-view/gr-list-view';
import {ListLayoutController} from '../../shared/gr-list-view/gr-list-view';
import {GrCreatePointerDialog} from '../gr-create-pointer-dialog/gr-create-pointer-dialog';
import {
  BranchInfo,
  GitPersonInfo,
  GitRef,
  ProjectInfo,
  RepoName,
  ServerInfo,
  TagInfo,
  WebLinkInfo,
} from '../../../types/common';
import {firePageError} from '../../../utils/event-util';
import {getSafeAdminWebLinkUrl} from '../../../utils/admin-web-link-util';
import {computeMainCodeBrowserWeblink} from '../../../utils/weblink-util';
import {getAppContext} from '../../../services/app-context';
import {ErrorCallback} from '../../../api/rest';
import {grFormStyles} from '../../../styles/gr-form-styles';
import {sharedStyles} from '../../../styles/shared-styles';
import {materialStyles} from '../../../styles/gr-material-styles';
import {modalStyles} from '../../../styles/gr-modal-styles';
import {css, html, LitElement, nothing, PropertyValues} from 'lit';
import {customElement, property, query, state} from 'lit/decorators.js';
import {assertIsDefined} from '../../../utils/common-util';
import {subscribe} from '../../lit/subscription-controller';
import {configModelToken} from '../../../models/config/config-model';
import {resolve} from '../../../models/dependency';
import {
  createRepoUrl,
  RepoDetailView,
  RepoViewState,
} from '../../../models/views/repo';

const PGP_START = '-----BEGIN PGP SIGNATURE-----';

declare global {
  interface HTMLElementTagNameMap {
    'gr-repo-detail-list': GrRepoDetailList;
  }
}

@customElement('gr-repo-detail-list')
export class GrRepoDetailList extends LitElement {
  @query('#modal')
  private readonly modal?: HTMLDialogElement;

  @query('#createModal')
  private readonly createModal?: HTMLDialogElement;

  @query('#createNewModal')
  private readonly createNewModal?: GrCreatePointerDialog;

  @property({type: Object})
  params?: RepoViewState;

  @property()
  newItemName = false;

  @state()
  detailType?: RepoDetailView.BRANCHES | RepoDetailView.TAGS;

  @state() isOwner = false;

  @state() private canAdd = false;

  @state() loggedIn = false;

  @state() offset = 0;

  @state() repo?: RepoName;

  @state() items?: BranchInfo[] | TagInfo[];

  @state() readonly itemsPerPage = 25;

  @state() loading = true;

  @state() filter?: string;

  @state() refName?: GitRef;

  @state() isEditing = false;

  @state() revisedRef?: GitRef;

  @state() serverConfig?: ServerInfo;

  private itemsRequestId = 0;

  private readonly restApiService = getAppContext().restApiService;

  private readonly getConfigModel = resolve(this, configModelToken);

  constructor() {
    super();

    new ListLayoutController(this);

    subscribe(
      this,
      () => this.getConfigModel().serverConfig$,
      config => (this.serverConfig = config)
    );
  }

  static override get styles() {
    return [
      materialStyles,
      grFormStyles,
      sharedStyles,
      modalStyles,
      css`
        :host {
          --ref-list-inline-padding: 12px;
          --repo-list-inline-padding: var(--ref-list-inline-padding);
          /* Let the page scroll; clip only the rounded outer list surface. */
          --list-surface-overflow: clip;
          --list-content-overflow: visible;

          --ref-list-surface: var(--background-color-primary);
          --ref-list-divider: var(--border-color);
          --ref-list-accent: var(--link-color);
          --ref-card-radius: 12px;

          --ref-list-header-surface: color-mix(
            in srgb,
            var(--ref-list-surface) 94%,
            var(--primary-text-color)
          );

          --ref-list-hover-surface: color-mix(
            in srgb,
            var(--ref-list-surface) 97%,
            var(--primary-text-color)
          );

          --ref-label-surface: color-mix(
            in srgb,
            var(--ref-list-surface) 93%,
            var(--primary-text-color)
          );

          --ref-list-shadow: 0 1px 3px
            color-mix(in srgb, var(--primary-text-color) 12%, transparent);

          box-sizing: border-box;
          display: block;
          max-width: 100%;
          min-width: 0;
          padding: 0 var(--ref-list-inline-padding) 16px;
        }

        /* Page heading */

        .pageHeading {
          align-items: start;
          display: var(--admin-detail-heading-display, grid);
          gap: 4px 10px;
          grid-template-columns: auto minmax(0, 1fr);
          min-width: 0;
        }

        .headingIcon {
          color: var(--primary-text-color);
          display: block;
          flex-shrink: 0;
          grid-column: 1;
          grid-row: 1;
          height: 24px;
          margin-block-start: 3px;
          width: 24px;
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

        /* Shared table styles */

        .genericList {
          border-collapse: collapse;
          border-spacing: 0;
          box-sizing: border-box;
          max-width: 100%;
          min-width: 0;
          width: 100%;
        }

        .genericList th,
        .genericList td {
          box-sizing: border-box;
          min-width: 0;
          text-align: start;
          vertical-align: middle;
        }

        /* Branch and tag names */

        .nameContent {
          align-items: center;
          display: flex;
          flex-wrap: wrap;
          gap: 4px 8px;
          min-width: 0;
        }

        .refName {
          color: var(--primary-text-color);
          font-size: 14px;
          font-weight: var(--font-weight-medium);
          line-height: 22px;
          max-width: 100%;
          min-width: 0;
          overflow-wrap: anywhere;
          white-space: normal;
          word-break: normal;
        }

        a.refName {
          text-decoration: none;
        }

        a.refName:hover {
          text-decoration: underline;
        }

        a.refName:focus-visible {
          border-radius: 4px;
          outline: 2px solid var(--ref-list-accent);
          outline-offset: 2px;
        }

        /* Default branch indicator */

        .defaultBranchTooltip {
          display: inline-flex;
          flex: 0 0 auto;
          max-width: 100%;
        }

        .defaultBranchLabel {
          align-items: center;
          background-color: var(--ref-label-surface);
          border: 1px solid var(--ref-list-divider);
          border-radius: 5px;
          box-sizing: border-box;
          color: var(--deemphasized-text-color);
          display: inline-flex;
          font-size: 11px;
          font-weight: var(--font-weight-medium);
          line-height: 16px;
          padding: 2px 7px;
          white-space: nowrap;
        }

        /* Revision and copy button */

        .revisionContent {
          align-items: center;
          display: flex;
          gap: 8px;
          min-width: 0;
          width: 100%;
        }

        .revisionContent.symbolic {
          flex-wrap: wrap;
        }

        .revisionValue {
          color: var(--primary-text-color);
          display: block;
          flex: 0 1 auto;
          font-family: var(--monospace-font-family, monospace);
          font-size: 12px;
          font-weight: var(--font-weight-normal, 400);
          line-height: 20px;
          margin: 0;
          max-width: 100%;
          min-width: 0;
          overflow-wrap: anywhere;
          text-align: start;
          white-space: normal;
          word-break: normal;
        }

        .revisionCopy {
          --gr-copy-clipboard-icon-color: var(--deemphasized-text-color);

          align-items: center;
          display: inline-flex;
          flex: 0 0 auto;
          justify-content: center;
          margin: 0;
          min-height: 28px;
          min-width: 28px;
        }

        .revisionCopy:hover,
        .revisionCopy:focus-within {
          --gr-copy-clipboard-icon-color: var(--primary-text-color);
        }

        .fieldLabel {
          color: var(--deemphasized-text-color);
          display: none;
          font-size: 12px;
          font-weight: var(--font-weight-normal, 400);
          line-height: 18px;
        }

        .placeholder {
          color: var(--deemphasized-text-color);
        }

        /* Row action buttons */

        .rowAction {
          --row-action-color: var(--primary-text-color);
          --row-action-height: 36px;
          --gr-button-text-color: var(--row-action-color);
          --gr-button-padding: 0 10px;

          align-items: stretch;
          background-color: var(--ref-list-surface);
          border: 1px solid var(--ref-list-divider);
          border-radius: 8px;
          box-sizing: border-box;
          display: inline-flex;
          flex: 0 0 auto;
          font-size: 13px;
          justify-content: center;
          line-height: 20px;
          margin: 0;
          min-height: var(--row-action-height);
          vertical-align: middle;
          white-space: nowrap;
        }

        .rowAction::part(md-text-button) {
          --md-text-button-container-shape: 7px;
          --md-text-button-label-text-color: var(--row-action-color);
          --md-text-button-hover-label-text-color: var(--row-action-color);
          --md-text-button-focus-label-text-color: var(--row-action-color);
          --md-text-button-pressed-label-text-color: var(--row-action-color);
          --md-text-button-disabled-label-text-color: var(
            --disabled-foreground
          );
          --md-text-button-hover-state-layer-opacity: 0;

          background: transparent;
          border-radius: 7px;
          box-sizing: border-box;
          flex: 1 1 auto;
          min-height: calc(var(--row-action-height) - 2px);
          width: 100%;
        }

        .rowAction:not([disabled]):hover::part(md-text-button) {
          background: color-mix(
            in srgb,
            var(--row-action-color) 9%,
            transparent
          );
        }

        .rowAction:focus-visible {
          outline: 2px solid var(--link-color);
          outline-offset: 2px;
        }

        .rowAction[disabled] {
          --row-action-color: var(--disabled-foreground);
        }

        .rowAction[disabled]::part(md-text-button) {
          background: transparent;
          cursor: default;
        }

        .rowAction[hidden] {
          display: none;
        }

        .rowActionContent {
          align-items: center;
          display: inline-flex;
          gap: 6px;
          justify-content: center;
        }

        .rowActionContent gr-icon {
          --gr-icon-size: 16px;
          flex: none;
          height: 16px;
          width: 16px;
        }

        .editBtn,
        .deleteButton {
          --gr-button-padding: 0 8px;
          --md-text-button-label-text-size: 12px;

          font-size: 12px;
        }

        .editBtn .rowActionContent,
        .deleteButton .rowActionContent {
          gap: 4px;
        }

        .editBtn {
          min-width: 56px;
        }

        .deleteButton {
          --row-action-color: var(--error-text-color, #b3261e);
        }

        .deleteButton gr-icon {
          --gr-icon-color: var(--row-action-color);
          color: var(--row-action-color);
        }

        .deleteButton:not([disabled]):hover {
          border-color: color-mix(
            in srgb,
            var(--row-action-color) 40%,
            var(--ref-list-divider)
          );
        }

        .deleteButton:not(.show) {
          display: none;
        }

        .saveBtn {
          --row-action-color: var(--ref-list-accent);
        }

        /* HEAD revision editor */

        .revisionEdit {
          align-items: center;
          display: flex;
          flex-wrap: wrap;
          gap: var(--spacing-s);
          min-width: 0;
          width: 100%;
        }

        .revisionEdit md-outlined-text-field {
          --md-outlined-text-field-container-shape: 8px;

          --md-outlined-text-field-outline-color: var(--ref-list-divider);

          --md-outlined-text-field-focus-outline-color: var(--ref-list-accent);

          --md-outlined-text-field-input-text-color: var(--primary-text-color);

          --md-outlined-text-field-input-text-font: var(--font-family);

          --md-outlined-text-field-input-text-size: 13px;
          --md-outlined-text-field-input-text-line-height: 20px;

          --md-outlined-field-top-space: 10px;
          --md-outlined-field-bottom-space: 10px;

          background-color: var(--ref-list-surface);
          border-radius: 8px;
          box-sizing: border-box;
          flex: 1 1 140px;
          max-width: 260px;
          min-width: 0;
          width: 100%;
        }

        .revisionEditorActions {
          align-items: center;
          display: flex;
          flex: 0 0 auto;
          flex-wrap: wrap;
          gap: var(--spacing-s);
          min-width: 0;
        }

        /* Tag messages and tagger information */

        .messageText {
          color: var(--primary-text-color);
          font-size: 13px;
          line-height: 20px;
          margin: 0;
          min-width: 0;
          overflow-wrap: anywhere;
          white-space: pre-wrap;
        }

        .taggerDetails {
          align-items: flex-start;
          display: flex;
          flex-direction: column;
          gap: 4px;
          min-width: 0;
          overflow-wrap: anywhere;
        }

        .taggerDetails gr-account-label {
          max-width: 100%;
          min-width: 0;
        }

        .taggerDate {
          color: var(--deemphasized-text-color);
          font-size: 12px;
          line-height: 18px;
          max-width: 100%;
          overflow-wrap: anywhere;
        }

        /* Repository browser chips */

        .repositoryChips {
          align-items: center;
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          max-width: 100%;
          min-width: 0;
        }

        .repositoryChips gr-tooltip-content {
          align-items: center;
          display: inline-flex;
          flex: 0 1 auto;
          max-width: 100%;
          min-width: 0;
        }

        .repositoryChip {
          --md-assist-chip-container-height: 30px;
          --md-assist-chip-container-shape: 7px;

          --md-assist-chip-outline-color: var(--ref-list-divider);

          --md-assist-chip-focus-outline-color: var(--ref-list-accent);

          --md-assist-chip-label-text-color: var(--primary-text-color);

          --md-assist-chip-hover-label-text-color: var(--primary-text-color);

          --md-assist-chip-focus-label-text-color: var(--primary-text-color);

          --md-assist-chip-pressed-label-text-color: var(--primary-text-color);

          --md-assist-chip-leading-icon-color: var(--primary-text-color);

          --md-assist-chip-hover-leading-icon-color: var(--primary-text-color);

          --md-assist-chip-focus-leading-icon-color: var(--primary-text-color);

          --md-assist-chip-pressed-leading-icon-color: var(
            --primary-text-color
          );

          --md-assist-chip-hover-state-layer-color: var(--primary-text-color);

          --md-assist-chip-pressed-state-layer-color: var(--primary-text-color);

          --md-assist-chip-label-text-font: var(--font-family);
          --md-assist-chip-label-text-size: 12px;

          --md-assist-chip-label-text-weight: var(--font-weight-medium);

          --md-assist-chip-label-text-line-height: 18px;

          --md-assist-chip-icon-size: 18px;
          --md-assist-chip-icon-label-space: 6px;
          --md-assist-chip-leading-space: 10px;
          --md-assist-chip-trailing-space: 10px;
          --md-assist-chip-with-leading-icon-leading-space: 8px;

          --md-sys-color-secondary: var(--primary-text-color);

          background-color: var(--ref-list-surface);
          border-radius: 7px;
          box-sizing: border-box;
          flex: 0 1 auto;
          max-width: 100%;
          min-width: 0;
        }

        .repositoryChip gr-icon,
        .repositoryChip img {
          display: block;
          flex: none;
          height: var(--md-assist-chip-icon-size);
          /* Keep the gap even when local styles override the slot margin. */
          margin-inline-end: var(--md-assist-chip-icon-label-space);
          width: var(--md-assist-chip-icon-size);
        }

        .repositoryChip gr-icon {
          --gr-icon-size: var(--md-assist-chip-icon-size);

          color: var(--primary-text-color);
        }

        .repositoryChip img {
          object-fit: contain;
        }

        /* Loading and empty states */

        .genericList .loadingMsg td,
        .genericList .emptyRow td {
          color: var(--deemphasized-text-color);
          font-size: 14px;
          padding: 32px 16px;
          text-align: center;
        }

        /*
         * Mobile layout.
         *
         * Width-dependent styling uses the attributes
         * supplied by ListLayoutController.
         */

        :host(:not([desktop-layout])) .genericList,
        :host(:not([desktop-layout])) .genericList tbody {
          background-color: transparent;
          display: block;
          max-width: 100%;
          min-width: 0;
          width: 100%;
        }

        :host(:not([desktop-layout])) .genericList thead {
          display: none;
        }

        /* Mobile branch and tag cards */

        :host(:not([desktop-layout])) .genericList tr.table {
          background-color: var(--ref-list-surface);
          border: 1px solid var(--ref-list-divider);
          border-radius: var(--ref-card-radius);
          box-shadow: var(--ref-list-shadow);
          box-sizing: border-box;
          column-gap: 10px;
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto;
          margin-block-end: 12px;
          max-width: 100%;
          min-width: 0;
          padding: 12px;
          row-gap: 8px;
          width: 100%;
        }

        :host(:not([desktop-layout])) .genericList tr.table:last-child {
          margin-block-end: 0;
        }

        :host(:not([desktop-layout])) .genericList tr.table td {
          border: none;
          display: block;
          max-width: 100%;
          min-width: 0;
          padding: 0;
          text-align: start;
          white-space: normal;
          width: auto;
        }

        /* Mobile card name */

        :host(:not([desktop-layout])) .genericList tr.table td.name {
          grid-column: 1 / -1;
        }

        :host(:not([desktop-layout])) .refName {
          font-size: 15px;
          line-height: 22px;
        }

        :host(:not([desktop-layout])) .nameContent {
          gap: 4px 8px;
        }

        :host(:not([desktop-layout])) .defaultBranchLabel {
          font-size: 11px;
          line-height: 16px;
        }

        /* Mobile revision information */

        :host(:not([desktop-layout])) .genericList tr.table td.revision {
          display: grid;
          gap: 4px;
          grid-column: 1 / -1;
          grid-template-columns: minmax(0, 1fr);
        }

        :host(:not([desktop-layout])) .fieldLabel {
          display: block;
        }

        :host(:not([desktop-layout])) .revisionContent {
          gap: 6px;
        }

        :host(:not([desktop-layout])) .revisionValue {
          font-size: 12px;
          line-height: 18px;
          overflow-wrap: anywhere;
        }

        :host(:not([desktop-layout])) .revisionCopy {
          min-height: 32px;
          min-width: 32px;
        }

        /*
         * HEAD uses a compact revision row because it
         * contains a branch name rather than a commit hash.
         */

        :host(:not([desktop-layout]))
          .genericList
          tr.table
          td.symbolicRevision:not(.editing) {
          align-items: center;
          column-gap: 10px;
          grid-template-columns: 64px minmax(0, 1fr);
        }

        /* Mobile HEAD editor */

        :host(:not([desktop-layout])) .revisionEdit {
          align-items: stretch;
          flex-direction: column;
        }

        :host(:not([desktop-layout])) .revisionEdit md-outlined-text-field {
          flex: 0 0 auto;
          max-width: none;
          width: 100%;
        }

        :host(:not([desktop-layout])) .revisionEditorActions {
          justify-content: flex-end;
        }

        /* Mobile tag fields */

        :host(:not([desktop-layout])) .genericList tr.table td.message,
        :host(:not([desktop-layout])) .genericList tr.table td.tagger {
          display: grid;
          gap: 4px;
          grid-column: 1 / -1;
          grid-template-columns: minmax(0, 1fr);
        }

        :host(:not([desktop-layout]))
          .genericList
          tr.table
          td.message[data-empty],
        :host(:not([desktop-layout]))
          .genericList
          tr.table
          td.tagger[data-empty] {
          display: none;
        }

        :host(:not([desktop-layout])) .messageText {
          color: var(--deemphasized-text-color);
          font-size: 12px;
          line-height: 18px;
        }

        :host(:not([desktop-layout])) .taggerDetails {
          align-items: center;
          flex-direction: row;
          flex-wrap: wrap;
          gap: 4px 8px;
        }

        /* Mobile repository browser */

        :host(:not([desktop-layout]))
          .genericList
          tr.table
          td.repositoryBrowser {
          align-self: center;
          grid-column: 1;
        }

        :host(:not([desktop-layout]))
          .genericList
          tr.table
          td.repositoryBrowser[data-empty] {
          display: none;
        }

        :host(:not([desktop-layout]))
          .genericList
          tr.table:not([data-deletable])
          td.repositoryBrowser {
          grid-column: 1 / -1;
        }

        :host(:not([desktop-layout])) .repositoryChips {
          gap: 8px 6px;
          padding-block: 4px;
        }

        :host(:not([desktop-layout])) .repositoryChip {
          --md-assist-chip-container-height: 36px;
          --md-assist-chip-label-text-size: 12px;
          --md-assist-chip-leading-space: 8px;
          --md-assist-chip-trailing-space: 8px;
        }

        /* Mobile Delete button */

        :host(:not([desktop-layout])) .genericList tr.table td.delete {
          align-self: center;
          grid-column: 2;
          justify-self: end;
        }

        :host(:not([desktop-layout]))
          .genericList
          tr.table
          td.delete[data-empty] {
          display: none;
        }

        :host(:not([desktop-layout])) .rowAction {
          --row-action-height: 44px;
        }

        :host(:not([desktop-layout])) .editBtn,
        :host(:not([desktop-layout])) .deleteButton {
          --row-action-height: 36px;
        }

        /*
         * Place the divider above the actions, rather
         * than between revision and tag metadata.
         */

        :host(:not([desktop-layout])) .cardDivider {
          background-color: var(--ref-list-divider);
          display: block;
          grid-column: 1 / -1;
          height: 1px;
          margin-block-start: 2px;
          width: 100%;
        }

        /* Mobile loading and empty states */

        :host(:not([desktop-layout])) .genericList .loadingMsg,
        :host(:not([desktop-layout])) .genericList .emptyRow,
        :host(:not([desktop-layout])) .genericList .loadingMsg td,
        :host(:not([desktop-layout])) .genericList .emptyRow td {
          display: block;
        }

        :host(:not([desktop-layout])) .genericList .emptyRow {
          background-color: var(--ref-list-surface);
          border: 1px solid var(--ref-list-divider);
          border-radius: var(--ref-card-radius);
          box-shadow: var(--ref-list-shadow);
        }

        /* Narrow mobile layout */

        :host([narrow-layout]) {
          --ref-list-inline-padding: 8px;
        }

        :host([narrow-layout]) .genericList tr.table {
          column-gap: 8px;
          padding: 10px;
          row-gap: 8px;
        }

        :host([narrow-layout]) .repositoryChip {
          --md-assist-chip-label-text-size: 11px;
          --md-assist-chip-leading-space: 7px;
          --md-assist-chip-trailing-space: 7px;
        }

        /* Exceptionally narrow mobile layout */

        :host([very-narrow-layout]) .genericList tr.table td.repositoryBrowser {
          grid-column: 1 / -1;
        }

        :host([very-narrow-layout]) .genericList tr.table td.delete {
          grid-column: 1 / -1;
        }

        :host([very-narrow-layout])
          .genericList
          tr.table
          td.symbolicRevision:not(.editing) {
          grid-template-columns: minmax(0, 1fr);
        }

        /* Desktop layout */

        :host([desktop-layout]) .rowAction {
          --row-action-height: 32px;
        }

        :host([desktop-layout]) .editBtn,
        :host([desktop-layout]) .deleteButton {
          --row-action-height: 28px;
        }

        :host([desktop-layout]) {
          --ref-list-inline-padding: 28px;

          padding: 32px var(--ref-list-inline-padding) 24px;
        }

        /* Desktop heading */

        :host([desktop-layout]) .pageHeading {
          column-gap: var(--spacing-m);
        }

        :host([desktop-layout]) .headingIcon {
          height: 28px;
          width: 28px;
        }

        :host([desktop-layout]) .pageHeading h1 {
          font-size: 26px;
          line-height: 34px;
        }

        :host([desktop-layout]) .pageHeading p {
          font-size: 14px;
          line-height: 20px;
        }

        /* Desktop table */

        :host([desktop-layout]) .genericList {
          background-color: var(--ref-list-surface);
          display: table;
          table-layout: fixed;
        }

        :host([desktop-layout]) .genericList th,
        :host([desktop-layout]) .genericList td {
          padding: 4px 12px;
          text-align: start;
          vertical-align: middle;
        }

        :host([desktop-layout]) .genericList th {
          background-color: var(--ref-list-header-surface);
          color: var(--primary-text-color);
          font-size: 13px;
          font-weight: var(--font-weight-medium);
          line-height: 20px;
          overflow-wrap: anywhere;
          padding-block: 8px;
        }

        :host([desktop-layout]) .genericList td {
          border-block-end: 1px solid var(--ref-list-divider);
          color: var(--primary-text-color);
          font-size: 14px;
          line-height: 20px;
          overflow-wrap: anywhere;
        }

        :host([desktop-layout]) .genericList tr.table:hover {
          background-color: var(--ref-list-hover-surface);
        }

        /* Desktop branch column widths */

        :host([desktop-layout]) .genericList.branches th.name {
          width: 23%;
        }

        :host([desktop-layout]) .genericList.branches th.revision {
          width: 42%;
        }

        /*
         * Repository browser receives the remaining width.
         *
         * This allows multiple browser chips to appear
         * side by side instead of creating oversized rows.
         */

        :host([desktop-layout]) .genericList.branches th.repositoryBrowser {
          width: auto;
        }

        /* Desktop tag column widths */

        :host([desktop-layout]) .genericList.tags th.name {
          width: 11%;
        }

        :host([desktop-layout]) .genericList.tags th.revision {
          width: 29%;
        }

        :host([desktop-layout]) .genericList.tags th.message {
          width: 13%;
        }

        :host([desktop-layout]) .genericList.tags th.tagger {
          width: 12%;
        }

        /*
         * Leave the remaining width available to the
         * repository browser column.
         */

        :host([desktop-layout]) .genericList.tags th.repositoryBrowser {
          width: auto;
        }

        :host([desktop-layout]) .genericList th.delete {
          width: 108px;
        }

        /* Desktop repository browser */

        :host([desktop-layout]) .repositoryChips {
          align-items: center;
          flex-direction: row;
          flex-wrap: wrap;
          gap: 6px;
          padding: 0;
        }

        /* Desktop Delete button */

        :host([desktop-layout]) .genericList td.delete {
          padding-inline-end: 16px;
          text-align: end;
          vertical-align: middle;
        }

        :host([desktop-layout]) .deleteButton {
          display: inline-flex;
          margin: 0;
          vertical-align: middle;
        }

        :host([desktop-layout]) .deleteButton[hidden] {
          display: none;
        }

        :host([desktop-layout]) .cardDivider {
          display: none;
        }

        /* Desktop loading and empty states */

        :host([desktop-layout]) .genericList .loadingMsg td,
        :host([desktop-layout]) .genericList .emptyRow td {
          padding: 32px 16px;
          text-align: center;
        }

        /* Compact desktop layout */

        :host([compact-desktop-layout]) {
          --ref-list-inline-padding: 16px;
        }

        :host([compact-desktop-layout]) .pageHeading h1 {
          font-size: 24px;
        }

        :host([compact-desktop-layout]) .genericList th,
        :host([compact-desktop-layout]) .genericList td {
          padding-inline: 10px;
        }

        :host([compact-desktop-layout]) .genericList th.delete {
          width: 92px;
        }

        :host([compact-desktop-layout]) .repositoryChip {
          --md-assist-chip-label-text-size: 11px;
          --md-assist-chip-leading-space: 8px;
          --md-assist-chip-trailing-space: 8px;
        }

        :host([compact-desktop-layout]) .repositoryChips {
          gap: 4px;
        }
      `,
    ];
  }

  override render() {
    if (!this.repo || !this.detailType) return nothing;

    const isBranches = this.detailType === RepoDetailView.BRANCHES;

    return html`
      <gr-list-view
        modern-layout
        .createNew=${this.loggedIn && (!isBranches || this.canAdd)}
        .createNewText=${isBranches ? 'Create Branch' : 'Create Tag'}
        .createNewIcon=${'add'}
        .filterPlaceholder=${isBranches ? 'Filter branches' : 'Filter tags'}
        .filter=${this.filter}
        .itemsPerPage=${this.itemsPerPage}
        .items=${this.items}
        .loading=${this.loading}
        .offset=${this.offset}
        .path=${this.getPath()}
        @create-clicked=${() => this.handleCreateClicked()}
      >
        <slot name="admin-heading" slot="mobile-heading"></slot>
        <slot name="admin-tabs" slot="after-heading"></slot>
        ${this.renderHeading()} ${this.renderTable()}
      </gr-list-view>

      ${this.renderDeleteDialog()} ${this.renderCreateDialog()}
    `;
  }

  private renderHeading() {
    const isBranches = this.detailType === RepoDetailView.BRANCHES;

    return html`
      <div class="pageHeading" slot="heading">
        ${this.renderHeadingIcon(isBranches)}

        <h1>${isBranches ? 'Branches' : 'Tags'}</h1>

        <p>
          ${isBranches
            ? 'Browse and manage repository branches.'
            : 'Browse and manage repository tags.'}
        </p>
      </div>
    `;
  }

  private renderHeadingIcon(isBranches: boolean) {
    if (isBranches) {
      return html`
        <svg
          class="headingIcon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
          focusable="false"
        >
          <circle cx="6" cy="5" r="3"></circle>
          <circle cx="18" cy="6" r="3"></circle>
          <circle cx="6" cy="19" r="3"></circle>
          <path d="M6 8v8"></path>
          <path d="M18 9c0 5-5 7-9 7H6"></path>
        </svg>
      `;
    }

    return html`
      <svg
        class="headingIcon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M3 3h8l10 10-8 8L3 11V3z"></path>
        <circle cx="7.5" cy="7.5" r="1.5"></circle>
      </svg>
    `;
  }

  private renderTable() {
    const isTags = this.detailType === RepoDetailView.TAGS;
    const columnCount = isTags ? 6 : 4;

    return html`
      <table
        id="list"
        class="genericList ${isTags ? 'tags' : 'branches'}"
        role="table"
        aria-label=${isTags ? 'Tags' : 'Branches'}
        aria-busy=${this.loading ? 'true' : 'false'}
      >
        <thead role="rowgroup">
          <tr class="headerRow" role="row">
            <th class="name topHeader" scope="col" role="columnheader">Name</th>

            <th class="revision topHeader" scope="col" role="columnheader">
              Revision
            </th>

            ${isTags
              ? html`
                  <th class="message topHeader" scope="col" role="columnheader">
                    Message
                  </th>

                  <th class="tagger topHeader" scope="col" role="columnheader">
                    Tagger
                  </th>
                `
              : nothing}

            <th
              class="repositoryBrowser topHeader"
              scope="col"
              role="columnheader"
            >
              Repository browser
            </th>

            <th
              class="delete topHeader"
              scope="col"
              role="columnheader"
              aria-label="Actions"
            ></th>
          </tr>
        </thead>

        <tbody role="rowgroup">
          ${this.loading
            ? html`
                <tr id="loading" class="loadingMsg loading" role="row">
                  <td colspan=${columnCount} role="cell">Loading...</td>
                </tr>
              `
            : this.renderItems(columnCount)}
        </tbody>
      </table>
    `;
  }

  private renderItems(columnCount: number) {
    if (!this.items?.length) {
      const itemName =
        this.detailType === RepoDetailView.BRANCHES ? 'branches' : 'tags';

      return html`
        <tr class="emptyRow" role="row">
          <td colspan=${columnCount} role="cell" aria-live="polite">
            ${this.filter?.trim()
              ? `No matching ${itemName} found.`
              : `No ${itemName} found.`}
          </td>
        </tr>
      `;
    }

    return this.items
      .slice(0, this.itemsPerPage)
      .map((item, index) => this.renderItemList(item, index));
  }

  private renderItemList(item: BranchInfo | TagInfo, index: number) {
    const isTags = this.detailType === RepoDetailView.TAGS;

    const name = this.stripRefs(item.ref, this.detailType);

    const isHead = !isTags && item.ref === 'HEAD';

    const canEdit =
      this.computeCanEditClass(item.ref, this.detailType, this.isOwner) ===
      'canEdit';

    const isEditing = canEdit && this.isEditing;

    const canDelete = item.can_delete === true;

    const webLinks = this.computeWeblink(item)
      .map(link => this.renderWeblink(link))
      .filter(link => link !== nothing);

    const hasActions = canDelete || webLinks.length > 0;

    return html`
      <tr
        class="table"
        role="row"
        ?data-deletable=${canDelete}
        ?data-actions=${hasActions}
      >
        <td class="${this.detailType} name" role="cell">
          ${this.renderItemName(item, name, isHead)}
        </td>

        <td
          class="${this.detailType} revision
            ${canEdit ? 'canEdit' : ''}
            ${isEditing ? 'editing' : ''}
            ${isHead ? 'symbolicRevision' : ''}"
          role="cell"
        >
          <span class="fieldLabel"> ${isHead ? 'Branch' : 'Revision'} </span>

          ${isEditing
            ? this.renderRevisionEditor(index)
            : this.renderRevision(item, index, isHead, canEdit)}
        </td>

        ${isTags ? this.renderTagFields(item as TagInfo) : nothing}

        <td
          class="repositoryBrowser"
          role="cell"
          ?data-empty=${!webLinks.length}
        >
          ${webLinks.length
            ? html`
                <div
                  class="repositoryChips"
                  role="group"
                  aria-label="Repository browsers for ${name}"
                >
                  ${webLinks}
                </div>
              `
            : html`<span class="placeholder">—</span>`}
        </td>

        <td class="delete" role="cell" ?data-empty=${!canDelete}>
          ${this.renderDeleteButton(name, index, canDelete)}
        </td>
      </tr>
    `;
  }

  private renderItemName(
    item: BranchInfo | TagInfo,
    name: string,
    isHead: boolean
  ) {
    const href = getSafeAdminWebLinkUrl(this.computeFirstWebLink(item)?.url);

    return html`
      <div class="nameContent">
        ${href
          ? html`<a class="refName" href=${href}>${name}</a>`
          : html`<span class="refName">${name}</span>`}
        ${isHead ? this.renderDefaultBranchLabel() : nothing}
      </div>
    `;
  }

  private renderDefaultBranchLabel() {
    return html`
      <gr-tooltip-content
        class="defaultBranchTooltip"
        has-tooltip
        title="HEAD determines the default branch checked out when cloning this repository without specifying a branch."
      >
        <span class="defaultBranchLabel">Default branch</span>
      </gr-tooltip-content>
    `;
  }

  private renderRevision(
    item: BranchInfo | TagInfo,
    index: number,
    isHead: boolean,
    canEdit: boolean
  ) {
    return html`
      <div class="revisionContent ${isHead ? 'symbolic' : ''}">
        <code class="revisionValue revisionNoEditing">${item.revision}</code>

        ${!isHead && item.revision
          ? this.renderRevisionCopy(item.revision)
          : nothing}
        ${canEdit
          ? html`
              <gr-tooltip-content has-tooltip title="Change the default branch">
                <gr-button
                  class="rowAction editBtn"
                  link
                  touch-target="none"
                  data-index=${index}
                  aria-label="Edit default branch"
                  @click=${() => this.handleEditRevision(index)}
                >
                  <span class="rowActionContent">
                    <gr-icon icon="edit" aria-hidden="true"></gr-icon>
                    <span>Edit</span>
                  </span>
                </gr-button>
              </gr-tooltip-content>
            `
          : nothing}
      </div>
    `;
  }

  private renderRevisionCopy(revision: string) {
    return html`
      <gr-copy-clipboard
        class="revisionCopy"
        .text=${revision}
        .hideInput=${true}
        .buttonTitle=${'Copy revision'}
        .copyTargetName=${'Revision'}
      ></gr-copy-clipboard>
    `;
  }

  private renderRevisionEditor(index: number) {
    return html`
      <div class="revisionEdit editing">
        <md-outlined-text-field
          class="editItem"
          aria-label="Default branch"
          placeholder="Branch name"
          .value=${this.revisedRef ?? ''}
          @input=${(e: Event) => {
            const target = e.currentTarget as MdOutlinedTextField;

            this.revisedRef = target.value as GitRef;
          }}
          @keydown=${(e: KeyboardEvent) => {
            if (e.isComposing) return;

            if (e.key === 'Enter') {
              e.preventDefault();
              this.handleSaveRevision(index);
            } else if (e.key === 'Escape') {
              e.preventDefault();
              this.handleCancelRevision();
            }
          }}
        ></md-outlined-text-field>

        <div class="revisionEditorActions">
          <gr-button
            class="rowAction cancelBtn editItem"
            link
            touch-target="none"
            @click=${() => this.handleCancelRevision()}
          >
            <span class="rowActionContent">
              <gr-icon icon="close" aria-hidden="true"></gr-icon>
              <span>Cancel</span>
            </span>
          </gr-button>

          <gr-button
            class="rowAction saveBtn editItem"
            link
            touch-target="none"
            data-index=${index}
            ?disabled=${!this.revisedRef?.trim()}
            @click=${() => this.handleSaveRevision(index)}
          >
            <span class="rowActionContent">
              <gr-icon icon="save" aria-hidden="true"></gr-icon>
              <span>Save</span>
            </span>
          </gr-button>
        </div>
      </div>
    `;
  }

  private renderTagFields(tag: TagInfo) {
    const message = tag.message?.split(PGP_START)[0].trim() ?? '';

    return html`
      <td class="message" role="cell" ?data-empty=${!message}>
        <span class="fieldLabel">Message</span>

        ${message
          ? html`<div class="messageText">${message}</div>`
          : html`<span class="placeholder">—</span>`}
      </td>

      <td class="tagger" role="cell" ?data-empty=${!tag.tagger}>
        <span class="fieldLabel">Tagger</span>

        ${tag.tagger
          ? this.renderTagger(tag.tagger)
          : html`<span class="placeholder">—</span>`}
      </td>
    `;
  }

  private renderTagger(tagger?: GitPersonInfo) {
    if (!tagger) return nothing;

    return html`
      <div class="taggerDetails">
        <gr-account-label .account=${tagger} clickable></gr-account-label>

        ${tagger.date
          ? html`
              <span class="taggerDate">
                <gr-date-formatter
                  withTooltip
                  .dateStr=${tagger.date}
                ></gr-date-formatter>
              </span>
            `
          : nothing}
      </div>
    `;
  }

  private renderWeblink(info: WebLinkInfo) {
    const url = getSafeAdminWebLinkUrl(info.url);
    const imageUrl = getSafeAdminWebLinkUrl(info.image_url);
    if (!url || !info.name) return nothing;

    return html`
      <gr-tooltip-content
        title=${info.tooltip ?? ''}
        ?has-tooltip=${!!info.tooltip}
      >
        <md-assist-chip
          class="repositoryChip"
          .label=${info.name}
          .href=${url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="${info.name} (opens in a new tab)"
          touch-target="none"
        >
          ${imageUrl
            ? html` <img slot="icon" src=${imageUrl} alt="" /> `
            : html`
                <gr-icon
                  slot="icon"
                  icon="open_in_new"
                  aria-hidden="true"
                ></gr-icon>
              `}
        </md-assist-chip>
      </gr-tooltip-content>
    `;
  }

  private renderDeleteButton(name: string, index: number, canDelete: boolean) {
    return html`
      <gr-button
        class="rowAction deleteButton ${canDelete ? 'show' : ''}"
        link
        touch-target="none"
        data-index=${index}
        ?hidden=${!canDelete}
        aria-label="Delete ${name}"
        @click=${() => this.handleDeleteItem(index)}
      >
        <span class="rowActionContent">
          <gr-icon icon="delete" aria-hidden="true"></gr-icon>
          <span>Delete</span>
        </span>
      </gr-button>
    `;
  }

  private renderDeleteDialog() {
    return html`
      <dialog id="modal" tabindex="-1">
        <gr-confirm-delete-item-dialog
          class="confirmDialog"
          .item=${this.refName}
          .itemTypeName=${this.computeItemName(this.detailType)}
          @confirm=${() => this.handleDeleteItemConfirm()}
          @cancel=${() => this.handleConfirmDialogCancel()}
        ></gr-confirm-delete-item-dialog>
      </dialog>
    `;
  }

  private renderCreateDialog() {
    return html`
      <dialog id="createModal" tabindex="-1">
        <gr-dialog
          id="createDialog"
          ?disabled=${!this.newItemName}
          confirm-label="Create"
          @confirm=${() => this.handleCreateItem()}
          @cancel=${() => this.handleCloseCreate()}
        >
          <div class="header" slot="header">
            Create ${this.computeItemName(this.detailType)}
          </div>

          <div class="main" slot="main">
            <gr-create-pointer-dialog
              id="createNewModal"
              .detailType=${this.computeItemName(this.detailType)}
              .itemDetail=${this.detailType}
              .repoName=${this.repo}
              @update-item-name=${() => this.handleUpdateItemName()}
            ></gr-create-pointer-dialog>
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
  determineRepoAccess(repo: RepoName) {
    this.canAdd = false;
    this.isOwner = false;

    return this.restApiService.getRepoAccess(repo).then(access => {
      if (this.repo !== repo) return;

      this.isOwner = !!access?.[repo]?.is_owner;
      this.canAdd = !!access?.[repo]?.can_add;
    });
  }

  // private but used in test
  paramsChanged() {
    if (!this.params?.repo) {
      return Promise.reject(new Error('undefined repo'));
    }

    const detail = this.params.detail;

    if (detail !== RepoDetailView.BRANCHES && detail !== RepoDetailView.TAGS) {
      return;
    }

    const repo = this.params.repo;

    if (this.repo !== repo) {
      this.isOwner = false;
      this.canAdd = false;
    }

    this.repo = repo;
    this.detailType = detail;
    this.filter = this.params.filter ?? '';
    this.offset = Number(this.params.offset ?? 0);

    this.isEditing = false;
    this.revisedRef = undefined;

    this.getLoggedIn().then(loggedIn => {
      if (this.repo !== repo) return;

      this.loggedIn = loggedIn;

      if (loggedIn) {
        this.determineRepoAccess(repo);
      } else {
        this.isOwner = false;
        this.canAdd = false;
      }
    });

    return this.getItems(
      this.filter,
      repo,
      this.itemsPerPage,
      this.offset,
      detail
    );
  }

  private async getItems(
    filter: string | undefined,
    repo: RepoName | undefined,
    itemsPerPage: number,
    offset: number | undefined,
    detailType?: string
  ) {
    if (filter === undefined || !repo || offset === undefined) {
      throw new Error('filter or repo or offset undefined');
    }

    if (
      detailType !== RepoDetailView.BRANCHES &&
      detailType !== RepoDetailView.TAGS
    ) {
      throw new Error('unknown detail type');
    }

    const requestId = ++this.itemsRequestId;

    this.loading = true;
    this.items = [];

    const errFn: ErrorCallback = response => {
      if (requestId === this.itemsRequestId) {
        firePageError(response);
      }
    };

    try {
      const items =
        detailType === RepoDetailView.BRANCHES
          ? await this.restApiService.getRepoBranches(
              filter,
              repo,
              itemsPerPage,
              offset,
              errFn
            )
          : await this.restApiService.getRepoTags(
              filter,
              repo,
              itemsPerPage,
              offset,
              errFn
            );

      /*
       * Prevent an old request from overwriting a newer
       * search or branch/tag navigation.
       */
      if (requestId !== this.itemsRequestId) return;

      this.items = items ?? [];
    } finally {
      if (requestId === this.itemsRequestId) {
        this.loading = false;
      }
    }
  }

  private getPath() {
    if (!this.repo || !this.detailType) return '';

    return createRepoUrl({
      repo: this.repo,
      detail: this.detailType,
    });
  }

  private computeWeblink(item: ProjectInfo | BranchInfo | TagInfo) {
    return item.web_links ?? [];
  }

  private computeFirstWebLink(item: ProjectInfo | BranchInfo | TagInfo) {
    return computeMainCodeBrowserWeblink(item.web_links, this.serverConfig);
  }

  // private but used in test
  stripRefs(item: GitRef, detailType?: RepoDetailView) {
    switch (detailType) {
      case RepoDetailView.BRANCHES:
        return item.replace(/^refs\/heads\//, '');

      case RepoDetailView.TAGS:
        return item.replace(/^refs\/tags\//, '');

      default:
        throw new Error('unknown detailType');
    }
  }

  // private but used in test
  getLoggedIn() {
    return this.restApiService.getLoggedIn();
  }

  private computeCanEditClass(
    ref?: GitRef,
    detailType?: RepoDetailView,
    isOwner?: boolean
  ) {
    /*
     * Only the actual symbolic HEAD reference is editable.
     *
     * Do not confuse refs/heads/HEAD or a tag named HEAD
     * with the repository's default branch reference.
     */
    return isOwner && detailType === RepoDetailView.BRANCHES && ref === 'HEAD'
      ? 'canEdit'
      : '';
  }

  private handleEditRevision(index: number) {
    const item = this.items?.[index];

    if (!item) return;

    if (
      this.computeCanEditClass(item.ref, this.detailType, this.isOwner) !==
      'canEdit'
    ) {
      return;
    }

    this.revisedRef = item.revision as GitRef;
    this.isEditing = true;

    this.updateComplete.then(() => {
      this.renderRoot
        .querySelector<MdOutlinedTextField>(
          '.revisionEdit md-outlined-text-field'
        )
        ?.focus();
    });
  }

  private handleCancelRevision() {
    this.isEditing = false;
    this.revisedRef = undefined;

    this.updateComplete.then(() => {
      this.renderRoot.querySelector<HTMLElement>('.editBtn')?.focus();
    });
  }

  // private but used in test
  handleSaveRevision(index: number) {
    const revisedRef = this.revisedRef?.trim();

    if (!revisedRef || !this.repo) return;

    const item = this.items?.[index];

    if (
      !item ||
      this.computeCanEditClass(item.ref, this.detailType, this.isOwner) !==
        'canEdit'
    ) {
      return;
    }

    return this.setRepoHead(this.repo, revisedRef as GitRef, index);
  }

  // private but used in test
  setRepoHead(repo: RepoName, ref: GitRef, index: number) {
    if (!this.items) return;

    return this.restApiService.setRepoHead(repo, ref).then(res => {
      if (res.status >= 400) return;

      /*
       * Do not modify another repository's list if
       * navigation occurred while saving HEAD.
       */
      if (this.repo !== repo || this.detailType !== RepoDetailView.BRANCHES) {
        return;
      }

      this.isEditing = false;
      this.revisedRef = undefined;

      const item = this.items?.[index];

      if (item?.ref === 'HEAD') {
        item.revision = ref;
      }

      /*
       * Changing HEAD may also change which branches
       * are eligible for deletion.
       */
      return this.refreshItems();
    });
  }

  // private but used in test
  computeItemName(detailType?: RepoDetailView) {
    switch (detailType) {
      case RepoDetailView.BRANCHES:
        return 'Branch';

      case RepoDetailView.TAGS:
        return 'Tag';

      case undefined:
        return '';

      default:
        throw new Error('unknown detailType');
    }
  }

  private refreshItems() {
    return this.getItems(
      this.filter,
      this.repo,
      this.itemsPerPage,
      this.offset,
      this.detailType
    );
  }

  private async handleDeleteItemConfirm() {
    assertIsDefined(this.modal, 'modal');

    this.modal.close();

    const repo = this.repo;
    const refName = this.refName;
    const detailType = this.detailType;

    if (!repo || !refName) {
      throw new Error('undefined repo or refName');
    }

    if (
      detailType !== RepoDetailView.BRANCHES &&
      detailType !== RepoDetailView.TAGS
    ) {
      throw new Error('unknown detail type');
    }

    const response =
      detailType === RepoDetailView.BRANCHES
        ? await this.restApiService.deleteRepoBranches(repo, refName)
        : await this.restApiService.deleteRepoTags(repo, refName);

    if (
      response.status === 204 &&
      this.repo === repo &&
      this.detailType === detailType
    ) {
      return this.refreshItems();
    }
  }

  private handleConfirmDialogCancel() {
    assertIsDefined(this.modal, 'modal');

    this.modal.close();
  }

  private handleDeleteItem(index: number) {
    const item = this.items?.[index];

    if (!item?.can_delete) return;

    assertIsDefined(this.modal, 'modal');

    const name = this.stripRefs(item.ref, this.detailType) as GitRef;

    if (!name) return;

    this.refName = name;

    this.modal.showModal();
  }

  // private but used in test
  handleCreateItem() {
    assertIsDefined(this.createNewModal, 'createNewModal');

    this.createNewModal.handleCreateItem();

    this.handleCloseCreate();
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
  }

  private handleUpdateItemName() {
    assertIsDefined(this.createNewModal, 'createNewModal');

    this.newItemName = !!this.createNewModal.itemName;
  }
}
