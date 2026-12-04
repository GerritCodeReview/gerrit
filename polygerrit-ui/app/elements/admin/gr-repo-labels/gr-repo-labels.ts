/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../shared/gr-button/gr-button';
import '../../shared/gr-copy-clipboard/gr-copy-clipboard';
import '../../shared/gr-dialog/gr-dialog';
import '../../shared/gr-icon/gr-icon';
import '@material/web/checkbox/checkbox';
import '@material/web/select/outlined-select';
import '@material/web/select/select-option';
import '@material/web/textfield/outlined-text-field';
import type {MdCheckbox} from '@material/web/checkbox/checkbox';
import type {MdOutlinedSelect} from '@material/web/select/outlined-select';
import type {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import '../../shared/gr-list-view/gr-list-view';
import {ListLayoutController} from '../../shared/gr-list-view/gr-list-view';
import {RepoName} from '../../../types/common';
import {fireError, firePageError} from '../../../utils/event-util';
import {getAppContext} from '../../../services/app-context';
import {ErrorCallback} from '../../../api/rest';
import {sharedStyles} from '../../../styles/shared-styles';
import {materialStyles} from '../../../styles/gr-material-styles';
import {modalStyles} from '../../../styles/gr-modal-styles';
import {css, html, LitElement, nothing, PropertyValues} from 'lit';
import {customElement, property, query, state} from 'lit/decorators.js';
import {repeat} from 'lit/directives/repeat.js';
import {assertIsDefined} from '../../../utils/common-util';
import {RepoViewState} from '../../../models/views/repo';
import {
  BatchLabelInput,
  DeleteLabelInput,
  LabelDefinitionInfo,
  LabelDefinitionInfoFunction,
  LabelDefinitionInput,
  LabelValueToDescriptionMap,
} from '../../../api/rest-api';
import {navigationToken} from '../../core/gr-navigation/gr-navigation';
import {createChangeUrl} from '../../../models/views/change';
import {resolve} from '../../../models/dependency';

const ITEMS_PER_PAGE = 25;
const MIN_VOTING_VALUE = -32768;
const MAX_VOTING_VALUE = 32767;

const VOTING_VALUE_PATTERN = /^[+-]?\d+$/;

type ValuesView = 'formatted' | 'json';

type BooleanLabelField =
  | 'can_override'
  | 'allow_post_submit'
  | 'ignore_self_approval';

type TextLabelField = 'name' | 'description' | 'copy_condition';

@customElement('gr-repo-labels')
export class GrRepoLabels extends LitElement {
  @property({type: String})
  repo?: RepoName;

  @property({type: Object})
  params?: RepoViewState;

  @query('#createDialog')
  private readonly createDialog?: HTMLDialogElement;

  @query('#deleteDialog')
  private readonly deleteDialog?: HTMLDialogElement;

  @state()
  loading = true;

  @state()
  labels?: LabelDefinitionInfo[];

  @state()
  isProjectOwner = false;

  @state()
  disableSaveWithoutReview = true;

  @state()
  showSaveForReviewButton = false;

  @state()
  newLabel: LabelDefinitionInput = this.getEmptyLabel();

  @state()
  filter = '';

  @state()
  private offset = 0;

  @state()
  labelToDelete?: LabelDefinitionInfo;

  @state()
  labelToEdit?: LabelDefinitionInfo;

  @state()
  isEditing = false;

  @state()
  private saving = false;

  @state()
  private loadError = false;

  @state()
  private valuesViews = new Map<string, ValuesView>();

  /**
   * Keep the editable JSON separate from the parsed values.
   *
   * Invalid or partially typed JSON must not be replaced
   * by the last successfully parsed configuration.
   */
  @state()
  private valuesText = JSON.stringify(this.newLabel.values ?? {}, null, 2);

  @state()
  private valuesError = '';

  @state()
  private branchesText = '';

  @state()
  private defaultValueBadInput = false;

  private listRequestId = 0;

  private accessRequestId = 0;

  private readonly getNavigation = resolve(this, navigationToken);

  private readonly restApiService = getAppContext().restApiService;

  constructor() {
    super();

    new ListLayoutController(this);
  }

  static override get styles() {
    return [
      materialStyles,
      sharedStyles,
      modalStyles,
      css`
        :host {
          --label-list-inline-padding: 12px;
          --repo-list-inline-padding: var(--label-list-inline-padding);

          --label-surface: var(--background-color-primary);
          --label-divider: var(--border-color);
          --label-accent: var(--link-color);
          --label-error-color: var(--error-text-color, #b3261e);

          --label-subtle-surface: color-mix(
            in srgb,
            var(--label-surface) 94%,
            var(--primary-text-color)
          );

          --label-hover-surface: color-mix(
            in srgb,
            var(--label-surface) 97%,
            var(--primary-text-color)
          );

          --label-shadow: 0 1px 3px
            color-mix(in srgb, var(--primary-text-color) 12%, transparent);

          box-sizing: border-box;
          display: block;
          max-width: 100%;
          min-width: 0;
          padding: 0 var(--label-list-inline-padding) 16px;
        }

        gr-list-view[data-no-actions] {
          --list-create-container-display: none;
        }

        /* Page heading */

        .pageHeading {
          align-items: start;
          display: var(--admin-detail-heading-display, grid);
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

        /* Configuration list */

        .configList {
          display: flex;
          flex-direction: column;
          gap: 12px;
          min-width: 0;
        }

        .configCard {
          background-color: var(--label-surface);
          border: 1px solid var(--label-divider);
          border-radius: 12px;
          box-shadow: var(--label-shadow);
          box-sizing: border-box;
          min-width: 0;
        }

        /* Card heading */

        .cardHeading {
          align-items: center;
          background-color: var(--label-subtle-surface);
          border-block-end: 1px solid var(--label-divider);
          border-radius: 11px 11px 0 0;
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          min-width: 0;
          padding: 8px 12px;
        }

        .cardTitle {
          align-items: start;
          display: flex;
          flex: 1 1 120px;
          gap: 8px;
          min-width: 0;
        }

        .cardTitle > gr-icon {
          --gr-icon-size: 20px;

          color: var(--primary-text-color);
          flex: none;
          margin-block-start: 2px;
        }

        .cardName {
          min-width: 0;
        }

        .cardHeading h2 {
          color: var(--primary-text-color);
          font-size: 16px;
          font-weight: var(--font-weight-medium);
          line-height: 24px;
          margin: 0;
          overflow-wrap: anywhere;
        }

        .cardDescription {
          color: var(--deemphasized-text-color);
          font-size: 13px;
          line-height: 20px;
          margin: 4px 0 0;
          overflow-wrap: anywhere;
          white-space: pre-wrap;
        }

        /* Card content */

        .cardBody {
          min-width: 0;
          padding: 12px;
        }

        .cardBody h3 {
          color: var(--primary-text-color);
          font-size: 14px;
          font-weight: var(--font-weight-medium);
          line-height: 20px;
          margin: 0;
        }

        .labelDetails {
          display: grid;
          gap: 16px;
          grid-template-columns: minmax(0, 1fr);
          min-width: 0;
        }

        .labelConfiguration,
        .labelValues {
          min-width: 0;
        }

        .sectionHeading {
          align-items: center;
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          justify-content: space-between;
          margin-block-end: 12px;
          min-width: 0;
        }

        /* Edit and Delete buttons */

        .cardActions {
          align-items: center;
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          justify-content: flex-end;
          margin-inline-start: auto;
          min-width: 0;
        }

        .cardActions gr-button {
          --gr-button-padding: 4px 8px;
          --gr-button-text-color: var(--primary-text-color);

          align-items: center;
          background-color: var(--label-surface);
          border: 1px solid var(--label-divider);
          border-radius: 7px;
          box-sizing: border-box;
          display: inline-flex;
          flex: 0 0 auto;
          font-size: 12px;
          justify-content: center;
          margin: 0;
          min-width: 52px;
        }

        .cardActions .deleteBtn {
          --gr-button-text-color: var(--label-error-color);

          min-width: 64px;
        }

        .cardActionContent {
          align-items: center;
          display: inline-flex;
          gap: 4px;
          white-space: nowrap;
        }

        .cardActionContent gr-icon {
          --gr-icon-size: 16px;

          flex: none;
        }

        /* Configuration fields */

        .configFields {
          align-items: stretch;
          display: grid;
          grid-template-columns:
            minmax(0, 1fr)
            minmax(0, 1fr);
          margin: 0;
          min-width: 0;
        }

        .configFields dt,
        .configFields dd {
          border-block-end: 1px solid var(--label-divider);
          padding-block: 4px;
        }

        .configFields dt {
          padding-inline-end: 8px;
          color: var(--deemphasized-text-color);
          font-size: 12px;
          line-height: 20px;
          margin: 0;
          min-width: 0;
          overflow-wrap: anywhere;
        }

        .configFields dd {
          padding-inline-start: 8px;
          color: var(--primary-text-color);
          font-size: 13px;
          line-height: 20px;
          margin: 0;
          min-width: 0;
          overflow-wrap: anywhere;
        }

        .copyCondition {
          align-items: center;
          display: flex;
          gap: 4px;
        }

        .copyCondition .expressionValue {
          flex: 1 1 auto;
        }

        .copyCondition gr-copy-clipboard {
          flex: none;
        }

        .expressionValue {
          background-color: var(--label-subtle-surface);
          border-radius: 6px;
          box-sizing: border-box;
          color: var(--primary-text-color);
          display: block;
          font-family: var(--monospace-font-family, monospace);
          font-size: 12px;
          line-height: 20px;
          margin: 0;
          max-width: 100%;
          min-width: 0;
          overflow-wrap: anywhere;
          padding: 6px 8px;
          text-align: start;
          white-space: pre-wrap;
        }

        .placeholder {
          color: var(--deemphasized-text-color);
        }

        /* Boolean settings */

        .booleanValue {
          align-items: center;
          display: inline-flex;
          gap: 7px;
          white-space: nowrap;
        }

        .booleanValue::before {
          background-color: var(--deemphasized-text-color);
          border-radius: 50%;
          content: '';
          flex: 0 0 auto;
          height: 7px;
          width: 7px;
        }

        .booleanValue.enabled::before {
          background-color: #318653;
        }

        /* Deprecated configuration */

        .deprecatedLabel {
          color: var(--warning-foreground);
          display: inline-block;
          font-size: 11px;
          line-height: 18px;
        }

        /* Branch restrictions */

        .branchList {
          display: flex;
          flex-direction: column;
          gap: 4px;
          min-width: 0;
        }

        .branchValue {
          font-family: var(--monospace-font-family, monospace);
          font-size: 12px;
          overflow-wrap: anywhere;
        }

        /* Formatted / JSON controls */

        .valuesHeader {
          align-items: center;
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          justify-content: space-between;
          margin-block-end: 12px;
          min-width: 0;
        }

        .valuesControls {
          align-items: center;
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          min-width: 0;
        }

        .viewSwitcher {
          align-items: stretch;
          background-color: var(--label-subtle-surface);
          border: 1px solid var(--label-divider);
          border-radius: 7px;
          box-sizing: border-box;
          display: inline-flex;
          gap: 2px;
          padding: 2px;
        }

        .viewSwitcher button {
          appearance: none;
          background-color: transparent;
          border: 1px solid transparent;
          border-radius: 5px;
          box-sizing: border-box;
          color: var(--deemphasized-text-color);
          cursor: pointer;
          font-family: var(--font-family);
          font-size: 11px;
          font-weight: var(--font-weight-medium);
          line-height: 18px;
          min-height: 28px;
          padding: 3px 10px;
          white-space: nowrap;
        }

        .viewSwitcher button:hover {
          color: var(--primary-text-color);
        }

        .viewSwitcher button[aria-pressed='true'] {
          background-color: var(--label-surface);
          border-color: var(--label-divider);
          box-shadow: var(--label-shadow);
          color: var(--primary-text-color);
        }

        .viewSwitcher button:focus-visible {
          outline: 2px solid var(--label-accent);
          outline-offset: 2px;
        }

        .copyValues {
          align-items: center;
          display: inline-flex;
          flex: 0 0 auto;
          justify-content: center;
        }

        /* Dynamic voting values table */

        .valuesSurface {
          border: 1px solid var(--label-divider);
          border-radius: 8px;
          box-sizing: border-box;
          max-width: 100%;
          min-width: 0;
          overflow: hidden;
        }

        .valuesTable {
          border-collapse: collapse;
          border-spacing: 0;
          box-sizing: border-box;
          table-layout: fixed;
          width: 100%;
        }

        .valuesTable th,
        .valuesTable td {
          box-sizing: border-box;
          min-width: 0;
          padding: 8px 12px;
          text-align: start;
          vertical-align: middle;
        }

        :host([desktop-layout]) .valuesTable th,
        :host([desktop-layout]) .valuesTable td {
          padding-block: 6px;
        }

        .valuesTable th {
          background-color: var(--label-subtle-surface);
          color: var(--deemphasized-text-color);
          font-size: 11px;
          font-weight: var(--font-weight-medium);
          line-height: 18px;
        }

        .valuesTable td {
          border-block-start: 1px solid var(--label-divider);
          color: var(--primary-text-color);
          font-size: 13px;
          line-height: 20px;
          overflow-wrap: anywhere;
        }

        .valuesTable th.scoreColumn {
          width: 76px;
        }

        .valuesTable tbody tr:hover {
          background-color: var(--label-hover-surface);
        }

        /*
         * Scores use neutral colours because their meaning
         * is defined by the repository configuration.
         */

        .voteScore {
          align-items: center;
          background-color: var(--label-subtle-surface);
          border-radius: 5px;
          box-sizing: border-box;
          color: var(--primary-text-color);
          display: inline-flex;
          font-family: var(--monospace-font-family, monospace);
          font-size: 12px;
          font-weight: var(--font-weight-medium);
          justify-content: center;
          line-height: 20px;
          max-width: 100%;
          min-height: 26px;
          min-width: 32px;
          overflow-wrap: anywhere;
          padding: 3px 7px;
          text-align: center;
        }

        .voteDescription {
          align-items: center;
          display: flex;
          flex-wrap: wrap;
          gap: 4px 8px;
          min-width: 0;
        }

        .voteDescription > span:first-child {
          min-width: 0;
          overflow-wrap: anywhere;
          white-space: pre-wrap;
        }

        .defaultVote {
          background-color: var(--label-subtle-surface);
          border: 1px solid var(--label-divider);
          border-radius: 5px;
          color: var(--deemphasized-text-color);
          display: inline-flex;
          flex: 0 0 auto;
          font-size: 10px;
          font-weight: var(--font-weight-medium);
          line-height: 16px;
          padding: 1px 6px;
          white-space: nowrap;
        }

        .valuesEmpty {
          color: var(--deemphasized-text-color);
          font-size: 13px;
          padding: 16px;
        }

        /* JSON view */

        .valuesJson {
          background-color: var(--label-subtle-surface);
          border: 1px solid var(--label-divider);
          border-radius: 8px;
          box-sizing: border-box;
          color: var(--primary-text-color);
          font-family: var(--monospace-font-family, monospace);
          font-size: 12px;
          line-height: 20px;
          margin: 0;
          max-width: 100%;
          min-width: 0;
          overflow-wrap: anywhere;
          padding: 12px;
          tab-size: 2;
          white-space: pre-wrap;
          word-break: normal;
        }

        .valuesJson code {
          background-color: transparent;
          color: inherit;
          font: inherit;
          padding: 0;
          white-space: inherit;
        }

        /* Loading and empty states */

        .listMessage {
          align-items: center;
          background-color: var(--label-surface);
          border: 1px solid var(--label-divider);
          border-radius: 12px;
          color: var(--deemphasized-text-color);
          display: flex;
          flex-direction: column;
          gap: 12px;
          padding: 32px 16px;
          text-align: center;
        }

        .listMessage gr-icon {
          --gr-icon-size: 28px;
        }

        .listMessage p {
          margin: 0;
          overflow-wrap: anywhere;
        }

        /* Create and edit dialogs */

        gr-dialog {
          box-sizing: border-box;
          max-width: calc(100vw - 32px);
          width: 36em;
        }

        gr-dialog .main {
          max-height: 70vh;
          overflow-y: auto;
        }

        gr-dialog .footer {
          align-items: center;
          display: flex;
          flex-wrap: wrap;
          gap: var(--spacing-s);
          justify-content: flex-end;
          width: 100%;
        }

        #createDialog {
          border-radius: 16px;
          box-sizing: border-box;
          max-width: calc(100% - 24px);
          width: 56em;
        }

        #createDialog gr-dialog {
          max-width: none;
          width: 100%;
        }

        /* The shared gr-dialog scrolls its main slot independently of
         * the header and footer. Avoid a second scrollbar in that slot. */
        #createDialog .main {
          max-height: none;
          overflow: visible;
        }

        .labelDialogHeader {
          align-items: flex-start;
          display: flex;
          flex-wrap: wrap;
          gap: 8px 12px;
        }

        .labelDialogHeader gr-icon {
          --gr-icon-size: 28px;

          flex: none;
        }

        .labelDialogHeading {
          flex: 1;
          min-width: 0;
        }

        .labelDialogTitle {
          font-size: 20px;
          font-weight: var(--font-weight-bold);
          line-height: 28px;
          margin: 0;
        }

        .labelDialogDescription,
        .requiredFields {
          color: var(--deemphasized-text-color);
          font-size: 12px;
          font-weight: normal;
          line-height: 18px;
          margin: 0;
        }

        .requiredFields {
          align-self: flex-end;
          white-space: nowrap;
        }

        .requiredMarker {
          color: var(--label-error-color);
        }

        .labelForm {
          display: grid;
          gap: 16px;
          min-width: 0;
        }

        .dialogSection {
          min-width: 0;
        }

        .dialogSection + .dialogSection {
          border-block-start: 1px solid var(--label-divider);
          padding-block-start: 12px;
        }

        .dialogSectionHeading {
          background-color: var(--label-subtle-surface);
          border-radius: 6px;
          font-size: 14px;
          font-weight: var(--font-weight-bold);
          line-height: 20px;
          margin: 0 0 12px;
          padding: 6px 10px;
        }

        .dialogColumns {
          align-items: start;
          display: grid;
          gap: 16px 24px;
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }

        .dialogColumn {
          display: grid;
          gap: 12px;
          min-width: 0;
        }

        .dialogField {
          display: grid;
          gap: 4px;
          min-width: 0;
        }

        .dialogField > label {
          font-weight: var(--font-weight-medium);
        }

        #createDialog :is(md-outlined-text-field, md-outlined-select) {
          box-sizing: border-box;
          min-width: 0;
          width: 100%;
        }

        #createDialog md-outlined-select {
          --md-outlined-select-text-field-container-shape: var(--border-radius);
          --md-outlined-select-text-field-outline-color: var(
            --prominent-border-color,
            var(--border-color)
          );
          --md-outlined-select-text-field-hover-outline-color: var(
            --prominent-border-color,
            var(--border-color)
          );
          --md-outlined-select-text-field-focus-outline-color: var(
            --input-focus-border-color
          );
          --md-outlined-select-text-field-focus-outline-width: 2px;
          --md-outlined-select-text-field-input-text-color: var(
            --primary-text-color
          );
          --md-outlined-select-text-field-trailing-icon-color: var(
            --deemphasized-text-color
          );
          --md-outlined-select-text-field-trailing-icon-size: 20px;
          --md-outlined-field-top-space: var(--spacing-s);
          --md-outlined-field-bottom-space: var(--spacing-s);
          --md-outlined-field-leading-space: 8px;
          background-color: var(--view-background-color);
          border-radius: var(--border-radius);
        }

        #createDialog md-outlined-select:not([disabled])::part(field) {
          background-color: var(--label-subtle-surface);
          border-radius: var(--border-radius);
        }

        .dialogCheck {
          align-items: center;
          cursor: pointer;
          display: flex;
          gap: 8px;
          min-height: 32px;
        }

        .dialogCheck md-checkbox {
          flex: none;
        }

        #createDialog .footer {
          border-block-start: 1px solid var(--label-divider);
          box-sizing: border-box;
          min-width: 0;
          padding-block-start: 12px;
        }

        @media (max-width: 53em) {
          .dialogColumns {
            grid-template-columns: minmax(0, 1fr);
          }

          .requiredFields {
            flex-basis: 100%;
          }

          #createDialog {
            max-width: calc(100% - 16px);
          }
        }

        md-checkbox {
          --md-checkbox-container-size: 15px;
          --md-checkbox-icon-size: 15px;
        }

        textarea {
          background-color: var(--view-background-color);
          border: 1px solid var(--border-color);
          border-radius: 6px;
          box-sizing: border-box;
          color: var(--primary-text-color);
          font-family: var(--font-family);
          max-width: 100%;
          min-height: 4em;
          padding: 8px;
          resize: vertical;
          width: 100%;
        }

        textarea:focus {
          border-color: var(--input-focus-border-color);
          outline: 1px solid var(--input-focus-border-color);
        }

        textarea::placeholder {
          color: var(--deemphasized-text-color);
        }

        #values {
          font-family: var(--monospace-font-family, monospace);
          font-size: 12px;
          line-height: 20px;
          min-height: 12em;
          tab-size: 2;
        }

        .warning {
          align-items: center;
          color: var(--warning-foreground);
          display: flex;
          gap: var(--spacing-s);
          margin-top: var(--spacing-s);
        }

        .warning gr-icon {
          color: var(--warning-icon-color);
          flex-shrink: 0;
        }

        /* Field help and validation */

        .fieldHelp {
          color: var(--deemphasized-text-color);
          font-size: 12px;
          line-height: 18px;
          margin-block-start: 6px;
          overflow-wrap: anywhere;
        }

        .validationError {
          align-items: flex-start;
          color: var(--label-error-color);
          display: flex;
          font-size: 12px;
          gap: 6px;
          line-height: 18px;
          margin-block-start: 6px;
          min-width: 0;
          overflow-wrap: anywhere;
        }

        .validationError[hidden] {
          display: none;
        }

        .validationError gr-icon {
          --gr-icon-size: 16px;

          color: var(--label-error-color);
          flex-shrink: 0;
          margin-block-start: 1px;
        }

        .validationError span {
          min-width: 0;
          overflow-wrap: anywhere;
        }

        textarea[aria-invalid='true'] {
          border-color: var(--label-error-color);
        }

        textarea[aria-invalid='true']:focus {
          border-color: var(--label-error-color);
          outline: 1px solid var(--label-error-color);
        }

        md-outlined-text-field[error] {
          --md-outlined-text-field-error-outline-color: var(
            --label-error-color
          );

          --md-outlined-text-field-error-focus-outline-color: var(
            --label-error-color
          );

          --md-outlined-text-field-error-hover-outline-color: var(
            --label-error-color
          );

          --md-outlined-text-field-error-supporting-text-color: var(
            --label-error-color
          );
        }

        /* Mobile layout */

        :host(:not([desktop-layout])) .labelValues {
          border-block-start: 1px solid var(--label-divider);
          padding-block-start: 8px;
        }

        :host(:not([desktop-layout])) .valuesTable td {
          font-size: 12px;
        }

        :host(:not([desktop-layout])) .valuesTable th,
        :host(:not([desktop-layout])) .valuesTable td {
          padding: 4px 8px;
        }

        :host(:not([desktop-layout])) .valuesTable th.scoreColumn {
          width: 60px;
        }

        :host(:not([desktop-layout])) .viewSwitcher button {
          min-height: 32px;
        }

        :host(:not([desktop-layout])) .labelValues {
          border-block-start: 1px solid var(--label-divider);
          padding-block-start: 12px;
        }

        /* Narrow mobile layout */

        :host([narrow-layout]) {
          --label-list-inline-padding: 8px;
        }

        :host([narrow-layout]) .cardHeading,
        :host([narrow-layout]) .cardBody {
          padding-inline: 10px;
        }

        :host([narrow-layout]) .viewSwitcher button {
          padding-inline: 8px;
        }

        :host([narrow-layout]) .valuesTable th,
        :host([narrow-layout]) .valuesTable td {
          padding-inline: 8px;
        }

        :host([narrow-layout]) .valuesJson {
          padding: 10px;
        }

        /* Desktop layout */

        :host([desktop-layout]) {
          --label-list-inline-padding: 28px;

          padding: 32px var(--label-list-inline-padding) 24px;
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
          line-height: 20px;
        }

        :host([desktop-layout]) .configList {
          gap: 16px;
        }

        :host([desktop-layout]) .cardHeading {
          padding: 10px 20px;
        }

        :host([desktop-layout]) .cardBody {
          padding: 16px 20px 20px;
        }

        :host([desktop-layout]) .labelDetails {
          gap: 24px;
          grid-template-columns:
            minmax(0, 1fr)
            minmax(0, 1.15fr);
        }

        :host([desktop-layout]) .labelValues {
          border-inline-start: 1px solid var(--label-divider);
          padding-inline-start: 24px;
        }

        /* Compact desktop layout */

        :host([compact-desktop-layout]) {
          --label-list-inline-padding: 16px;
        }

        :host([compact-desktop-layout]) .pageHeading h1 {
          font-size: 24px;
        }

        :host([compact-desktop-layout]) .cardHeading,
        :host([compact-desktop-layout]) .cardBody {
          padding-inline: 16px;
        }

        :host([compact-desktop-layout]) .labelDetails {
          gap: 16px;
          grid-template-columns: minmax(0, 1fr);
        }

        :host([compact-desktop-layout]) .labelValues {
          border-block-start: 1px solid var(--label-divider);
          border-inline-start: none;
          padding-block-start: 16px;
          padding-inline-start: 0;
        }
      `,
    ];
  }

  override render() {
    const labels = this.getFilteredLabels();

    return html`
      <gr-list-view
        modern-layout
        separate-cards
        local-filter
        local-pagination
        ?data-no-actions=${!this.isProjectOwner}
        .createNew=${this.isProjectOwner}
        .createNewText=${'Create Label'}
        .createNewIcon=${'add'}
        .filterPlaceholder=${'Filter labels'}
        .filter=${this.filter}
        .items=${this.loading || this.loadError ? [] : labels}
        .itemsPerPage=${ITEMS_PER_PAGE}
        .offset=${this.loadError ? 0 : this.offset}
        .loading=${this.loading}
        @local-filter-changed=${this.handleLocalFilter}
        @local-page-changed=${this.handleLocalPage}
        @create-clicked=${this.handleCreateClick}
      >
        <slot name="admin-heading" slot="mobile-heading"></slot>
        <slot name="admin-tabs" slot="after-heading"></slot>
        ${this.renderHeading()}
        ${this.renderLabelList(
          labels.slice(this.offset, this.offset + ITEMS_PER_PAGE)
        )}
      </gr-list-view>

      ${this.renderCreateDialog()} ${this.renderDeleteDialog()}
    `;
  }

  private renderHeading() {
    return html`
      <div class="pageHeading" slot="heading">
        <gr-icon icon="label" aria-hidden="true"></gr-icon>

        <h1>Labels</h1>

        <p>Manage voting labels, scores and review options.</p>
      </div>
    `;
  }

  private renderLabelList(labels: LabelDefinitionInfo[]) {
    if (this.loading) {
      return html`
        <div id="loadingContainer" class="listMessage" role="status">
          Loading...
        </div>
      `;
    }

    if (this.loadError) {
      return html`
        <div class="listMessage" role="status">
          <p>Unable to load repository labels.</p>

          <gr-button link @click=${() => this.getLabels()}> Retry </gr-button>
        </div>
      `;
    }

    if (!labels.length) {
      return html`
        <div class="listMessage" role="status">
          <gr-icon
            icon=${this.filter.trim() ? 'search' : 'label'}
            aria-hidden="true"
          ></gr-icon>

          <p>
            ${this.filter.trim()
              ? 'No matching labels found.'
              : 'No labels configured.'}
          </p>
        </div>
      `;
    }

    return html`
      <div class="configList" id="labels">
        ${repeat(
          labels,
          item => item.name,
          item => this.renderLabelCard(item)
        )}
      </div>
    `;
  }

  private renderLabelCard(item: LabelDefinitionInfo) {
    return html`
      <article class="configCard" aria-label=${item.name}>
        <header class="cardHeading">
          <div class="cardTitle">
            <gr-icon icon="label" aria-hidden="true"></gr-icon>
            <div class="cardName">
              <h2 class="name">${item.name}</h2>
              ${item.description
                ? html`<p class="cardDescription">${item.description}</p>`
                : nothing}
            </div>
          </div>
          ${this.isProjectOwner ? this.renderCardActions(item) : nothing}
        </header>

        <div class="cardBody">
          <div class="labelDetails">
            <section class="labelConfiguration">
              <div class="sectionHeading">
                <h3>Configuration</h3>
              </div>
              ${this.renderLabelConfiguration(item)}
              ${this.renderAdditionalConfiguration(item)}
            </section>
            <section class="labelValues">${this.renderValues(item)}</section>
          </div>
        </div>
      </article>
    `;
  }

  private renderCardActions(item: LabelDefinitionInfo) {
    return html`
      <div class="cardActions">
        <gr-button
          class="editBtn"
          link
          aria-label="Edit ${item.name}"
          ?disabled=${this.saving}
          @click=${() => this.handleEditClick(item)}
        >
          <span class="cardActionContent">
            <gr-icon icon="edit" aria-hidden="true"></gr-icon>
            <span>Edit</span>
          </span>
        </gr-button>

        <gr-button
          class="deleteBtn"
          link
          aria-label="Delete ${item.name}"
          ?disabled=${this.saving}
          @click=${() => this.handleDeleteClick(item)}
        >
          <span class="cardActionContent">
            <gr-icon icon="delete" aria-hidden="true"></gr-icon>
            <span>Delete</span>
          </span>
        </gr-button>
      </div>
    `;
  }

  private renderLabelConfiguration(item: LabelDefinitionInfo) {
    return html`
      <dl class="configFields">
        <dt>Function</dt>

        <dd class="function">
          ${item.function ?? 'Not set'}
          ${this.isFunctionDeprecated(item.function)
            ? html`
                <span
                  class="deprecatedLabel"
                  title="This label function is deprecated."
                >
                  (Deprecated)
                </span>
              `
            : nothing}
        </dd>

        <dt>Default value</dt>

        <dd class="defaultValue">${item.default_value ?? 'Not set'}</dd>
      </dl>
    `;
  }

  private renderAdditionalConfiguration(item: LabelDefinitionInfo) {
    return html`
      <dl class="configFields">
        <dt>Copy condition</dt>

        <dd class="copyCondition">
          ${item.copy_condition
            ? html`
                <code class="expressionValue">${item.copy_condition}</code>
                <gr-copy-clipboard
                  .text=${item.copy_condition}
                  .hideInput=${true}
                  .buttonTitle=${'Copy condition'}
                  .copyTargetName=${'Copy condition'}
                ></gr-copy-clipboard>
              `
            : html`<span class="placeholder">Not set</span>`}
        </dd>

        <dt>Branches</dt>

        <dd class="branches">
          ${item.branches?.length
            ? html`
                <div class="branchList">
                  ${item.branches.map(
                    branch => html` <span class="branchValue">${branch}</span> `
                  )}
                </div>
              `
            : 'All branches'}
        </dd>

        <dt>Allow post submit</dt>

        <dd class="allowPostSubmit">
          ${this.renderCheckmark(item.allow_post_submit)}
        </dd>

        <dt>Can override</dt>

        <dd class="canOverride">${this.renderCheckmark(item.can_override)}</dd>

        <dt>Ignore self approval</dt>

        <dd class="ignoreSelfApproval">
          ${this.renderCheckmark(item.ignore_self_approval)}
          ${item.ignore_self_approval
            ? html`
                <span
                  class="deprecatedLabel"
                  title="ignoreSelfApproval is deprecated."
                >
                  (Deprecated)
                </span>
              `
            : nothing}
        </dd>
      </dl>
    `;
  }

  private renderCheckmark(check?: boolean) {
    return html`
      <span class="booleanValue ${check ? 'enabled' : ''}">
        ${check ? 'Yes' : 'No'}
      </span>
    `;
  }

  /* Dynamic label values */

  private renderValues(item: LabelDefinitionInfo) {
    const view = this.valuesViews.get(item.name) ?? 'formatted';

    /*
     * Preserve the original JSON keys and descriptions.
     * Formatting and sorting are only used for presentation.
     */
    const json = JSON.stringify(item.values ?? {}, null, 2);

    return html`
      <div class="valuesHeader">
        <h3>Voting values</h3>

        <div class="valuesControls">
          ${this.renderValuesViewSwitcher(item.name, view)}

          <gr-copy-clipboard
            class="copyValues"
            .text=${json}
            .hideInput=${true}
            .buttonTitle=${'Copy values as JSON'}
            .copyTargetName=${'Voting values'}
          ></gr-copy-clipboard>
        </div>
      </div>

      ${view === 'json'
        ? this.renderValuesJson(json)
        : this.renderVotingValues(item)}
    `;
  }

  private renderValuesViewSwitcher(name: string, view: ValuesView) {
    return html`
      <div
        class="viewSwitcher"
        role="group"
        aria-label="Display format for ${name}"
      >
        <button
          type="button"
          aria-pressed=${view === 'formatted' ? 'true' : 'false'}
          @click=${() => this.setValuesView(name, 'formatted')}
        >
          Formatted
        </button>

        <button
          type="button"
          aria-pressed=${view === 'json' ? 'true' : 'false'}
          @click=${() => this.setValuesView(name, 'json')}
        >
          JSON
        </button>
      </div>
    `;
  }

  private setValuesView(name: string, view: ValuesView) {
    if (this.valuesViews.get(name) === view) return;

    const views = new Map(this.valuesViews);

    views.set(name, view);

    this.valuesViews = views;
  }

  private renderValuesJson(json: string) {
    return html`<pre class="valuesJson"><code>${json}</code></pre>`;
  }

  private renderVotingValues(item: LabelDefinitionInfo) {
    const values = Object.entries(item.values ?? {}).sort(([a], [b]) => {
      const first = Number(a);
      const second = Number(b);

      if (Number.isFinite(first) && Number.isFinite(second)) {
        return first - second;
      }

      return a.localeCompare(b);
    });

    if (!values.length) {
      return html`
        <div class="valuesSurface">
          <div class="valuesEmpty">No voting values configured.</div>
        </div>
      `;
    }

    return html`
      <div class="valuesSurface">
        <table class="valuesTable" aria-label="Voting values for ${item.name}">
          <thead>
            <tr>
              <th class="scoreColumn" scope="col">Value</th>

              <th scope="col">Description</th>
            </tr>
          </thead>

          <tbody>
            ${values.map(([value, description]) =>
              this.renderVotingValue(value, description, item.default_value)
            )}
          </tbody>
        </table>
      </div>
    `;
  }

  private renderVotingValue(
    value: string,
    description: string,
    defaultValue?: number
  ) {
    const numericValue = Number(value);

    const isDefault =
      defaultValue !== undefined &&
      Number.isFinite(numericValue) &&
      numericValue === defaultValue;

    const displayValue = value.trim();

    return html`
      <tr>
        <td>
          <span class="voteScore">${displayValue}</span>
        </td>

        <td>
          <div class="voteDescription">
            <span>${description}</span>

            ${isDefault
              ? html`<span class="defaultVote">Default</span>`
              : nothing}
          </div>
        </td>
      </tr>
    `;
  }

  /* Client-side searching */

  private handleLocalFilter(e: CustomEvent<string>) {
    this.filter = e.detail;
    this.offset = 0;
  }

  private handleLocalPage(e: CustomEvent<number>) {
    this.offset = e.detail;
  }

  private getFilteredLabels(): LabelDefinitionInfo[] {
    const labels = this.labels ?? [];

    const terms = this.filter.trim().toLowerCase().split(/\s+/).filter(Boolean);

    if (!terms.length) return labels;

    return labels.filter(item => {
      const text = [
        item.name,
        item.description,
        item.function,
        item.default_value,
        item.copy_condition,
        ...(item.branches ?? []),
        ...Object.entries(item.values ?? {}).flatMap(([value, description]) => [
          value,
          description,
        ]),
      ]
        .filter(value => value !== undefined && value !== null)
        .join(' ')
        .toLowerCase();

      return terms.every(term => text.includes(term));
    });
  }

  /* Repository data */

  override willUpdate(changedProperties: PropertyValues) {
    if (changedProperties.has('params')) {
      this.paramsChanged();
    }

    if (changedProperties.has('repo')) {
      ++this.listRequestId;
      ++this.accessRequestId;

      this.offset = 0;
      this.valuesViews = new Map();
      this.isProjectOwner = false;
      this.disableSaveWithoutReview = true;
      this.showSaveForReviewButton = false;
      this.loading = true;
      this.labels = [];
      this.loadError = false;

      this.closeLabelEditor();
      this.closeDeleteDialog();

      if (!changedProperties.has('params')) {
        this.filter = '';
      }
    }

    if (changedProperties.has('filter')) this.offset = 0;
    if (changedProperties.has('labels')) {
      // A deletion or refresh can remove the last page.
      const lastOffset =
        Math.max(
          0,
          Math.ceil(this.getFilteredLabels().length / ITEMS_PER_PAGE) - 1
        ) * ITEMS_PER_PAGE;
      this.offset = Math.min(this.offset, lastOffset);
    }
  }

  override updated(changedProperties: PropertyValues) {
    if (changedProperties.has('repo')) {
      void this.getLabels();
      void this.checkProjectOwner();
    }
  }

  // Private but used in tests.
  paramsChanged() {
    const filter = this.params?.filter ?? '';
    if (this.filter !== filter) this.offset = 0;
    this.filter = filter;
  }

  private async getLabels() {
    const repo = this.repo;
    const requestId = ++this.listRequestId;

    this.loading = true;
    this.loadError = false;

    if (!repo) {
      this.labels = [];
      this.loading = false;
      return;
    }

    const errFn: ErrorCallback = response => {
      if (requestId === this.listRequestId && this.repo === repo) {
        this.loadError = true;
        firePageError(response);
      }
    };

    try {
      const labels = await this.restApiService.getRepoLabels(repo, errFn);

      if (requestId !== this.listRequestId || this.repo !== repo) {
        return;
      }

      this.labels = labels ?? [];

      if (!labels) {
        this.loadError = true;
      }
    } catch {
      if (requestId === this.listRequestId && this.repo === repo) {
        this.loadError = true;
        this.labels = [];
      }
    } finally {
      if (requestId === this.listRequestId && this.repo === repo) {
        this.loading = false;
      }
    }
  }

  private async checkProjectOwner() {
    const repo = this.repo;
    const requestId = ++this.accessRequestId;

    this.isProjectOwner = false;
    this.disableSaveWithoutReview = true;
    this.showSaveForReviewButton = false;

    if (!repo) return;

    try {
      const access = await this.restApiService.getRepoAccessRights(repo);

      if (requestId !== this.accessRequestId || this.repo !== repo) {
        return;
      }

      this.isProjectOwner = !!access?.is_owner;

      this.disableSaveWithoutReview =
        !!access?.require_change_for_config_update;

      this.showSaveForReviewButton = !!access;
    } catch (e) {
      if (requestId !== this.accessRequestId || this.repo !== repo) {
        return;
      }

      console.error('Failed to check project owner status:', e);

      this.isProjectOwner = false;
      this.disableSaveWithoutReview = true;
      this.showSaveForReviewButton = false;
    }
  }

  private isFunctionDeprecated(fun?: LabelDefinitionInfoFunction) {
    if (!fun) return false;

    return (
      fun !== LabelDefinitionInfoFunction.NoBlock &&
      fun !== LabelDefinitionInfoFunction.NoOp &&
      fun !== LabelDefinitionInfoFunction.PatchSetLock
    );
  }

  /* Create and edit labels */

  private getEmptyLabel(): LabelDefinitionInput {
    return {
      name: '',
      description: '',
      function: LabelDefinitionInfoFunction.NoBlock,
      default_value: 0,
      copy_condition: '',
      allow_post_submit: false,
      can_override: true,
      ignore_self_approval: false,
      values: {
        ' 0': 'No score',
        '-1': 'I would prefer this is not submitted as is',
        '-2': 'This shall not be submitted',
        '+1': 'Looks good to me, but someone else must approve',
        '+2': 'Looks good to me, approved',
      },
      branches: [],
    };
  }

  private resetLabelEditor(label: LabelDefinitionInput = this.getEmptyLabel()) {
    this.newLabel = label;

    this.valuesText = JSON.stringify(label.values ?? {}, null, 2);
    this.branchesText = (label.branches ?? []).join('\n');

    this.defaultValueBadInput = false;

    /*
     * Validate the initial configuration as well as
     * subsequent changes made by the user.
     */
    this.validateValues();
  }

  private handleCreateClick() {
    if (!this.isProjectOwner || this.saving) return;

    this.isEditing = false;
    this.labelToEdit = undefined;

    this.resetLabelEditor();

    assertIsDefined(this.createDialog, 'createDialog');

    this.createDialog.showModal();
  }

  private handleEditClick(label: LabelDefinitionInfo) {
    if (!this.isProjectOwner || this.saving) return;

    this.isEditing = true;
    this.labelToEdit = label;

    this.resetLabelEditor({
      name: label.name,
      description: label.description,
      function: label.function,
      default_value: label.default_value,
      copy_condition: label.copy_condition,
      allow_post_submit: label.allow_post_submit,
      can_override: label.can_override,
      ignore_self_approval: label.ignore_self_approval,
      values: {...label.values},
      branches: [...(label.branches ?? [])],
    });

    assertIsDefined(this.createDialog, 'createDialog');

    this.createDialog.showModal();
  }

  private handleCreateCancel() {
    if (this.saving) return;

    this.closeLabelEditor();
  }

  private closeLabelEditor() {
    this.createDialog?.close();

    this.labelToEdit = undefined;
    this.isEditing = false;

    this.resetLabelEditor();
  }

  /* Voting values validation */

  private handleValuesInput(e: Event) {
    const target = e.currentTarget as HTMLTextAreaElement;

    this.valuesText = target.value;

    this.validateValues();
  }

  /**
   * Validate the editable voting values JSON.
   *
   * Gerrit expects a map of signed integer scores to
   * non-empty string descriptions.
   *
   * Positive scores may include a leading '+' and
   * whitespace around the score is permitted.
   */
  private validateValues() {
    this.valuesError = '';

    let parsed: unknown;

    try {
      parsed = JSON.parse(this.valuesText);
    } catch {
      this.valuesError = 'Invalid JSON syntax.';
      return;
    }

    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      Array.isArray(parsed)
    ) {
      this.valuesError =
        'Values must be a JSON object containing scores and descriptions.';
      return;
    }

    const entries = Object.entries(parsed);

    if (!entries.length) {
      this.valuesError = 'At least one voting value is required.';
      return;
    }

    const scores = new Set<number>();

    for (const [key, description] of entries) {
      const trimmedKey = key.trim();

      /*
       * Accept values such as:
       *
       * "-2"
       * " 0"
       * "0"
       * "+1"
       * "1"
       * "+10"
       *
       * Reject decimals, hexadecimal numbers,
       * scientific notation and arbitrary strings.
       */
      if (!VOTING_VALUE_PATTERN.test(trimmedKey)) {
        this.valuesError =
          `Invalid voting value "${key}". ` +
          'Values must be whole numbers, such as -2, 0 or +1.';
        return;
      }

      const score = Number(trimmedKey);

      /*
       * Gerrit stores voting values as signed
       * 16-bit integers.
       */
      if (
        !Number.isInteger(score) ||
        score < MIN_VOTING_VALUE ||
        score > MAX_VOTING_VALUE
      ) {
        this.valuesError =
          `Voting value "${key}" is out of range. ` +
          `Values must be between ${MIN_VOTING_VALUE} ` +
          `and ${MAX_VOTING_VALUE}.`;
        return;
      }

      /*
       * Different JSON keys can represent the same
       * numeric score.
       *
       * For example, "+1" and "1", or " 0" and "0".
       */
      if (scores.has(score)) {
        this.valuesError =
          `Duplicate voting value "${key}". ` +
          `The numeric score ${score} is already defined.`;
        return;
      }

      if (typeof description !== 'string') {
        this.valuesError = `The description for "${key}" must be a string.`;
        return;
      }

      if (!description.trim()) {
        this.valuesError = `The description for "${key}" cannot be empty.`;
        return;
      }

      scores.add(score);
    }

    /*
     * Only update the parsed label configuration
     * after all voting values have passed validation.
     *
     * Preserve the original keys and descriptions.
     */
    this.newLabel = {
      ...this.newLabel,
      values: parsed as LabelValueToDescriptionMap,
    };
  }

  /**
   * If a default value has not been explicitly provided,
   * retain the existing label's default when editing.
   *
   * New labels use Gerrit's default of zero.
   */
  private getEffectiveDefaultValue(): number {
    return this.newLabel.default_value ?? this.labelToEdit?.default_value ?? 0;
  }

  /**
   * The default value must be a valid voting score
   * and must exist in the configured values.
   */
  private getDefaultValueError(): string {
    if (this.defaultValueBadInput) {
      return 'The default value must be a whole number.';
    }

    const defaultValue = this.getEffectiveDefaultValue();

    if (
      !Number.isInteger(defaultValue) ||
      defaultValue < MIN_VOTING_VALUE ||
      defaultValue > MAX_VOTING_VALUE
    ) {
      return (
        'The default value must be a whole number between ' +
        `${MIN_VOTING_VALUE} and ${MAX_VOTING_VALUE}.`
      );
    }

    /*
     * Avoid displaying a misleading missing-score error
     * while the voting values JSON itself is invalid.
     */
    if (this.valuesError) return '';

    const scores = Object.keys(this.newLabel.values ?? {}).map(value =>
      Number(value.trim())
    );

    if (!scores.includes(defaultValue)) {
      return (
        `The default value ${defaultValue} ` +
        'must be defined in the voting values.'
      );
    }

    return '';
  }

  private handleDefaultValueInput(e: Event) {
    const target = e.currentTarget as MdOutlinedTextField;

    /*
     * A numeric input may report an empty value when
     * the user has typed an incomplete or invalid number.
     *
     * Do not treat that as an intentionally empty field.
     */
    this.defaultValueBadInput = target.validity.badInput;

    this.newLabel = {
      ...this.newLabel,
      default_value: target.value === '' ? undefined : Number(target.value),
    };
  }

  private getLabelInput(): LabelDefinitionInput {
    const input: LabelDefinitionInput = {
      ...this.newLabel,
      name: this.newLabel.name?.trim(),
      default_value: this.getEffectiveDefaultValue(),
    };

    /*
     * Clearing an existing copy condition requires
     * the explicit unset flag in Gerrit's REST API.
     */
    if (
      this.isEditing &&
      this.labelToEdit?.copy_condition &&
      !input.copy_condition
    ) {
      input.unset_copy_condition = true;
    }

    return input;
  }

  /**
   * Both Save and Save for review use the same validation.
   *
   * Invalid or unchanged labels must never be submitted, even if
   * the corresponding handler is called directly.
   */
  private canSaveLabel() {
    return (
      this.isProjectOwner &&
      !this.saving &&
      !!this.newLabel.name?.trim() &&
      !this.valuesError &&
      !this.getDefaultValueError() &&
      (!this.isEditing || Object.keys(this.getLabelChanges()).length > 0)
    );
  }

  /* Save directly */

  private async handleCreateConfirm() {
    if (!this.repo || !this.canSaveLabel() || this.disableSaveWithoutReview) {
      return;
    }

    const repo = this.repo;
    const input = this.getLabelInput();
    const name = input.name;

    if (!name) return;

    this.saving = true;

    let failed = false;

    const errFn: ErrorCallback = response => {
      failed = true;

      if (this.repo === repo) {
        firePageError(response);
      }
    };

    try {
      const response =
        this.isEditing && this.labelToEdit
          ? await this.restApiService.updateRepoLabel(
              repo,
              this.labelToEdit.name,
              input,
              errFn
            )
          : await this.restApiService.createRepoLabel(repo, name, input, errFn);

      if (
        failed ||
        (response instanceof Response && !response.ok) ||
        this.repo !== repo
      ) {
        return;
      }

      this.closeLabelEditor();

      await this.getLabels();
    } catch {
      if (!failed && this.repo === repo) {
        fireError(this, 'Unable to save label.');
      }
    } finally {
      this.saving = false;
    }
  }

  /* Save label configuration for review */

  private getLabelChanges(): Partial<LabelDefinitionInput> {
    const original = this.labelToEdit;
    if (!original) return {};

    const updated = this.getLabelInput();

    const changes: Partial<LabelDefinitionInput> = {};

    if ((updated.description ?? '') !== (original.description ?? '')) {
      changes.description = updated.description;
    }

    if (updated.function !== original.function) {
      changes.function = updated.function;
    }

    // JSON formatting, key order and equivalent score spellings are not edits.
    const sortedValues = (values: LabelDefinitionInput['values']) =>
      Object.entries(values ?? {})
        .sort(([a], [b]) => Number(a) - Number(b))
        .map(([score, description]) => [Number(score), description]);
    if (
      JSON.stringify(sortedValues(updated.values)) !==
      JSON.stringify(sortedValues(original.values))
    ) {
      changes.values = updated.values;
    }

    if (updated.default_value !== (original.default_value ?? 0)) {
      changes.default_value = updated.default_value;
    }

    if (
      JSON.stringify(updated.branches ?? []) !==
      JSON.stringify(original.branches ?? [])
    ) {
      changes.branches = updated.branches;
    }

    if ((updated.can_override ?? false) !== (original.can_override ?? false)) {
      changes.can_override = updated.can_override;
    }

    if ((updated.copy_condition ?? '') !== (original.copy_condition ?? '')) {
      changes.copy_condition = updated.copy_condition;
    }

    if (
      (updated.allow_post_submit ?? false) !==
      (original.allow_post_submit ?? false)
    ) {
      changes.allow_post_submit = updated.allow_post_submit;
    }

    if (
      (updated.ignore_self_approval ?? false) !==
      (original.ignore_self_approval ?? false)
    ) {
      changes.ignore_self_approval = updated.ignore_self_approval;
    }

    if (updated.unset_copy_condition) {
      changes.unset_copy_condition = true;
    }

    return changes;
  }

  private getReviewInput(): BatchLabelInput {
    if (!this.isEditing || !this.labelToEdit) {
      return {
        create: [this.getLabelInput()],
      };
    }

    return {
      update: {
        [this.labelToEdit.name]: this.getLabelChanges(),
      },
    };
  }

  private async handleSaveForReview() {
    if (!this.repo || !this.canSaveLabel() || !this.showSaveForReviewButton) {
      return;
    }

    const repo = this.repo;
    const input = this.getReviewInput();

    this.saving = true;

    let failed = false;

    const errFn: ErrorCallback = response => {
      failed = true;

      if (this.repo === repo) {
        firePageError(response);
      }
    };

    try {
      const change = await this.restApiService.saveRepoLabelsForReview(
        repo,
        input,
        errFn
      );

      if (failed || !change || this.repo !== repo) {
        return;
      }

      this.closeLabelEditor();

      this.getNavigation().setUrl(createChangeUrl({change}));
    } catch {
      if (!failed && this.repo === repo) {
        fireError(this, 'Unable to save label for review.');
      }
    } finally {
      this.saving = false;
    }
  }

  /* Create and edit dialog */

  private renderCreateDialog() {
    if (!this.isProjectOwner) return nothing;

    const canSave = this.canSaveLabel();

    return html`
      <dialog
        id="createDialog"
        aria-labelledby="labelDialogTitle"
        aria-describedby="labelDialogDescription"
        tabindex="-1"
        @cancel=${(e: Event) => {
          e.preventDefault();
          this.handleCreateCancel();
        }}
      >
        <gr-dialog .cancelLabel=${''} .confirmLabel=${''}>
          <div class="header labelDialogHeader" slot="header">
            <gr-icon icon="label" aria-hidden="true"></gr-icon>
            <div class="labelDialogHeading">
              <h2 id="labelDialogTitle" class="labelDialogTitle">
                ${this.isEditing ? 'Edit' : 'Create'} Label
              </h2>
              <p id="labelDialogDescription" class="labelDialogDescription">
                Configure voting values and review options.
              </p>
            </div>
            <p class="requiredFields">
              <span class="requiredMarker" aria-hidden="true">*</span>
              Required fields
            </p>
          </div>

          <div class="main" slot="main">
            <div id="form" class="labelForm">
              <section class="dialogSection" aria-labelledby="labelGeneral">
                <h3 id="labelGeneral" class="dialogSectionHeading">General</h3>
                <div class="dialogColumns">
                  <div class="dialogColumn">
                    ${this.renderTextField(
                      'Name',
                      'name',
                      'name',
                      true,
                      this.isEditing
                    )}
                    ${this.renderTextField(
                      'Description',
                      'description',
                      'description'
                    )}
                  </div>
                  <div class="dialogColumn">
                    ${this.renderFunctionField()}
                    ${this.renderDefaultValueField()}
                  </div>
                </div>
              </section>
              <section class="dialogSection" aria-labelledby="labelAdditional">
                <h3 id="labelAdditional" class="dialogSectionHeading">
                  Additional configuration
                </h3>
                <div class="dialogColumns">
                  <div class="dialogColumn">
                    ${this.renderTextField(
                      'Copy condition',
                      'copy_condition',
                      'copyCondition'
                    )}
                    ${this.renderBranchesField()}
                  </div>
                  <div class="dialogColumn">
                    ${this.renderBooleanField(
                      'Can override',
                      'can_override',
                      'canOverride'
                    )}
                    ${this.renderBooleanField(
                      'Allow post submit',
                      'allow_post_submit',
                      'allowPostSubmit'
                    )}
                    ${this.renderBooleanField(
                      'Ignore self approval',
                      'ignore_self_approval',
                      'ignoreSelfApproval'
                    )}
                  </div>
                </div>
              </section>
              <section class="dialogSection" aria-labelledby="labelVotes">
                <h3 id="labelVotes" class="dialogSectionHeading">
                  Voting values
                </h3>
                ${this.renderValuesField()}
              </section>
            </div>
          </div>

          <div class="footer" slot="footer">
            <gr-button
              link
              ?disabled=${this.saving}
              @click=${this.handleCreateCancel}
            >
              Cancel
            </gr-button>

            <gr-button
              class="action save-button"
              primary
              ?disabled=${!canSave || this.disableSaveWithoutReview}
              @click=${this.handleCreateConfirm}
            >
              ${this.isEditing ? 'Save' : 'Create'}
            </gr-button>

            <gr-button
              class="action save-for-review"
              primary
              ?hidden=${!this.showSaveForReviewButton}
              ?disabled=${!canSave}
              @click=${this.handleSaveForReview}
            >
              Save for review
            </gr-button>
          </div>
        </gr-dialog>
      </dialog>
    `;
  }

  private renderTextField(
    label: string,
    field: TextLabelField,
    id: string,
    required = false,
    disabled = false
  ) {
    return html`
      <div class="dialogField">
        <label for=${id}>
          ${label}
          ${required
            ? html`<span class="requiredMarker" aria-hidden="true">*</span>`
            : nothing}
        </label>
        <md-outlined-text-field
          id=${id}
          class="showBlueFocusBorder"
          aria-label=${label}
          ?required=${required}
          ?disabled=${disabled || this.saving}
          .value=${this.newLabel[field] ?? ''}
          @input=${(e: Event) => {
            const target = e.currentTarget as MdOutlinedTextField;

            this.newLabel = {
              ...this.newLabel,
              [field]: target.value,
            };
          }}
        ></md-outlined-text-field>
      </div>
    `;
  }

  private renderFunctionField() {
    return html`
      <div class="dialogField">
        <label for="labelFunction">Function</label>
        <md-outlined-select
          id="labelFunction"
          aria-label="Function"
          menu-positioning="fixed"
          clamp-menu-width
          ?disabled=${this.saving}
          .value=${this.newLabel.function ?? ''}
          @change=${(e: Event) => {
            if (this.saving) return;
            const value = (e.currentTarget as MdOutlinedSelect).value;
            this.newLabel = {
              ...this.newLabel,
              function: value
                ? (value as LabelDefinitionInfoFunction)
                : undefined,
            };
          }}
        >
          ${Object.values(LabelDefinitionInfoFunction).map(
            fun => html`
              <md-select-option
                value=${fun}
                ?selected=${fun === this.newLabel.function}
              >
                <div slot="headline">${fun}</div>
              </md-select-option>
            `
          )}
        </md-outlined-select>

        ${this.isFunctionDeprecated(this.newLabel.function)
          ? html`
              <div class="warning">
                <gr-icon icon="warning" aria-hidden="true"></gr-icon>

                This function is deprecated.
              </div>
            `
          : nothing}
      </div>
    `;
  }

  private renderDefaultValueField() {
    const error = this.getDefaultValueError();

    return html`
      <div class="dialogField">
        <label for="defaultValue">Default value</label>
        <md-outlined-text-field
          id="defaultValue"
          class="showBlueFocusBorder"
          type="number"
          step="1"
          min=${MIN_VOTING_VALUE}
          max=${MAX_VOTING_VALUE}
          aria-label="Default value"
          ?error=${!!error}
          .errorText=${error}
          .supportingText=${error
            ? ''
            : this.newLabel.default_value === undefined
            ? `Defaults to ${this.getEffectiveDefaultValue()}.`
            : 'Must match one of the voting values.'}
          ?disabled=${this.saving}
          .value=${this.newLabel.default_value?.toString() ?? ''}
          @input=${this.handleDefaultValueInput}
        ></md-outlined-text-field>
      </div>
    `;
  }

  private renderBooleanField(
    label: string,
    field: BooleanLabelField,
    id: string
  ) {
    const showWarning =
      field === 'ignore_self_approval' && this.newLabel.ignore_self_approval;

    return html`
      <div class="dialogField">
        <label class="dialogCheck">
          <md-checkbox
            id=${id}
            aria-label=${label}
            ?checked=${this.newLabel[field] ?? false}
            ?disabled=${this.saving}
            @change=${(e: Event) => {
              const target = e.currentTarget as MdCheckbox;

              this.newLabel = {
                ...this.newLabel,
                [field]: target.checked,
              };
            }}
          ></md-checkbox>
          <span>${label}</span>
        </label>

        ${showWarning
          ? html`
              <div class="warning">
                <gr-icon icon="warning" aria-hidden="true"></gr-icon>

                ignoreSelfApproval is deprecated.
              </div>
            `
          : nothing}
      </div>
    `;
  }

  private renderBranchesField() {
    return html`
      <div class="dialogField">
        <label for="branches">Branches</label>
        <textarea
          id="branches"
          rows="2"
          aria-label="Branches"
          placeholder="One branch pattern per line"
          ?disabled=${this.saving}
          .value=${this.branchesText}
          @input=${(e: Event) => {
            const target = e.currentTarget as HTMLTextAreaElement;
            this.branchesText = target.value;

            this.newLabel = {
              ...this.newLabel,
              branches: target.value
                .split('\n')
                .map(branch => branch.trim())
                .filter(Boolean),
            };
          }}
        ></textarea>
      </div>
    `;
  }

  private renderValuesField() {
    return html`
      <div class="dialogField">
        <label for="values">
          Voting values <span class="requiredMarker" aria-hidden="true">*</span>
        </label>
        <textarea
          id="values"
          required
          aria-label="Voting values as JSON"
          aria-invalid=${this.valuesError ? 'true' : 'false'}
          aria-describedby="valuesHelp valuesError"
          spellcheck="false"
          ?disabled=${this.saving}
          .value=${this.valuesText}
          @input=${this.handleValuesInput}
        ></textarea>

        <div id="valuesHelp" class="fieldHelp">
          Enter a JSON object mapping whole-number scores to descriptions.
          Positive scores may include a leading +.
        </div>

        <div
          id="valuesError"
          class="validationError"
          role="status"
          aria-live="polite"
          ?hidden=${!this.valuesError}
        >
          ${this.valuesError
            ? html`
                <gr-icon icon="error" aria-hidden="true"></gr-icon>

                <span>${this.valuesError}</span>
              `
            : nothing}
        </div>
      </div>
    `;
  }

  /* Delete label */

  private handleDeleteClick(label: LabelDefinitionInfo) {
    if (!this.isProjectOwner || this.saving) return;

    this.labelToDelete = label;

    assertIsDefined(this.deleteDialog, 'deleteDialog');

    this.deleteDialog.showModal();
  }

  private handleDeleteCancel() {
    if (this.saving) return;

    this.closeDeleteDialog();
  }

  private closeDeleteDialog() {
    this.deleteDialog?.close();
    this.labelToDelete = undefined;
  }

  private renderDeleteDialog() {
    if (!this.isProjectOwner) return nothing;

    return html`
      <dialog
        id="deleteDialog"
        tabindex="-1"
        @cancel=${(e: Event) => {
          e.preventDefault();
          this.handleDeleteCancel();
        }}
      >
        <gr-dialog .cancelLabel=${''} .confirmLabel=${''}>
          <div class="header" slot="header">Delete Label</div>

          <div class="main" slot="main">
            Are you sure you want to delete the label
            "${this.labelToDelete?.name}"?
          </div>

          <div class="footer" slot="footer">
            <gr-button
              link
              ?disabled=${this.saving}
              @click=${this.handleDeleteCancel}
            >
              Cancel
            </gr-button>

            <gr-button
              class="action"
              link
              ?disabled=${this.disableSaveWithoutReview || this.saving}
              @click=${this.handleDeleteConfirm}
            >
              Delete
            </gr-button>

            <gr-button
              class="action"
              primary
              link
              ?hidden=${!this.showSaveForReviewButton}
              ?disabled=${this.saving}
              @click=${this.handleDeleteForReviewConfirm}
            >
              Delete for review
            </gr-button>
          </div>
        </gr-dialog>
      </dialog>
    `;
  }

  private async handleDeleteConfirm() {
    if (
      !this.repo ||
      !this.labelToDelete ||
      !this.isProjectOwner ||
      this.disableSaveWithoutReview ||
      this.saving
    ) {
      return;
    }

    const repo = this.repo;
    const name = this.labelToDelete.name;

    this.saving = true;

    let failed = false;

    const errFn: ErrorCallback = response => {
      failed = true;

      if (this.repo === repo) {
        firePageError(response);
      }
    };

    const input: DeleteLabelInput = {};

    try {
      const response = await this.restApiService.deleteRepoLabel(
        repo,
        name,
        input,
        errFn
      );

      if (
        failed ||
        (response instanceof Response && !response.ok) ||
        this.repo !== repo
      ) {
        return;
      }

      const views = new Map(this.valuesViews);

      views.delete(name);

      this.valuesViews = views;

      this.closeDeleteDialog();

      await this.getLabels();
    } catch {
      if (!failed && this.repo === repo) {
        fireError(this, 'Unable to delete label.');
      }
    } finally {
      this.saving = false;
    }
  }

  private async handleDeleteForReviewConfirm() {
    if (
      !this.repo ||
      !this.labelToDelete ||
      !this.isProjectOwner ||
      !this.showSaveForReviewButton ||
      this.saving
    ) {
      return;
    }

    const repo = this.repo;

    this.saving = true;

    let failed = false;

    const errFn: ErrorCallback = response => {
      failed = true;

      if (this.repo === repo) {
        firePageError(response);
      }
    };

    const input: BatchLabelInput = {
      delete: [this.labelToDelete.name],
    };

    try {
      const change = await this.restApiService.saveRepoLabelsForReview(
        repo,
        input,
        errFn
      );

      if (failed || !change || this.repo !== repo) {
        return;
      }

      this.closeDeleteDialog();

      this.getNavigation().setUrl(createChangeUrl({change}));
    } catch {
      if (!failed && this.repo === repo) {
        fireError(this, 'Unable to delete label for review.');
      }
    } finally {
      this.saving = false;
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gr-repo-labels': GrRepoLabels;
  }
}
