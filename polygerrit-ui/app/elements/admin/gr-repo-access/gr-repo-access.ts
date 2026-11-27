/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../gr-access-section/gr-access-section';
import '../../shared/gr-autocomplete/gr-autocomplete';
import '../../shared/gr-button/gr-button';
import '../../shared/gr-icon/gr-icon';
import {materialStyles} from '../../../styles/gr-material-styles';
import {RepoState} from '../../../constants/constants';
import {ListLayoutController} from '../../shared/gr-list-view/gr-list-view';
import {singleDecodeURL} from '../../../utils/url-util';
import {navigationToken} from '../../core/gr-navigation/gr-navigation';
import {
  AccessPermissions,
  toSortedPermissionsArray,
} from '../../../utils/access-util';
import '@material/web/button/outlined-button';
import '@material/web/textfield/outlined-text-field';
import '@material/web/iconbutton/icon-button';
import '@material/web/menu/menu';
import '@material/web/menu/menu-item';
import {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import {
  CapabilityInfoMap,
  GitRef,
  LabelNameToLabelTypeInfoMap,
  ProjectAccessInput,
  ProjectInfo,
  RepoAccessGroups,
  RepoName,
  UrlEncodedRepoName,
} from '../../../types/common';
import {GrButton} from '../../shared/gr-button/gr-button';
import {GrAccessSection} from '../gr-access-section/gr-access-section';
import {AutocompleteQuery} from '../../shared/gr-autocomplete/gr-autocomplete';
import {AutocompleteSuggestion} from '../../../utils/autocomplete-util';
import {
  EditableLocalAccessSectionInfo,
  PermissionAccessSection,
  PrimitiveValue,
  PropertyTreeNode,
} from './gr-repo-access-interfaces';
import {fireAlert, firePageError} from '../../../utils/event-util';
import {getAppContext} from '../../../services/app-context';
import {WebLinkInfo} from '../../../types/diff';
import {fontStyles} from '../../../styles/gr-font-styles';
import {sharedStyles} from '../../../styles/shared-styles';
import {css, html, LitElement, nothing, PropertyValues} from 'lit';
import {customElement, property, query, state} from 'lit/decorators.js';
import {assertIsDefined} from '../../../utils/common-util';
import {
  AutocompleteCommitEvent,
  ValueChangedEvent,
} from '../../../types/events';
import {resolve} from '../../../models/dependency';
import {createChangeUrl} from '../../../models/views/change';
import {throwingErrorCallback} from '../../shared/gr-rest-api-interface/gr-rest-apis/gr-rest-api-helper';
import {createRepoUrl, RepoDetailView} from '../../../models/views/repo';
import {ifDefined} from 'lit/directives/if-defined.js';
import {repeat} from 'lit/directives/repeat.js';

const NOTHING_TO_SAVE = 'No changes to save.';

const MAX_AUTOCOMPLETE_RESULTS = 50;

export interface AccessReferenceIndexEntry {
  index: number;
  id: string;
  permissions: number;
  deleted: boolean;
}

declare global {
  interface HTMLElementTagNameMap {
    'gr-repo-access': GrRepoAccess;
  }
}

/**
 * Fired when save is a no-op
 *
 * @event show-alert
 */
@customElement('gr-repo-access')
export class GrRepoAccess extends LitElement {
  @query('gr-access-section:last-of-type') accessSection?: GrAccessSection;

  @property({type: String})
  repo?: RepoName;

  // private but used in test
  @state() canUpload?: boolean = false; // restAPI can return undefined

  @state() disableSaveWithoutReview = true;

  @state() private repoState?: RepoState;

  // private but used in test
  @state() inheritFromFilter?: RepoName;

  // private but used in test
  @state() ownerOf?: GitRef[];

  // private but used in test
  @state() capabilities?: CapabilityInfoMap;

  // private but used in test
  @state() groups?: RepoAccessGroups;

  // private but used in test
  @state() inheritsFrom?: ProjectInfo;

  // private but used in test
  @state() labels?: LabelNameToLabelTypeInfoMap;

  // private but used in test
  @state() local?: EditableLocalAccessSectionInfo;

  // private but used in test
  @property({type: Boolean}) editing = false;

  // private but used in test
  @state() modified = false;

  // private but used in test
  @state() sections?: PermissionAccessSection[];

  // Updated by ListLayoutController when the desktop breakpoint changes.
  @property({type: Boolean, attribute: 'desktop-layout'})
  private desktopLayout = false;

  // Opt in from gr-admin-view. Standalone and mobile views keep the selector.
  @property({type: Boolean, attribute: 'sidebar-reference-index'})
  sidebarReferenceIndex = false;

  // Repository access reference index.
  // Reflect the open state so gr-admin-view can reserve the sidebar width.
  @property({type: Boolean, attribute: 'reference-index-open', reflect: true})
  referenceIndexOpen = false;

  @state() private referenceIndexFilter = '';

  focusReferenceIndexToggle() {
    this.renderRoot
      .querySelector<HTMLElement>('#referenceIndexToggle')
      ?.focus({preventScroll: true});
  }

  @state() private highlightedReference?: PermissionAccessSection;

  private referenceIndexJump = 0;

  private referenceHighlightTimer?: number;

  @state() private accessFilter = '';

  @state() private jumpMenuOpen = false;

  private pendingReferenceJump?: PermissionAccessSection;

  @state() private collapsedSections = new Set<PermissionAccessSection>();

  // Freeze search membership during edits so a renamed ref or changed action
  // cannot disappear underneath the focused control. Refresh on filter input.
  private editingFilterMatches?: Set<PermissionAccessSection>;

  @state() private weblinks?: WebLinkInfo[];

  // private but used in test
  @state() loading = true;

  // private but used in the tests
  originalInheritsFrom?: ProjectInfo;

  private editSnapshot?: EditableLocalAccessSectionInfo;

  private readonly query: AutocompleteQuery;

  private readonly restApiService = getAppContext().restApiService;

  private readonly getNavigation = resolve(this, navigationToken);

  constructor() {
    super();
    new ListLayoutController(this);
    this.query = () => this.getInheritFromSuggestions();
    this.addEventListener('access-modified', () =>
      this._handleAccessModified()
    );
  }

  static override get styles() {
    return [
      fontStyles,
      sharedStyles,
      materialStyles,
      css`
        :host {
          --access-surface: var(--background-color-primary);
          --access-divider: var(--border-color);
          --access-control-border: color-mix(
            in srgb,
            var(--access-divider) 72%,
            var(--deemphasized-text-color)
          );
          --access-select-surface: color-mix(
            in srgb,
            var(--access-surface) 94%,
            var(--primary-text-color)
          );
          --access-subtle: color-mix(
            in srgb,
            var(--access-surface) 95%,
            var(--primary-text-color)
          );
          --access-danger: var(--error-text-color, #b3261e);
          --access-radius: 12px;
          --access-field-height: 36px;
          --access-filter-height: 48px;
          --access-shadow: 0 1px 3px
            color-mix(in srgb, var(--primary-text-color) 8%, transparent);
          display: block;
          min-width: 0;
          width: 100%;
        }
        .main {
          box-sizing: border-box;
          max-width: 1120px;
          margin: 0 auto;
          min-width: 0;
        }
        .accessHeader {
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto;
          align-items: center;
          gap: 12px;
          margin-bottom: 24px;
        }
        .pageHeading {
          display: grid;
          grid-template-columns: auto minmax(0, 1fr);
          align-items: center;
          gap: 4px 10px;
          min-width: 0;
        }
        .pageHeading gr-icon {
          --gr-icon-size: 26px;
          grid-column: 1;
          grid-row: 1;
          color: var(--primary-text-color);
        }
        .pageHeading h1 {
          grid-column: 2;
          grid-row: 1;
          font-size: 26px;
          line-height: 34px;
          font-weight: var(--font-weight-bold, 700);
          margin: 0;
          overflow-wrap: anywhere;
        }
        .pageHeading p {
          grid-column: 2;
          grid-row: 2;
          color: var(--deemphasized-text-color);
          font-size: 14px;
          line-height: 20px;
          margin: 0;
        }
        .sharedHeading,
        .adminTabs {
          display: none;
        }
        /* Keep size containment on the content, not the fixed reference pane. */
        :host([desktop-layout]) .main {
          container-type: inline-size;
        }
        @container (max-width: 580px) {
          :host([desktop-layout]) .accessHeader {
            grid-template-columns: minmax(0, 1fr);
          }
          :host([desktop-layout]) .accessHeader .topLevelButtons {
            justify-content: flex-start;
          }
          :host([desktop-layout]) .filterRow {
            grid-template-columns: minmax(0, 1fr);
          }
        }
        #referenceIndexToggle[aria-expanded='true'] {
          background: var(--access-subtle);
        }
        .topLevelButtons {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: flex-end;
          gap: 8px;
          min-width: 0;
        }
        gr-button {
          --gr-button-padding: 5px 12px;
          flex-shrink: 0;
          font-size: 13px;
          white-space: nowrap;
        }
        gr-button::part(md-elevated-button) {
          --md-elevated-button-container-shape: 8px;
          --md-elevated-button-container-height: 36px;
          --md-elevated-button-container-elevation: 0;
          --md-elevated-button-hover-container-elevation: 0;
        }
        gr-button[hidden],
        [hidden] {
          display: none !important;
        }
        .secondary {
          border: 1px solid var(--access-divider);
          background: var(--access-surface);
          border-radius: 8px;
          --gr-button-text-color: var(--primary-text-color);
        }
        .secondary::part(md-text-button) {
          --md-text-button-label-text-color: var(--primary-text-color);
          --md-text-button-container-shape: 7px;
          --md-text-button-container-height: 34px;
          min-height: 34px;
        }
        #loading {
          padding: 24px;
          color: var(--deemphasized-text-color);
          text-align: center;
        }
        #loadedContent {
          display: flex;
          flex-direction: column;
          gap: 12px;
          min-width: 0;
        }
        .inheritanceCard,
        .emptyState {
          border: 1px solid var(--access-divider);
          border-radius: var(--access-radius);
          background: var(--access-surface);
          box-shadow: var(--access-shadow);
          padding: 12px 16px;
          min-width: 0;
        }
        .inheritanceCard h2 {
          font-size: 18px;
          line-height: 26px;
          font-weight: var(--font-weight-bold, 700);
          margin: 0 0 8px;
          border-bottom: 1px solid var(--access-divider);
          padding-bottom: 8px;
        }
        #inheritsFrom {
          display: grid;
          grid-template-columns: minmax(0, 1fr);
          gap: 6px;
          min-width: 0;
        }
        .rightsText {
          font-size: 13px;
          font-weight: var(--font-weight-medium, 500);
        }
        .fieldHelp {
          color: var(--deemphasized-text-color);
          font-size: 13px;
          line-height: 20px;
          margin: 0;
        }
        .parentRepoLink {
          display: flex;
          align-items: flex-start;
          min-width: 0;
        }
        #inheritFromName {
          display: inline-flex;
          flex: 0 1 auto;
          align-items: flex-start;
          gap: 8px;
          width: fit-content;
          min-width: 0;
          max-width: 100%;
          color: var(--primary-text-color);
          font-weight: var(--font-weight-medium, 500);
          line-height: 20px;
          text-decoration: none;
        }
        #inheritFromName gr-icon {
          --gr-icon-size: 18px;
          flex-shrink: 0;
          margin-top: 1px;
          color: var(--deemphasized-text-color);
        }
        #inheritFromName span {
          min-width: 0;
          overflow-wrap: anywhere;
        }
        #inheritFromName:focus-visible {
          outline: 2px solid var(--primary-text-color);
          outline-offset: 3px;
          border-radius: 2px;
        }
        #inheritFromName:hover {
          color: var(--primary-text-color);
          text-decoration: none;
        }
        #inheritFromName:hover span {
          text-decoration: underline;
        }
        #editInheritFromInput {
          display: block;
          width: 100%;
          max-width: 480px;
          min-width: 0;
          --gr-autocomplete-height: var(--access-field-height);
          --gr-autocomplete-text-field-border-radius: 8px;
          --gr-autocomplete-text-field-padding: 0;
          --view-background-color: var(--access-surface);
          --prominent-border-color: var(--access-control-border);
          --md-outlined-text-field-container-shape: 8px;
          --md-outlined-field-top-space: 8px;
          --md-outlined-field-bottom-space: 8px;
        }
        .weblinks {
          display: grid;
          gap: 6px;
          margin-top: 10px;
          padding-top: 8px;
          border-top: 1px solid var(--access-divider);
          min-width: 0;
        }
        .historyLinks {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 8px;
          min-width: 0;
        }
        .historyChip {
          --md-outlined-button-container-height: 32px;
          --md-outlined-button-container-shape: 999px;
          --md-outlined-button-outline-color: var(--access-divider);
          --md-outlined-button-hover-outline-color: var(
            --deemphasized-text-color
          );
          --md-outlined-button-focus-outline-color: var(--link-color);
          --md-outlined-button-pressed-outline-color: var(
            --deemphasized-text-color
          );
          --md-outlined-button-label-text-color: var(--primary-text-color);
          --md-outlined-button-hover-label-text-color: var(
            --primary-text-color
          );
          --md-outlined-button-focus-label-text-color: var(
            --primary-text-color
          );
          --md-outlined-button-pressed-label-text-color: var(
            --primary-text-color
          );
          --md-outlined-button-icon-color: var(--deemphasized-text-color);
          --md-outlined-button-hover-state-layer-color: var(
            --primary-text-color
          );
          --md-outlined-button-pressed-state-layer-color: var(
            --primary-text-color
          );
          --md-outlined-button-label-text-font: var(--font-family);
          --md-outlined-button-label-text-size: 13px;
          --md-outlined-button-label-text-weight: var(
            --font-weight-medium,
            500
          );
          --md-outlined-button-icon-size: 16px;
          --md-outlined-button-leading-space: 12px;
          --md-outlined-button-trailing-space: 12px;
          box-sizing: border-box;
          min-width: 0;
          max-width: 100%;
        }
        .historyChip gr-icon {
          --gr-icon-size: 16px;
          color: var(--deemphasized-text-color);
          flex-shrink: 0;
        }
        .historyChip span {
          min-width: 0;
          overflow-wrap: anywhere;
        }
        :host(:not([desktop-layout])) .historyChip {
          --md-outlined-button-container-height: 36px;
        }
        gr-access-section {
          display: block;
          min-width: 0;
        }
        .referenceContainer {
          display: flex;
          justify-content: flex-start;
        }
        .emptyState {
          color: var(--deemphasized-text-color);
          text-align: center;
        }
        :host(:not([desktop-layout])) .main {
          display: var(--admin-page-display, block);
          grid-template-columns: minmax(0, 1fr);
          grid-template-rows: var(--admin-page-rows, none);
          grid-row: var(--admin-page-row, auto);
          align-self: var(--admin-page-align, auto);
          max-width: none;
          width: 100%;
        }
        :host(:not([desktop-layout])) .accessHeader {
          grid-row: 1;
          margin: 0;
        }
        :host(:not([desktop-layout])) .accessHeader[data-shared-heading] {
          background: var(--access-surface);
          grid-template-columns: auto minmax(0, 1fr) auto;
          grid-template-rows:
            minmax(var(--repo-mobile-title-height, 44px), auto)
            auto;
          align-content: start;
          min-height: var(--repo-mobile-header-min-height, 110px);
          padding: var(--repo-mobile-header-padding, 8px 16px 16px);
          box-sizing: border-box;
          column-gap: var(--repo-mobile-header-gap, 10px);
          row-gap: var(--repo-mobile-header-row-gap, 2px);
        }
        :host(:not([desktop-layout]))
          .accessHeader[data-shared-heading]
          .pageHeading {
          display: none;
        }
        :host(:not([desktop-layout]))
          .accessHeader[data-shared-heading]
          .sharedHeading {
          display: contents;
        }
        :host(:not([desktop-layout]))
          .accessHeader[data-shared-heading]
          .topLevelButtons {
          grid-column: 3;
          grid-row: 1;
        }
        :host(:not([desktop-layout])) .adminTabs[data-shared-heading] {
          display: var(--admin-list-tabs-display, block);
        }
        :host(:not([desktop-layout])) #loadedContent,
        :host(:not([desktop-layout])) #loading {
          grid-row: 4;
          margin: 12px;
        }
        :host(:not([desktop-layout])) .inheritanceCard {
          padding: 12px;
        }
        :host(:not([desktop-layout]))
          .accessHeader[data-editing]
          .topLevelButtons {
          grid-column: 1 / -1;
          grid-row: 3;
          margin-top: 8px;
        }
        :host(:not([desktop-layout])) .accessHeader:not([data-shared-heading]) {
          padding: 12px;
        }
        :host(:not([desktop-layout])) .pageHeading h1 {
          font-size: 24px;
          line-height: 32px;
        }
        :host([narrow-layout]) gr-button {
          --gr-button-padding: 5px 10px;
          font-size: 12px;
        }

        .buttonContent {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          white-space: nowrap;
        }
        .buttonContent gr-icon {
          --gr-icon-size: 18px;
          flex: none;
          color: inherit;
        }

        .inheritanceCard h2,
        .historyLabel {
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .inheritanceCard h2 gr-icon {
          --gr-icon-size: 22px;
          flex: none;
          color: var(--deemphasized-text-color);
        }
        .historyLabel gr-icon {
          --gr-icon-size: 18px;
          flex: none;
          color: var(--deemphasized-text-color);
        }
        :host([narrow-layout]) .topLevelButtons .buttonContent {
          gap: 4px;
        }
        :host([narrow-layout]) .topLevelButtons .buttonContent gr-icon {
          --gr-icon-size: 16px;
        }

        /* Keep editing actions reachable without pinning the entire header. */
        .editToolbar {
          position: sticky;
          top: var(--main-header-height, 0px);
          z-index: 2;
          background: var(--access-surface);
          border: 1px solid var(--access-divider);
          border-radius: 8px;
          padding: 6px 10px;
          margin-bottom: 10px;
          box-shadow: var(--access-shadow);
        }
        .accessControls {
          display: grid;
          gap: 10px;
          min-width: 0;
        }
        .filterRow {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(0, 240px);
          align-items: center;
          gap: 12px;
          min-width: 0;
        }
        .referenceTools,
        .expandActions {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 8px;
          min-width: 0;
        }
        #accessFilter,
        #jumpReference {
          box-sizing: border-box;
          width: 100%;
          min-width: 0;
          background: var(--access-surface);
          border-radius: 10px;
          height: var(--access-filter-height);
        }
        #accessFilter {
          --md-outlined-text-field-container-shape: 10px;
          --md-outlined-text-field-outline-color: var(--border-color);
          --md-outlined-text-field-hover-outline-color: var(
            --deemphasized-text-color
          );
          --md-outlined-text-field-focus-outline-color: var(--link-color);
          --md-outlined-text-field-input-text-color: var(--primary-text-color);
          --md-outlined-text-field-hover-input-text-color: var(
            --primary-text-color
          );
          --md-outlined-text-field-focus-input-text-color: var(
            --primary-text-color
          );
          --md-outlined-text-field-input-text-font: var(--font-family);
          --md-outlined-text-field-input-text-size: 14px;
          --md-outlined-text-field-input-text-line-height: 20px;
          --md-outlined-text-field-leading-icon-color: var(
            --primary-text-color
          );
          --md-outlined-text-field-leading-icon-size: 22px;
          --md-outlined-field-top-space: calc(
            (var(--access-filter-height) - 20px) / 2
          );
          --md-outlined-field-bottom-space: calc(
            (var(--access-filter-height) - 20px) / 2
          );
        }
        #accessFilter > gr-icon[slot='leading-icon'] {
          --gr-icon-size: 22px;
          color: var(--primary-text-color);
        }
        #accessFilter md-icon-button {
          --md-icon-button-icon-size: 20px;
          flex-shrink: 0;
        }
        #accessFilter md-icon-button gr-icon {
          --gr-icon-size: 20px;
          color: inherit;
        }
        .jumpReferenceControl {
          position: relative;
          min-width: 0;
        }
        #jumpReference {
          align-items: center;
          border: 1px solid var(--access-divider);
          color: var(--deemphasized-text-color);
          cursor: pointer;
          display: flex;
          font: inherit;
          font-size: 14px;
          gap: 8px;
          line-height: 20px;
          padding: 0 12px;
          text-align: start;
          white-space: nowrap;
        }
        #jumpReference span {
          flex: 1 1 auto;
          min-width: 0;
        }
        #jumpReference gr-icon {
          --gr-icon-size: 20px;
          flex: 0 0 auto;
        }
        /* The jump control opens a menu, rather than accepting text. */
        #jumpReference:not(:disabled) {
          background-color: var(--access-select-surface);
          box-shadow: 0 1px 2px rgb(0 0 0 / 12%), 0 2px 4px rgb(0 0 0 / 6%);
        }
        #jumpReference:not(:disabled):hover {
          border-color: var(--deemphasized-text-color);
          box-shadow: 0 1px 2px rgb(0 0 0 / 14%), 0 3px 6px rgb(0 0 0 / 8%);
        }
        #jumpReference:focus-visible,
        #jumpReference[aria-expanded='true'] {
          border-color: var(--link-color);
          outline: 2px solid var(--link-color);
          outline-offset: -2px;
          box-shadow: none;
        }
        #jumpReference:disabled {
          cursor: default;
          opacity: 0.5;
        }
        #jumpReferenceMenu {
          --md-menu-container-color: var(--access-surface);
          --md-menu-container-shape: 8px;
          --md-menu-item-label-text-color: var(--primary-text-color);
          --md-menu-item-one-line-container-height: 40px;
          min-width: min(120px, calc(100vw - 24px));
          max-width: min(360px, calc(100vw - 24px));
          max-height: min(400px, 60vh);
        }
        /* Size the desktop menu from its actual trigger column, not the
         * viewport. The menu can still grow for longer reference names. */
        :host([desktop-layout]) .jumpReferenceControl {
          container-type: inline-size;
        }
        :host([desktop-layout]) #jumpReferenceMenu {
          min-width: 100cqw;
          max-width: max(100cqw, min(360px, calc(100vw - 24px)));
        }
        #jumpReferenceMenu [slot='headline'] {
          overflow-wrap: anywhere;
          white-space: normal;
        }
        .referenceTools {
          justify-content: space-between;
        }
        .accessCount {
          font-size: 13px;
          color: var(--deemphasized-text-color);
        }
        .expandActions {
          justify-content: flex-end;
        }
        .referenceList {
          display: flex;
          flex-direction: column;
          gap: 10px;
          min-width: 0;
        }
        gr-access-section {
          scroll-margin-top: calc(var(--main-header-height, 0px) + 16px);
          border-radius: var(--access-radius);
          outline: 2px solid transparent;
          outline-offset: 2px;
        }
        gr-access-section:focus,
        gr-access-section[data-index-highlight] {
          outline-color: var(--link-color, #1967d2);
        }
        .editing gr-access-section {
          scroll-margin-top: calc(var(--main-header-height, 0px) + 128px);
        }
        .main:not(.editing) #loadedContent {
          gap: 12px;
        }
        /* Align inheritance labels and values when the content is wide enough. */
        :host([desktop-layout]) #inheritsFrom,
        :host([desktop-layout]) .weblinks {
          grid-template-columns: 160px minmax(0, 1fr);
          align-items: center;
          column-gap: 12px;
        }
        :host([desktop-layout]) #inheritsFrom .fieldHelp:last-child {
          grid-column: 2;
        }
        @container (max-width: 580px) {
          :host([desktop-layout]) #inheritsFrom,
          :host([desktop-layout]) .weblinks {
            grid-template-columns: minmax(0, 1fr);
          }
          :host([desktop-layout]) #inheritsFrom .fieldHelp:last-child {
            grid-column: auto;
          }
        }
        :host(:not([desktop-layout])) .editToolbar {
          grid-row: 3;
          margin: 8px 12px 0;
        }
        :host(:not([desktop-layout])) .editToolbar .topLevelButtons {
          margin: 0;
          justify-content: flex-end;
        }
        @media screen and (width <= 30em) {
          :host(:not([desktop-layout])) .editToolbar {
            padding: 6px;
          }
          :host(:not([desktop-layout])) .editToolbar .topLevelButtons {
            gap: 4px;
            justify-content: center;
          }
          :host(:not([desktop-layout])) .editToolbar gr-button {
            --gr-button-padding: 4px 6px;
            font-size: 12px;
            min-width: 0;
          }
          :host(:not([desktop-layout]))
            .editToolbar
            gr-button::part(md-text-button) {
            --md-text-button-leading-space: 6px;
            --md-text-button-trailing-space: 6px;
            --md-text-button-label-text-size: 12px;
            min-width: 0;
          }
          :host(:not([desktop-layout]))
            .editToolbar
            gr-button::part(md-elevated-button) {
            --md-elevated-button-leading-space: 6px;
            --md-elevated-button-trailing-space: 6px;
            --md-elevated-button-label-text-size: 12px;
            min-width: 0;
          }
          :host(:not([desktop-layout])) .editToolbar .buttonContent gr-icon {
            display: none;
          }
        }
        :host(:not([desktop-layout])) .filterRow {
          grid-template-columns: minmax(0, 1fr) minmax(0, min(120px, 44%));
          gap: 8px;
        }
        :host(:not([desktop-layout])) #accessFilter {
          --md-outlined-text-field-input-text-size: 13px;
        }
        :host(:not([desktop-layout])) #jumpReference {
          font-size: 12px;
          gap: 4px;
          padding: 0 8px 0 10px;
        }
        :host(:not([desktop-layout])) #jumpReference gr-icon {
          --gr-icon-size: 18px;
        }
        :host(:not([desktop-layout])) .referenceTools {
          align-items: flex-start;
        }
        :host(:not([desktop-layout])) .expandActions {
          justify-content: flex-start;
        }

        /* The additional reference pane is never displayed on mobile. */
        .referenceIndexPane {
          display: none;
        }

        @media screen and (width > 53em) {
          /* Optional desktop-only pane, beside the existing administration nav. */
          .referenceIndexPane:not([hidden]) {
            display: flex;
            flex-direction: column;
            gap: 12px;
            position: fixed;
            inset-block-start: var(--main-header-height, 48px);
            inset-block-end: 0;
            inset-inline-start: var(--admin-sidebar-width);
            width: var(--admin-access-index-width);
            box-sizing: border-box;
            padding: 20px 12px 12px;
            background: var(--admin-nav-background);
            border-inline-end: 1px solid var(--admin-sidebar-divider);
            min-width: 0;
            z-index: 1;
          }

          .referenceIndexHeader {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            min-width: 0;
          }

          .referenceIndexClose {
            --md-icon-button-state-layer-width: 32px;
            --md-icon-button-state-layer-height: 32px;
            --md-icon-button-icon-size: 18px;
            flex: none;
          }

          .referenceIndexHeading {
            display: flex;
            align-items: center;
            gap: 8px;
            font-size: 13px;
            font-weight: var(--font-weight-medium, 500);
            margin: 0;
          }

          .referenceIndexTotal,
          .referenceIndexCount {
            color: var(--deemphasized-text-color);
            font-size: 11px;
            font-variant-numeric: tabular-nums;
            font-weight: 500;
            flex: none;
            border-radius: 999px;
            background: var(--admin-nav-hover);
            min-width: 20px;
            padding: 1px 6px;
            box-sizing: border-box;
            text-align: center;
          }

          #referenceIndexFilter {
            flex: none;
            width: 100%;
            min-width: 0;
            height: 36px;
            background: var(--background-color-primary);
            border-radius: 8px;
            --md-outlined-text-field-container-shape: 8px;
            --md-outlined-text-field-outline-color: var(--border-color);
            --md-outlined-text-field-focus-outline-color: var(--link-color);
            --md-outlined-text-field-focus-outline-width: 2px;
            --md-outlined-text-field-input-text-size: 12px;
            --md-outlined-text-field-input-text-line-height: 16px;
            --md-outlined-field-top-space: 10px;
            --md-outlined-field-bottom-space: 10px;
            --md-outlined-field-leading-space: 8px;
            --md-outlined-field-content-space: 6px;
            --md-outlined-field-with-trailing-content-trailing-space: 4px;
          }

          #referenceIndexFilter gr-icon {
            --gr-icon-size: 18px;
          }

          #referenceIndexFilter md-icon-button {
            --md-icon-button-state-layer-width: 28px;
            --md-icon-button-state-layer-height: 28px;
            --md-icon-button-icon-size: 16px;
          }

          .referenceIndexList {
            list-style: none;
            padding: 0 2px;
            margin: 0;
            flex: 1 1 auto;
            min-height: 0;
            overflow-y: auto;
            overscroll-behavior-y: contain;
            scrollbar-width: thin;
            scrollbar-gutter: stable;
            min-width: 0;
          }

          .referenceIndexList li {
            margin: 2px 0;
          }

          .referenceIndexButton {
            appearance: none;
            width: 100%;
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 8px;
            border: 0;
            border-radius: 6px;
            padding: 6px 8px;
            min-height: 30px;
            box-sizing: border-box;
            background: transparent;
            color: var(--primary-text-color);
            text-align: start;
            font: inherit;
            font-size: 12px;
            line-height: 18px;
            cursor: pointer;
          }

          .referenceIndexButton gr-icon {
            --gr-icon-size: 16px;

            color: var(--deemphasized-text-color);
            flex: none;
          }

          .referenceIndexName {
            flex: 1 1 auto;
            min-width: 0;
            overflow-wrap: anywhere;
          }
          .referenceIndexButton:hover {
            background: var(--admin-nav-hover);
          }
          .referenceIndexButton:focus-visible {
            outline: 2px solid var(--link-color);
            outline-offset: -2px;
          }
          .referenceIndexEmpty {
            color: var(--deemphasized-text-color);
            font-size: 12px;
            padding: 8px 4px;
          }
        }
      `,
    ];
  }

  override render() {
    const sharedHeading = !!this.querySelector('[slot="admin-heading"]');
    const canEdit = this.canEditAccess();
    return html`
      ${this.renderAccessReferenceIndex()}
      <div class="main ${this.computeMainClass()}">
        <header
          class="accessHeader"
          ?data-shared-heading=${sharedHeading}
          ?data-editing=${this.editing}
        >
          <div class="pageHeading">
            <gr-icon icon="security" aria-hidden="true"></gr-icon>
            <h1>Repository Access</h1>
            <p>Manage repository permissions and access rules.</p>
          </div>
          <slot class="sharedHeading" name="admin-heading"></slot>
          ${this.editing ? nothing : this.renderEditActions(canEdit)}
        </header>
        <div class="adminTabs" ?data-shared-heading=${sharedHeading}>
          <slot name="admin-tabs"></slot>
        </div>
        ${this.editing && !this.loading
          ? html`
              <div
                class="editToolbar"
                role="group"
                aria-label="Access editing actions"
                tabindex="-1"
              >
                ${this.renderEditActions(canEdit)}
              </div>
            `
          : nothing}
        <div id="loading" role="status" ?hidden=${!this.loading}>
          Loading...
        </div>
        <div id="loadedContent" ?hidden=${this.loading}>
          <section class="inheritanceCard" aria-labelledby="inheritanceHeading">
            <h2 id="inheritanceHeading">
              <gr-icon icon="account_tree" aria-hidden="true"></gr-icon
              ><span>Inheritance</span>
            </h2>
            <div id="inheritsFrom">
              <span class="rightsText">Parent repository</span>
              <div
                class="parentRepoLink"
                ?hidden=${this.editing || !this.inheritsFrom?.name}
              >
                <a
                  id="inheritFromName"
                  ?hidden=${this.editing || !this.inheritsFrom?.name}
                  href=${this.computeParentHref()}
                  rel="noopener"
                >
                  <gr-icon icon="folder" aria-hidden="true"></gr-icon>
                  <span>${this.inheritsFrom?.name}</span>
                </a>
              </div>
              <p
                class="fieldHelp"
                ?hidden=${this.editing || !!this.inheritsFrom?.name}
              >
                No parent repository.
              </p>
              <gr-autocomplete
                id="editInheritFromInput"
                ?hidden=${!this.editing}
                .text=${this.inheritFromFilter ?? ''}
                .query=${this.query}
                .verticalOffset=${37}
                .showBlueFocusBorder=${true}
                placeholder="Parent repository"
                @commit=${(e: AutocompleteCommitEvent) =>
                  this.handleUpdateInheritFrom(e)}
                @text-changed=${(e: ValueChangedEvent) =>
                  this.handleEditInheritFromTextChanged(e)}
              ></gr-autocomplete>
              <p
                class="fieldHelp"
                ?hidden=${!this.editing && !this.inheritsFrom?.name}
              >
                This repository inherits access rules from its parent
                repository.
              </p>
            </div>
            ${this.renderAccessHistory()}
          </section>
          ${this.renderAccessControls()}
          <div class="referenceList">
            ${repeat(
              this.sections ?? [],
              section => section,
              (section, index) => this.renderPermissionSections(section, index)
            )}
          </div>
          ${this.accessFilter.trim() &&
          this.sections?.length &&
          !this.visibleSections.length
            ? html`<div class="emptyState" role="status">
                No matching references. Try a different filter.
              </div>`
            : nothing}
          ${!this.sections?.length && !this.editing
            ? html`<div class="emptyState" role="status">
                No local access rules.
              </div>`
            : ''}
          <div
            class="referenceContainer"
            ?hidden=${!this.editing || this.repoState === RepoState.READ_ONLY}
          >
            <gr-button
              id="addReferenceBtn"
              class="secondary"
              flatten
              @click=${this.handleCreateSection}
              ><span class="buttonContent"
                ><gr-icon icon="add" aria-hidden="true"></gr-icon
                ><span>Add Reference</span></span
              ></gr-button
            >
          </div>
        </div>
      </div>
    `;
  }

  /* Repository access reference index */

  private referenceIndexName(entry: AccessReferenceIndexEntry) {
    return entry.id === 'GLOBAL_CAPABILITIES'
      ? 'Global Capabilities'
      : entry.id || 'Unnamed reference';
  }

  private async toggleAccessReferenceIndex() {
    if (!this.sidebarReferenceIndex || !this.desktopLayout) return;

    if (this.referenceIndexOpen) {
      this.closeAccessReferenceIndex();
      return;
    }

    this.referenceIndexOpen = true;
    await this.updateComplete;
    if (this.referenceIndexOpen) {
      const filter = this.renderRoot.querySelector<MdOutlinedTextField>(
        '#referenceIndexFilter'
      );
      if (filter?.getClientRects().length) filter.focus();
    }
  }

  private closeAccessReferenceIndex() {
    this.referenceIndexOpen = false;
    this.focusReferenceIndexToggle();
  }

  private renderAccessReferenceIndex() {
    if (!this.sidebarReferenceIndex || !this.repo) return nothing;

    // Permission objects can be mutated in place by child editors. Compute
    // counts directly on each render instead of publishing a snapshot.
    const entries: AccessReferenceIndexEntry[] = this.loading
      ? []
      : (this.sections ?? []).map((section, index) => {
          return {
            index,
            id: section.id ?? '',
            permissions: Object.values(section.value.permissions).filter(
              permission => !permission.deleted
            ).length,
            deleted: !!section.value.deleted,
          };
        });
    const terms = this.referenceIndexFilter
      .toLowerCase()
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    const visible = entries.filter(entry => {
      const name = this.referenceIndexName(entry);
      const text = `${entry.id} ${name}`.toLowerCase();
      return terms.every(term => text.includes(term));
    });
    const total = terms.length
      ? `${visible.length} / ${entries.length}`
      : entries.length;

    return html`
      <aside
        class="referenceIndexPane"
        ?hidden=${!this.referenceIndexOpen || !this.desktopLayout}
        aria-labelledby="referenceIndexHeading"
        @keydown=${this.handleReferenceIndexKeydown}
      >
        <div class="referenceIndexHeader">
          <h2 class="referenceIndexHeading" id="referenceIndexHeading">
            References
            <span class="referenceIndexTotal" aria-live="polite">
              ${total}
            </span>
          </h2>
          <md-icon-button
            class="referenceIndexClose"
            aria-label="Hide references"
            title="Hide references"
            @click=${this.closeAccessReferenceIndex}
          >
            <gr-icon icon="close" aria-hidden="true"></gr-icon>
          </md-icon-button>
        </div>
        <md-outlined-text-field
          id="referenceIndexFilter"
          aria-label="Filter reference index"
          placeholder="Filter references"
          .value=${this.referenceIndexFilter}
          @input=${this.handleReferenceIndexFilterInput}
        >
          <gr-icon
            icon="search"
            slot="leading-icon"
            aria-hidden="true"
          ></gr-icon>
          ${this.referenceIndexFilter
            ? html` <md-icon-button
                slot="trailing-icon"
                aria-label="Clear reference filter"
                @click=${this.clearReferenceIndexFilter}
              >
                <gr-icon icon="close" aria-hidden="true"></gr-icon>
              </md-icon-button>`
            : nothing}
        </md-outlined-text-field>
        ${this.renderReferenceIndexEntries(entries, visible)}
      </aside>
    `;
  }

  private handleReferenceIndexKeydown(e: KeyboardEvent) {
    if (e.key !== 'Escape' || e.defaultPrevented) return;

    e.preventDefault();
    this.closeAccessReferenceIndex();
  }

  private handleReferenceIndexFilterInput(e: Event) {
    this.referenceIndexFilter = (e.target as MdOutlinedTextField).value;
  }

  private clearReferenceIndexFilter() {
    this.referenceIndexFilter = '';
    this.renderRoot
      .querySelector<MdOutlinedTextField>('#referenceIndexFilter')
      ?.focus();
  }

  private renderReferenceIndexEntries(
    entries: AccessReferenceIndexEntry[],
    visible: AccessReferenceIndexEntry[]
  ) {
    if (this.loading) {
      return html`<p class="referenceIndexEmpty" role="status">
        Loading references…
      </p>`;
    }

    if (!visible.length) {
      return html`<p class="referenceIndexEmpty" role="status">
        ${entries.length ? 'No matching references.' : 'No local references.'}
      </p>`;
    }

    return html`
      <ul class="referenceIndexList" aria-label="Access reference definitions">
        ${visible.map(entry => this.renderReferenceIndexEntry(entry))}
      </ul>
    `;
  }

  private renderReferenceIndexEntry(entry: AccessReferenceIndexEntry) {
    const name = this.referenceIndexName(entry);
    const count = entry.permissions;
    const permissions = count === 1 ? 'permission' : 'permissions';

    return html`
      <li>
        <button
          type="button"
          class="referenceIndexButton"
          title=${`${name} · ${count} ${permissions}`}
          @click=${() => {
            // A reference index entry is a navigation action, not a selection.
            void this.jumpFromReferenceIndex(entry);
          }}
        >
          <gr-icon icon="alt_route" aria-hidden="true"></gr-icon>
          <span class="referenceIndexName"
            >${name}${entry.deleted ? ' (removed)' : ''}</span
          >
          <span class="referenceIndexCount" aria-label=${`${count} permissions`}
            >${count}</span
          >
        </button>
      </li>
    `;
  }

  private renderEditActions(canEdit: boolean) {
    return html`
      <div class="topLevelButtons">
        ${this.sidebarReferenceIndex && this.desktopLayout
          ? html`
              <gr-button
                id="referenceIndexToggle"
                class="secondary"
                flatten
                aria-expanded=${String(this.referenceIndexOpen)}
                @click=${this.toggleAccessReferenceIndex}
              >
                <span class="buttonContent">
                  <gr-icon icon="list" aria-hidden="true"></gr-icon>
                  <span
                    >${this.referenceIndexOpen
                      ? 'Hide references'
                      : 'Show references'}</span
                  >
                </span>
              </gr-button>
            `
          : nothing}
        <gr-button
          id="editBtn"
          ?primary=${!this.editing}
          class=${this.editing ? 'secondary' : ''}
          ?hidden=${this.loading || (!canEdit && !this.editing)}
          @click=${this.handleEdit}
        >
          <span class="buttonContent">
            <gr-icon
              .icon=${this.editing ? 'close' : 'edit'}
              aria-hidden="true"
            ></gr-icon>
            <span>${this.editing ? 'Cancel' : 'Edit'}</span>
          </span>
        </gr-button>
        <gr-button
          id="discardBtn"
          class="secondary"
          flatten
          ?hidden=${!this.editing}
          ?disabled=${!this.modified}
          @click=${this.handleDiscard}
        >
          <span class="buttonContent">
            <gr-icon icon="undo" aria-hidden="true"></gr-icon>
            <span>Discard</span>
          </span>
        </gr-button>
        <gr-button
          id="saveReviewBtn"
          class="secondary"
          flatten
          ?hidden=${!this.editing || !this.canUpload}
          ?disabled=${!this.modified}
          @click=${this.handleSaveForReview}
          ><span class="buttonContent"
            ><gr-icon icon="description" aria-hidden="true"></gr-icon
            ><span>Save for Review</span></span
          ></gr-button
        >
        <gr-button
          id="saveBtn"
          primary
          ?hidden=${!this.editing || !this.ownerOf?.length}
          ?disabled=${!this.modified || this.disableSaveWithoutReview}
          @click=${this.handleSave}
          ><span class="buttonContent"
            ><gr-icon icon="save" aria-hidden="true"></gr-icon
            ><span>Save</span></span
          ></gr-button
        >
      </div>
    `;
  }

  /** Search full references, retaining all their permissions for context. */
  private matchesFilter(section: PermissionAccessSection): boolean {
    const terms = this.accessFilter
      .toLowerCase()
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (!terms.length) return true;
    // Do not hide deleted references while editing: Undo must remain accessible.
    if (this.editing && section.value.deleted) return true;
    const parts: string[] = [
      section.id ?? '',
      section.id === 'GLOBAL_CAPABILITIES' ? 'Global Capabilities' : '',
    ];
    for (const [id, permission] of Object.entries(section.value.permissions)) {
      parts.push(
        id,
        id.replace(/([a-z])([A-Z])/g, '$1 $2'),
        this.capabilities?.[id]?.name ?? '',
        AccessPermissions[id]?.name ?? '',
        permission.label ?? ''
      );
      if (permission.exclusive) parts.push('exclusive');
      for (const [group, rule] of Object.entries(permission.rules ?? {})) {
        parts.push(group, this.groups?.[group]?.name ?? '', rule?.action ?? '');
      }
    }
    const text = parts.join(' ').toLowerCase();
    return terms.every(term => text.includes(term));
  }

  private isSectionVisible(section: PermissionAccessSection): boolean {
    if (this.editing && this.accessFilter.trim() && this.editingFilterMatches) {
      return this.editingFilterMatches.has(section) || !!section.value.deleted;
    }
    return this.matchesFilter(section);
  }

  private get visibleSections(): PermissionAccessSection[] {
    return (this.sections ?? []).filter(section =>
      this.isSectionVisible(section)
    );
  }

  private updateAccessFilter(value: string) {
    this.jumpMenuOpen = false;
    this.pendingReferenceJump = undefined;
    this.accessFilter = value;
    this.editingFilterMatches =
      this.editing && value.trim()
        ? new Set(
            (this.sections ?? []).filter(section => this.matchesFilter(section))
          )
        : undefined;
    // Reveal matches immediately rather than hiding them in collapsed cards.
    if (value.trim()) {
      const visible = new Set(this.visibleSections);
      this.collapsedSections = new Set(
        [...this.collapsedSections].filter(s => !visible.has(s))
      );
    }
  }

  private async clearAccessFilter() {
    this.updateAccessFilter('');
    await this.updateComplete;
    this.renderRoot
      .querySelector<MdOutlinedTextField>('#accessFilter')
      ?.focus();
  }

  private toggleSection(section: PermissionAccessSection) {
    const next = new Set(this.collapsedSections);
    if (next.has(section)) next.delete(section);
    else next.add(section);
    this.collapsedSections = next;
  }

  private setVisibleCollapsed(collapsed: boolean) {
    const next = new Set(this.collapsedSections);
    for (const section of this.visibleSections) {
      if (collapsed && !section.value.deleted) next.add(section);
      else next.delete(section);
    }
    this.collapsedSections = next;
  }

  private handleReferenceMenuAction(
    e: CustomEvent<{reason: {kind: string; key?: string}}>,
    section: PermissionAccessSection
  ) {
    const {kind, key} = e.detail.reason;
    // Escape dismisses the menu without navigating.
    if (
      kind === 'click-selection' ||
      (kind === 'keydown' && (key === 'Enter' || key === 'Space'))
    ) {
      this.pendingReferenceJump = section;
    }
  }

  private async handleReferenceMenuClosed() {
    const section = this.pendingReferenceJump;
    this.pendingReferenceJump = undefined;
    if (
      !section ||
      !this.sections?.includes(section) ||
      !this.isSectionVisible(section)
    )
      return;

    if (this.desktopLayout && this.sidebarReferenceIndex) {
      this.cancelReferenceIndexJump();
      await this.navigateToReference(section, this.referenceIndexJump);
    } else {
      await this.navigateToReference(section);
    }
  }

  /** Cancel stale navigation and clear any temporary destination highlight. */
  private cancelReferenceIndexJump() {
    this.referenceIndexJump++;
    if (this.referenceHighlightTimer !== undefined) {
      window.clearTimeout(this.referenceHighlightTimer);
      this.referenceHighlightTimer = undefined;
    }
    this.highlightedReference = undefined;
  }

  override disconnectedCallback() {
    this.jumpMenuOpen = false;
    this.pendingReferenceJump = undefined;
    this.cancelReferenceIndexJump();
    super.disconnectedCallback();
  }

  /** Jump from the desktop index, including to a reference hidden by a filter. */
  async jumpFromReferenceIndex(
    entry: AccessReferenceIndexEntry
  ): Promise<boolean> {
    this.cancelReferenceIndexJump();
    const jump = this.referenceIndexJump;
    const section = this.sections?.[entry.index];
    if (this.loading || !section || (section.id ?? '') !== entry.id)
      return false;
    if (!this.isSectionVisible(section)) this.updateAccessFilter('');
    return this.navigateToReference(section, jump);
  }

  private async navigateToReference(
    section: PermissionAccessSection,
    indexJump?: number
  ): Promise<boolean> {
    const next = new Set(this.collapsedSections);
    next.delete(section);
    this.collapsedSections = next;
    await this.updateComplete;

    const index = this.sections?.indexOf(section) ?? -1;
    if (index === -1 || !this.isSectionVisible(section)) return false;
    const target = this.renderRoot.querySelector<GrAccessSection>(
      `[data-reference-index="${index}"]`
    );
    if (!target) return false;
    await target.updateComplete;
    // Wait for the expanded reference to be laid out before navigating.
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
    if (
      !target.isConnected ||
      target.hidden ||
      this.sections?.[index] !== section
    ) {
      return false;
    }

    if (indexJump !== undefined) {
      if (indexJump !== this.referenceIndexJump || !this.desktopLayout)
        return false;
      // Keep keyboard focus on the index button, but briefly highlight the
      // destination. Repeated clicks always navigate, never toggle selection.
      target.scrollIntoView({block: 'start', inline: 'nearest'});
      this.highlightedReference = section;
      this.referenceHighlightTimer = window.setTimeout(() => {
        if (indexJump !== this.referenceIndexJump) return;
        this.highlightedReference = undefined;
        this.referenceHighlightTimer = undefined;
      }, 2200);
      return true;
    }

    target.focus({preventScroll: true});
    target.scrollIntoView({block: 'start', inline: 'nearest'});

    // On short pages there may be no scroll range. Highlight the destination
    // even in that case, so a jump always has visible feedback.
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      target.animate(
        [
          {outlineColor: 'var(--link-color, #1967d2)', offset: 0},
          {outlineColor: 'var(--link-color, #1967d2)', offset: 0.65},
          {outlineColor: 'transparent', offset: 1},
        ],
        {duration: 2200}
      );
    }
    return true;
  }

  private renderAccessControls() {
    const sections = this.sections ?? [];
    const visible = this.visibleSections;
    const active = sections.filter(section => !section.value.deleted);
    const permissions = active
      .flatMap(section => Object.values(section.value.permissions))
      .filter(p => !p.deleted);
    const rules = permissions.reduce(
      (count, permission) =>
        count +
        Object.values(permission.rules ?? {}).filter(rule => !rule?.deleted)
          .length,
      0
    );
    const collapsible = visible.filter(section => !section.value.deleted);
    const count = (n: number, singular: string) =>
      `${n} ${singular}${n === 1 ? '' : 's'}`;
    return html` <section
      class="accessControls"
      aria-label="Access rule navigation"
    >
      <div class="filterRow">
        <md-outlined-text-field
          id="accessFilter"
          aria-label="Filter access references, permissions or groups"
          placeholder="Filter access rules"
          .value=${this.accessFilter}
          has-leading-icon
          ?has-trailing-icon=${!!this.accessFilter}
          @input=${(e: Event) =>
            this.updateAccessFilter((e.target as MdOutlinedTextField).value)}
        >
          <gr-icon
            icon="search"
            slot="leading-icon"
            aria-hidden="true"
          ></gr-icon>
          ${this.accessFilter
            ? html`<md-icon-button
                slot="trailing-icon"
                touch-target="none"
                type="button"
                aria-label="Clear filter"
                title="Clear filter"
                @click=${this.clearAccessFilter}
              >
                <gr-icon icon="close" aria-hidden="true"></gr-icon>
              </md-icon-button>`
            : nothing}
        </md-outlined-text-field>
        <div class="jumpReferenceControl">
          <button
            id="jumpReference"
            type="button"
            aria-label="Jump to reference"
            aria-haspopup="menu"
            aria-controls="jumpReferenceMenu"
            aria-expanded=${this.jumpMenuOpen ? 'true' : 'false'}
            ?disabled=${!visible.length}
            @click=${() => {
              this.pendingReferenceJump = undefined;
              this.jumpMenuOpen = !this.jumpMenuOpen;
            }}
          >
            ${this.desktopLayout
              ? html`<gr-icon icon="alt_route" aria-hidden="true"></gr-icon>`
              : nothing}
            <span>${this.desktopLayout ? 'Jump to reference' : 'Jump to'}</span>
            <gr-icon icon="arrow_drop_down" aria-hidden="true"></gr-icon>
          </button>
          <md-menu
            id="jumpReferenceMenu"
            anchor="jumpReference"
            positioning="popover"
            anchor-corner="end-end"
            menu-corner="start-end"
            aria-label="Jump to reference"
            ?open=${this.jumpMenuOpen}
            @closing=${() => {
              this.jumpMenuOpen = false;
            }}
            @closed=${this.handleReferenceMenuClosed}
          >
            ${visible.map(
              section => html`
                <md-menu-item
                  @close-menu=${(
                    e: CustomEvent<{reason: {kind: string; key?: string}}>
                  ) => this.handleReferenceMenuAction(e, section)}
                >
                  <div slot="headline">
                    ${section.id === 'GLOBAL_CAPABILITIES'
                      ? 'Global Capabilities'
                      : section.id}
                  </div>
                </md-menu-item>
              `
            )}
          </md-menu>
        </div>
      </div>
      <div class="referenceTools">
        <span class="accessCount" role="status">
          ${this.accessFilter.trim()
            ? `${visible.length} of ${sections.length} references shown · `
            : ''}
          ${count(active.length, 'reference')} ·
          ${count(permissions.length, 'permission')} · ${count(rules, 'rule')}
        </span>
        <div class="expandActions">
          <gr-button
            flatten
            class="secondary"
            ?disabled=${!collapsible.some(s => this.collapsedSections.has(s))}
            @click=${() => this.setVisibleCollapsed(false)}
            >Expand all</gr-button
          >
          <gr-button
            flatten
            class="secondary"
            ?disabled=${!collapsible.some(s => !this.collapsedSections.has(s))}
            @click=${() => this.setVisibleCollapsed(true)}
            >Collapse all</gr-button
          >
        </div>
      </div>
      ${this.accessFilter.trim()
        ? html`<p class="fieldHelp">
            ${this.editing
              ? 'Matching references stay visible while editing. Change the filter to refresh matches.'
              : 'Matching references show all their rules for context.'}
          </p>`
        : nothing}
    </section>`;
  }

  private renderAccessHistory() {
    const links = this.weblinks?.filter(info => info.name && info.url) ?? [];
    if (!links.length) return nothing;

    return html`
      <div class="weblinks">
        <span class="rightsText historyLabel"
          ><gr-icon icon="history" aria-hidden="true"></gr-icon
          ><span>Access history</span></span
        >
        <div class="historyLinks">
          ${links.map(
            info => html`
              <md-outlined-button
                class="historyChip"
                .href=${info.url ?? ''}
                target="_blank"
                title=${ifDefined(info.tooltip)}
                aria-label=${`${info.name} (opens in a new tab)`}
                has-icon
              >
                <gr-icon
                  slot="icon"
                  icon="open_in_new"
                  aria-hidden="true"
                ></gr-icon>
                <span>${info.name}</span>
              </md-outlined-button>
            `
          )}
        </div>
      </div>
    `;
  }

  private renderPermissionSections(
    section: PermissionAccessSection,
    index: number
  ) {
    return html`
      <gr-access-section
        data-reference-index=${index}
        ?data-index-highlight=${this.sidebarReferenceIndex &&
        this.desktopLayout &&
        this.highlightedReference === section}
        tabindex="-1"
        role="group"
        aria-label=${section.id === 'GLOBAL_CAPABILITIES'
          ? 'Global Capabilities'
          : `Reference: ${section.id ?? ''}`}
        ?hidden=${!this.isSectionVisible(section)}
        .collapsed=${this.collapsedSections.has(section) &&
        !section.value.deleted}
        @reference-toggle=${() => this.toggleSection(section)}
        .capabilities=${this.capabilities}
        .section=${section}
        .labels=${this.labels}
        .canUpload=${this.canUpload}
        .editing=${this.editing}
        .ownerOf=${this.ownerOf}
        .groups=${this.groups}
        .repo=${this.repo}
        @added-section-removed=${() => {
          this.handleAddedSectionRemoved(index);
        }}
        @section-changed=${(e: ValueChangedEvent<PermissionAccessSection>) => {
          this.handleAccessSectionChanged(e, index);
        }}
      ></gr-access-section>
    `;
  }

  override willUpdate(changedProperties: PropertyValues) {
    if (
      changedProperties.has('repo') ||
      changedProperties.has('desktopLayout')
    ) {
      this.jumpMenuOpen = false;
      this.pendingReferenceJump = undefined;
    }
    if (changedProperties.has('desktopLayout') && !this.desktopLayout) {
      this.cancelReferenceIndexJump();
    }
    if (changedProperties.has('repo')) {
      this.referenceIndexOpen = false;
      this.referenceIndexFilter = '';
      this._repoChanged(this.repo);
    }
    if (
      changedProperties.has('sidebarReferenceIndex') &&
      !this.sidebarReferenceIndex
    ) {
      this.referenceIndexOpen = false;
    }

    if (changedProperties.has('editing')) {
      this.editingFilterMatches =
        this.editing && this.accessFilter.trim()
          ? new Set(
              (this.sections ?? []).filter(section =>
                this.matchesFilter(section)
              )
            )
          : undefined;
      if (this.editing && this.local) {
        this.editSnapshot = structuredClone(this.local);
        this.modified = false;
      }
      this.handleEditingChanged(changedProperties.get('editing') as boolean);
      this.requestUpdate();
    }
  }

  _handleAccessModified() {
    if (!this.editing) return;
    const {add, remove, parent} = this.computeAddAndRemove();
    this.modified =
      Object.keys(add).length > 0 || Object.keys(remove).length > 0 || !!parent;
    // Counts and filter matches can change even when modified stays true.
    this.requestUpdate();
  }

  _repoChanged(repo?: RepoName) {
    this.cancelReferenceIndexJump();
    this.loading = true;

    if (!repo) {
      return Promise.resolve();
    }

    return this.reload(repo);
  }

  private reload(repo: RepoName) {
    const errFn = (response?: Response | null) => {
      firePageError(response);
    };

    this.editSnapshot = undefined;
    this.modified = false;
    this.editing = false;
    this.repoState = undefined;

    // Always reset sections when a repo changes.
    this.accessFilter = '';
    this.editingFilterMatches = undefined;
    this.collapsedSections = new Set();
    this.sections = [];
    const sectionsPromises = this.restApiService
      .getRepoAccessRights(repo, errFn)
      .then(res => {
        if (!res) {
          return Promise.resolve(undefined);
        }

        // Keep a copy of the original inherit from values separate from
        // the ones data bound to gr-autocomplete, so the original value
        // can be restored if the user cancels.
        if (res.inherits_from) {
          this.inheritsFrom = {...res.inherits_from};
          this.originalInheritsFrom = {...res.inherits_from};
        } else {
          this.inheritsFrom = undefined;
          this.originalInheritsFrom = undefined;
        }
        // Initialize the filter value so when the user clicks edit, the
        // current value appears. If there is no parent repo, it is
        // initialized as an empty string.
        this.inheritFromFilter = res.inherits_from
          ? res.inherits_from.name
          : ('' as RepoName);
        // 'as EditableLocalAccessSectionInfo' is required because res.local
        // type doesn't have index signature
        this.local = res.local as EditableLocalAccessSectionInfo;
        this.groups = res.groups;
        this.weblinks = res.config_web_links || [];
        this.canUpload = res.can_upload;
        this.disableSaveWithoutReview = !!res.require_change_for_config_update;
        this.ownerOf = res.owner_of || [];
        return toSortedPermissionsArray(this.local);
      });

    const capabilitiesPromises = this.restApiService
      .getCapabilities(errFn)
      .then(res => {
        if (!res) {
          return Promise.resolve(undefined);
        }

        return res;
      });

    const repoPromise = this.restApiService.getRepo(repo, errFn);

    return Promise.all([
      sectionsPromises,
      capabilitiesPromises,
      repoPromise,
    ]).then(([sections, capabilities, project]) => {
      this.capabilities = capabilities;
      this.labels = project?.labels;
      this.repoState = project?.state;
      this.sections = sections;
      this.loading = false;
    });
  }

  // private but used in test
  handleUpdateInheritFrom(e: AutocompleteCommitEvent) {
    this.inheritsFrom = {
      ...(this.inheritsFrom ?? {}),
      id: e.detail.value as UrlEncodedRepoName,
      name: this.inheritFromFilter,
    };
    this._handleAccessModified();
  }

  private getInheritFromSuggestions(): Promise<AutocompleteSuggestion[]> {
    return this.restApiService
      .getRepos(
        this.inheritFromFilter,
        MAX_AUTOCOMPLETE_RESULTS,
        /* offset=*/ undefined,
        throwingErrorCallback
      )
      .then(response => {
        const repos: AutocompleteSuggestion[] = [];
        if (!response) {
          return repos;
        }
        for (const item of response) {
          repos.push({
            name: item.name,
            value: item.id,
          });
        }
        return repos;
      });
  }

  private isAccessEditingRestricted() {
    if (this.repoState !== RepoState.READ_ONLY) return false;
    // Use the original rules while editing so removing the last rule can be saved.
    const local = this.editSnapshot ?? this.local;
    return !Object.values(local ?? {}).some(section =>
      Object.values(section.permissions).some(
        permission => Object.keys(permission.rules ?? {}).length > 0
      )
    );
  }

  private canEditAccess() {
    return (
      !this.isAccessEditingRestricted() &&
      (!!this.ownerOf?.length || !!this.canUpload)
    );
  }

  private handleEdit() {
    if (!this.editing && (this.loading || !this.canEditAccess())) return;
    this.editing = !this.editing;
  }

  private async handleDiscard() {
    if (!this.editing || !this.modified || !this.editSnapshot) return;

    // Capture the document and scrollable ancestors across shadow roots.
    const scrollPositions = new Map<Element, {top: number; left: number}>();
    const rememberScroll = (element: Element) => {
      scrollPositions.set(element, {
        top: element.scrollTop,
        left: element.scrollLeft,
      });
    };
    const documentScroller = this.ownerDocument.scrollingElement;
    if (documentScroller) rememberScroll(documentScroller);
    const getComposedParent = (element: Element): Element | null => {
      const root = element.getRootNode();
      return (
        element.assignedSlot ??
        element.parentElement ??
        (root instanceof ShadowRoot ? root.host : null)
      );
    };
    if (this.scrollTop || this.scrollLeft) rememberScroll(this);
    for (
      let ancestor = getComposedParent(this);
      ancestor;
      ancestor = getComposedParent(ancestor)
    ) {
      if (ancestor.scrollTop || ancestor.scrollLeft) rememberScroll(ancestor);
    }

    // The Discard button becomes disabled. Keep focus on the stable toolbar
    // instead of letting the browser move it when the button is disabled.
    if (this.shadowRoot?.activeElement?.id === 'discardBtn') {
      this.renderRoot
        .querySelector<HTMLElement>('.editToolbar')
        ?.focus({preventScroll: true});
    }

    // Use the original map keys, not editable reference names, so a renamed
    // reference retains its collapsed state after its name is restored.
    const collapsedValues = new Set(
      [...this.collapsedSections].map(section => section.value)
    );
    const collapsedIds = new Set(
      Object.entries(this.local ?? {})
        .filter(([, value]) => collapsedValues.has(value))
        .map(([id]) => id)
    );

    const repo = this.repo;
    this.cancelReferenceIndexJump();
    if (!this.restoreEditSnapshot()) return;
    this.collapsedSections = new Set(
      (this.sections ?? []).filter(section =>
        collapsedIds.has(section.id ?? '')
      )
    );
    const restoredSections = this.sections;
    await this.updateComplete;
    // Wait for the recreated reference editors to render before restoring
    // the viewport; otherwise the document may still have its old height.
    await Promise.all(
      Array.from(
        this.renderRoot.querySelectorAll<GrAccessSection>('gr-access-section'),
        section => section.updateComplete
      )
    );
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
    if (
      !this.isConnected ||
      !this.editing ||
      this.repo !== repo ||
      this.sections !== restoredSections
    )
      return;

    for (const [element, position] of scrollPositions) {
      if (!element.isConnected) continue;
      element.scrollTo({...position, behavior: 'instant'});
    }
  }

  private restoreEditSnapshot(): boolean {
    if (!this.editSnapshot) return false;

    // Keep the snapshot untouched so further edits can also be discarded.
    // Replacing the section objects recreates their nested editors.
    this.local = structuredClone(this.editSnapshot);
    this.sections = toSortedPermissionsArray(this.local);
    this.editingFilterMatches =
      this.editing && this.accessFilter.trim()
        ? new Set(this.sections.filter(section => this.matchesFilter(section)))
        : undefined;
    this.collapsedSections = new Set();
    this.inheritsFrom = this.originalInheritsFrom
      ? {...this.originalInheritsFrom}
      : undefined;
    this.inheritFromFilter = this.originalInheritsFrom?.name;
    this.modified = false;
    return true;
  }

  // private but used in tests
  handleAddedSectionRemoved(index: number) {
    if (!this.sections) return;
    assertIsDefined(this.local, 'local');
    // The displayed ref may have been renamed since it was added.
    const section = this.sections[index];
    if (!section) return;
    const next = new Set(this.collapsedSections);
    next.delete(section);
    this.collapsedSections = next;
    const key = Object.keys(this.local).find(
      key => this.local?.[key] === section.value
    );
    if (key !== undefined) delete this.local[key];
    this.sections = this.sections
      .slice(0, index)
      .concat(this.sections.slice(index + 1, this.sections.length));
    this._handleAccessModified();
  }

  private handleEditingChanged(editingOld: boolean) {
    // Ignore when editing gets set initially.
    if (!editingOld || this.editing) {
      return;
    }
    this.modified = false;
    if (this.restoreEditSnapshot()) {
      this.editSnapshot = undefined;
      return;
    }
    // Remove any unsaved but added refs.
    if (this.sections) {
      this.sections = this.sections.filter(p => !p.value.added);
    }
    // Restore inheritFrom.
    if (this.inheritsFrom) {
      this.inheritsFrom = this.originalInheritsFrom
        ? {...this.originalInheritsFrom}
        : undefined;
      this.inheritFromFilter = this.originalInheritsFrom?.name;
    }
    this.inheritFromFilter = this.originalInheritsFrom?.name;
    if (!this.local) {
      return;
    }
    for (const key of Object.keys(this.local)) {
      if (this.local[key].added) {
        delete this.local[key];
      }
    }
  }

  private updateRemoveObj(
    addRemoveObj: {remove: PropertyTreeNode},
    path: string[]
  ) {
    let curPos: PropertyTreeNode = addRemoveObj.remove;
    for (const item of path) {
      if (!curPos[item]) {
        if (item === path[path.length - 1]) {
          if (path[path.length - 2] === 'permissions') {
            curPos[item] = {rules: {}};
          } else if (path.length === 1) {
            curPos[item] = {permissions: {}};
          } else {
            curPos[item] = {};
          }
        } else {
          curPos[item] = {};
        }
      }
      // The last item can be a PrimitiveValue, but we don't use it
      // All intermediate items are PropertyTreeNode
      // TODO(TS): rewrite this loop and process the last item explicitly
      curPos = curPos[item] as PropertyTreeNode;
    }
    return addRemoveObj;
  }

  private updateAddObj(
    addRemoveObj: {add: PropertyTreeNode},
    path: string[],
    value: PropertyTreeNode | PrimitiveValue
  ) {
    let curPos: PropertyTreeNode = addRemoveObj.add;
    for (const item of path) {
      if (!curPos[item]) {
        if (item === path[path.length - 1]) {
          curPos[item] = value;
        } else {
          curPos[item] = {};
        }
      }
      // The last item can be a PrimitiveValue, but we don't use it
      // All intermediate items are PropertyTreeNode
      // TODO(TS): rewrite this loop and process the last item explicitly
      curPos = curPos[item] as PropertyTreeNode;
    }
    return addRemoveObj;
  }

  /**
   * Used to recursively remove any objects with a 'deleted' bit.
   *
   * private but used in test
   */
  recursivelyRemoveDeleted(obj?: PropertyTreeNode) {
    if (!obj) return;
    for (const k of Object.keys(obj)) {
      const node = obj[k];
      if (typeof node === 'object') {
        if (node.deleted) {
          delete obj[k];
          continue;
        }
        this.recursivelyRemoveDeleted(node);
      }
    }
  }

  // private but used in test
  recursivelyUpdateAddRemoveObj(
    obj: PropertyTreeNode | undefined,
    addRemoveObj: {
      add: PropertyTreeNode;
      remove: PropertyTreeNode;
    },
    path: string[] = []
  ) {
    if (!obj) return;
    for (const k of Object.keys(obj)) {
      const node = obj[k];
      if (typeof node === 'object') {
        const updatedId = node.updatedId;
        const ref = updatedId ? updatedId : k;
        if (node.deleted) {
          this.updateRemoveObj(addRemoveObj, path.concat(k));
          continue;
        } else if (node.modified) {
          this.updateRemoveObj(addRemoveObj, path.concat(k));
          // Never prune the live editor tree when calculating pending changes.
          const value = structuredClone(node);
          this.recursivelyRemoveDeleted(value);
          this.updateAddObj(addRemoveObj, path.concat(ref), value);
          continue;
        } else if (node.added) {
          const value = structuredClone(node);
          this.recursivelyRemoveDeleted(value);
          this.updateAddObj(addRemoveObj, path.concat(ref), value);
          continue;
        }
        this.recursivelyUpdateAddRemoveObj(node, addRemoveObj, path.concat(k));
      }
    }
  }

  /**
   * Returns an object formatted for saving or submitting access changes for
   * review
   *
   * private but used in test
   */
  computeAddAndRemove() {
    const addRemoveObj: {
      add: PropertyTreeNode;
      remove: PropertyTreeNode;
      parent?: string | null;
    } = {
      add: {},
      remove: {},
    };

    const originalInheritsFromId = this.originalInheritsFrom
      ? singleDecodeURL(this.originalInheritsFrom.id)
      : undefined;
    const inheritsFromId = this.inheritsFrom
      ? singleDecodeURL(this.inheritsFrom.id)
      : undefined;

    const inheritFromChanged =
      // Inherit from changed
      (originalInheritsFromId && originalInheritsFromId !== inheritsFromId) ||
      // Inherit from added (did not have one initially);
      (!originalInheritsFromId && inheritsFromId);

    if (!this.local) {
      return addRemoveObj;
    }

    this.recursivelyUpdateAddRemoveObj(this.local, addRemoveObj);

    if (inheritFromChanged) {
      addRemoveObj.parent = inheritsFromId;
    }
    return addRemoveObj;
  }

  private async handleCreateSection() {
    if (!this.local || this.repoState === RepoState.READ_ONLY) return;
    // Ensure the new reference is visible and can receive focus.
    this.updateAccessFilter('');
    let newRef = 'refs/for/*';
    // Avoid using an already used key for the placeholder, since it
    // immediately gets added to an object.
    while (this.local[newRef]) {
      newRef = `${newRef}*`;
    }
    const section = {permissions: {}, added: true};
    this.sections!.push({id: newRef as GitRef, value: section});
    this.local[newRef] = section;
    this._handleAccessModified();
    this.requestUpdate();
    await this.updateComplete;
    const sectionEditor = this.accessSection;
    await sectionEditor?.updateComplete;
    sectionEditor?.editReference();
  }

  private getObjforSave(): ProjectAccessInput | undefined {
    const addRemoveObj = this.computeAddAndRemove();
    // If there are no changes, don't actually save.
    if (
      !Object.keys(addRemoveObj.add).length &&
      !Object.keys(addRemoveObj.remove).length &&
      !addRemoveObj.parent
    ) {
      fireAlert(this, NOTHING_TO_SAVE);
      return;
    }
    const obj: ProjectAccessInput = {
      add: addRemoveObj.add,
      remove: addRemoveObj.remove,
    } as unknown as ProjectAccessInput;
    if (addRemoveObj.parent) {
      obj.parent = addRemoveObj.parent;
    }
    return obj;
  }

  // private but used in test
  handleSave(e: Event) {
    if (this.isAccessEditingRestricted()) return;
    const obj = this.getObjforSave();
    if (!obj) {
      return;
    }
    const button = e && (e.currentTarget as GrButton);
    if (button) {
      button.loading = true;
    }
    const repo = this.repo;
    if (!repo) {
      return Promise.resolve();
    }
    return this.restApiService
      .setRepoAccessRights(repo, obj)
      .then(() => this.reload(repo))
      .finally(() => {
        if (button) {
          button.loading = false;
        }
      });
  }

  // private but used in test
  handleSaveForReview(e: Event) {
    if (this.isAccessEditingRestricted()) return;
    const obj = this.getObjforSave();
    if (!obj) {
      return;
    }
    const button = e && (e.currentTarget as GrButton);
    if (button) {
      button.loading = true;
    }
    if (!this.repo) {
      return;
    }
    return this.restApiService
      .setRepoAccessRightsForReview(this.repo, obj)
      .then(change => {
        // Don't navigate on server error.
        if (change) {
          this.modified = false;
          this.getNavigation().setUrl(createChangeUrl({change}));
        }
      })
      .finally(() => {
        if (button) {
          button.loading = false;
        }
      });
  }

  // private but used in test
  computeMainClass() {
    const classList = [];
    if (this.canEditAccess()) {
      classList.push('admin');
    }
    if (this.editing) {
      classList.push('editing');
    }
    return classList.join(' ');
  }

  computeParentHref() {
    if (!this.inheritsFrom?.name) return '';
    return createRepoUrl({
      repo: this.inheritsFrom.name,
      detail: RepoDetailView.ACCESS,
    });
  }

  private handleEditInheritFromTextChanged(e: ValueChangedEvent) {
    this.inheritFromFilter = e.detail.value as RepoName;
  }

  private handleAccessSectionChanged(
    e: ValueChangedEvent<PermissionAccessSection>,
    index: number
  ) {
    this.sections![index] = e.detail.value;
    this.requestUpdate();
  }
}
