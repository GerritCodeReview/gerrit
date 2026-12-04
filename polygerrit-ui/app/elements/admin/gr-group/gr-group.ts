/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../shared/gr-autocomplete/gr-autocomplete';
import '../../shared/gr-button/gr-button';
import '../../shared/gr-copy-clipboard/gr-copy-clipboard';
import '../../shared/gr-dialog/gr-dialog';
import '../../shared/gr-icon/gr-icon';
import '@material/web/checkbox/checkbox';
import '@material/web/textfield/outlined-text-field';
import {AutocompleteQuery} from '../../shared/gr-autocomplete/gr-autocomplete';
import {AutocompleteSuggestion} from '../../../utils/autocomplete-util';
import {GroupId, GroupInfo, GroupName} from '../../../types/common';
import {fire, firePageError, fireTitleChange} from '../../../utils/event-util';
import {resolve} from '../../../models/dependency';
import {getAppContext} from '../../../services/app-context';
import {ErrorCallback} from '../../../api/rest';
import {ValueChangedEvent} from '../../../types/events';
import {fontStyles} from '../../../styles/gr-font-styles';
import {sharedStyles} from '../../../styles/shared-styles';
import {navigationToken} from '../../core/gr-navigation/gr-navigation';
import {css, html, LitElement, nothing, PropertyValues} from 'lit';
import {customElement, property, query, state} from 'lit/decorators.js';
import {throwingErrorCallback} from '../../shared/gr-rest-api-interface/gr-rest-apis/gr-rest-api-helper';
import {modalStyles} from '../../../styles/gr-modal-styles';
import {configModelToken} from '../../../models/config/config-model';
import {subscribe} from '../../lit/subscription-controller';
import {AdminChildView, createAdminUrl} from '../../../models/views/admin';
import type {MdCheckbox} from '@material/web/checkbox/checkbox';
import type {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import {materialStyles} from '../../../styles/gr-material-styles';

const INTERNAL_GROUP_REGEX = /^[\da-f]{40}$/;
const GROUP_FIELD_HEIGHT = 44;

export interface GroupNameChangedDetail {
  name: GroupName;
  external: boolean;
}

declare global {
  interface HTMLElementTagNameMap {
    'gr-group': GrGroup;
  }

  interface HTMLElementEventMap {
    'name-changed': CustomEvent<GroupNameChangedDetail>;
  }
}

@customElement('gr-group')
export class GrGroup extends LitElement {
  private readonly query: AutocompleteQuery;

  @query('#deleteGroupModal')
  deleteGroupModal?: HTMLDialogElement;

  @property({type: String})
  groupId?: GroupId;

  @property({type: Boolean})
  canDelete?: boolean;

  @property({type: Boolean, attribute: 'admin-heading'})
  adminHeading = false;

  @state()
  private originalOwnerName?: string;

  @state()
  private originalDescriptionName?: string;

  @state()
  private originalOptionsVisibleToAll?: boolean;

  // Private but used in test.
  @state()
  isAdmin = false;

  // Private but used in test.
  @state()
  groupOwner = false;

  // Private but used in test.
  @state()
  groupIsInternal = false;

  // Private but used in test.
  @state()
  loading = true;

  // Private but used in test.
  @state()
  groupConfig?: GroupInfo;

  // Private but used in test.
  @state()
  groupConfigOwner?: string;

  // Private but used in test.
  @state()
  originalName?: GroupName;

  @state()
  enableDeleteGroup?: boolean;

  @state()
  private savingName = false;

  @state()
  private savingOwner = false;

  @state()
  private savingDescription = false;

  @state()
  private savingOptions = false;

  @state()
  private deleting = false;

  @state()
  private loadError = false;

  private loadRequestId = 0;

  private readonly restApiService = getAppContext().restApiService;

  private readonly getNavigation = resolve(this, navigationToken);

  private readonly getConfigModel = resolve(this, configModelToken);

  constructor() {
    super();

    subscribe(
      this,
      () => this.getConfigModel().serverConfig$,
      config => {
        this.enableDeleteGroup = !!config?.groups.enable_delete_group;
      }
    );

    this.query = (input: string) => this.getGroupSuggestions(input);
  }

  static override get styles() {
    return [
      materialStyles,
      modalStyles,
      fontStyles,
      sharedStyles,
      css`
        :host {
          --group-surface: var(--background-color-primary);
          --group-divider: var(--border-color);
          --group-accent: var(--link-color);
          --group-error-color: var(--error-text-color, #b3261e);

          --group-card-radius: 12px;
          --group-card-padding: 16px;
          --group-card-gap: 16px;
          --group-field-gap: 24px;
          --group-field-height: ${GROUP_FIELD_HEIGHT}px;
          --group-field-radius: 8px;
          --group-button-height: 40px;

          --group-subtle-surface: color-mix(
            in srgb,
            var(--group-surface) 94%,
            var(--primary-text-color)
          );

          --group-shadow: 0 1px 3px
            color-mix(in srgb, var(--primary-text-color) 8%, transparent);

          --group-error-border: color-mix(
            in srgb,
            var(--group-error-color) 35%,
            var(--group-divider)
          );

          box-sizing: border-box;
          display: block;
          max-width: 100%;
          min-width: 0;
          width: 100%;
        }

        /* Page layout */

        .main.groupPage {
          background-color: transparent;
          box-sizing: border-box;
          display: block;
          margin: 0 auto;
          max-width: 680px;
          min-width: 0;
          padding: 0;
          width: 100%;
        }

        #loadedContent,
        #form {
          box-sizing: border-box;
          max-width: 100%;
          min-width: 0;
          width: 100%;
        }

        #form {
          display: flex;
          flex-direction: column;
          gap: var(--group-card-gap);
        }

        #loading[hidden],
        #loadedContent[hidden] {
          display: none;
        }

        /* Page heading */

        .pageHeading {
          align-items: center;
          display: grid;
          column-gap: 10px;
          row-gap: 4px;
          grid-template-columns: auto minmax(0, 1fr);
          margin: 0 0 16px;
          min-width: 0;
        }

        /*
         * Keep the icon aligned with the group name,
         * independently of the description underneath.
         */
        .pageHeading > gr-icon {
          --gr-icon-size: 22px;

          color: var(--primary-text-color);
          grid-column: 1;
          grid-row: 1;
          flex-shrink: 0;
        }

        .pageHeading h1 {
          color: var(--primary-text-color);
          font-size: 26px;
          font-weight: var(--font-weight-bold, 700);
          grid-column: 2;
          grid-row: 1;
          line-height: 34px;
          margin: 0;
          min-width: 0;
          overflow-wrap: anywhere;
          white-space: normal;
        }

        .pageHeading p {
          color: var(--deemphasized-text-color);
          font-size: 13px;
          grid-column: 2;
          grid-row: 2;
          line-height: 20px;
          margin: 0;
          min-width: 0;
          overflow-wrap: anywhere;
        }

        /*
         * On mobile, gr-admin-view provides the group icon,
         * name and description above the navigation tabs.
         *
         * Keep the local heading when gr-group is used
         * independently or on desktop.
         */
        @media screen and (max-width: 53em) {
          :host .pageHeading[data-admin-heading] {
            display: none;
          }
        }

        /* Configuration panels */

        .groupCard {
          background-color: var(--group-surface);
          border: 1px solid var(--group-divider);
          border-radius: var(--group-card-radius);
          box-shadow: var(--group-shadow);
          box-sizing: border-box;
          display: block;
          margin: 0;
          max-width: 100%;
          min-width: 0;
          padding: var(--group-card-padding);
          width: 100%;
        }

        .cardHeading {
          align-items: center;
          display: flex;
          gap: 12px;
          margin: 0 0 16px;
          min-width: 0;
        }

        .cardIcon {
          align-items: center;
          background-color: color-mix(
            in srgb,
            var(--group-surface) 88%,
            var(--group-accent)
          );
          border-radius: 10px;
          color: var(--group-accent);
          display: flex;
          flex: 0 0 40px;
          height: 40px;
          justify-content: center;
          width: 40px;
        }

        .cardIcon gr-icon {
          --gr-icon-size: 24px;

          color: inherit;
        }

        .cardHeading h2 {
          color: var(--primary-text-color);
          font-size: 17px;
          font-weight: var(--font-weight-bold, 700);
          line-height: 24px;
          margin: 0;
          overflow-wrap: anywhere;
        }

        .detailsCard > .cardHeading {
          border-block-end: 1px solid var(--group-divider);
          margin-block-end: 20px;
          padding-block-end: 14px;
        }

        /* Unsaved changes */

        h2.edited::after,
        h3.edited::after {
          color: var(--deemphasized-text-color);
          content: ' *';
        }

        /* Form fields */

        .field {
          display: flex;
          flex-direction: column;
          gap: 10px;
          min-width: 0;
        }

        .detailsCard > .field + .field {
          margin-block-start: var(--group-field-gap);
        }

        .fieldLabel {
          color: var(--primary-text-color);
          font-size: 14px;
          font-weight: var(--font-weight-medium, 500);
          line-height: 20px;
          margin: 0;
          overflow-wrap: anywhere;
        }

        .fieldHelp {
          color: var(--deemphasized-text-color);
          font-size: 12px;
          line-height: 18px;
          margin: 0;
          overflow-wrap: anywhere;
        }

        .fieldRow {
          align-items: stretch;
          display: grid;
          gap: 10px;
          grid-template-columns: minmax(0, 1fr);
          min-width: 0;
        }

        .fieldControl {
          box-sizing: border-box;
          min-width: 0;
          width: 100%;
        }

        /*
         * Shared Material text field tokens.
         *
         * Custom properties on gr-autocomplete are inherited
         * by its internal Material text field.
         */
        md-outlined-text-field,
        #groupOwnerInput {
          --md-outlined-text-field-container-shape: var(--group-field-radius);

          --md-outlined-text-field-outline-color: var(--group-divider);

          --md-outlined-text-field-hover-outline-color: var(
            --deemphasized-text-color
          );

          --md-outlined-text-field-focus-outline-color: var(--group-accent);

          --md-outlined-text-field-focus-outline-width: 2px;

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

          --md-outlined-field-leading-space: 12px;
          --md-outlined-field-trailing-space: 12px;

          --md-outlined-field-top-space: 12px;
          --md-outlined-field-bottom-space: 12px;

          --md-outlined-text-field-error-outline-color: var(
            --group-error-color
          );

          --md-outlined-text-field-error-focus-outline-color: var(
            --group-error-color
          );

          --md-outlined-text-field-error-supporting-text-color: var(
            --group-error-color
          );

          box-sizing: border-box;
          display: block;
          max-width: 100%;
          min-width: 0;
          width: 100%;
        }

        md-outlined-text-field {
          background-color: var(--group-surface);
          border-radius: var(--group-field-radius);
        }

        /*
         * Keep the name and owner inputs at the same height.
         *
         * The name field uses min-height instead of height
         * so validation messages have space to appear.
         */
        #groupNameInput,
        #groupOwnerInput {
          --md-outlined-field-top-space: calc(
            (var(--group-field-height) - 20px) / 2
          );

          --md-outlined-field-bottom-space: calc(
            (var(--group-field-height) - 20px) / 2
          );

          min-height: var(--group-field-height);
        }

        md-outlined-text-field[disabled] {
          background-color: var(--group-subtle-surface);
        }

        /* Group owner autocomplete */

        /*
         * Use only the existing public styling properties.
         *
         * Do not add an outer border or padding. The
         * autocomplete already contains an outlined field
         * and manages its own suggestions dropdown.
         */
        #groupOwnerInput {
          --gr-autocomplete-height: var(--group-field-height);

          --gr-autocomplete-text-field-border-radius: var(--group-field-radius);

          --gr-autocomplete-text-field-padding: 0;

          --view-background-color: var(--group-surface);
          --prominent-border-color: var(--group-divider);
          --input-focus-border-color: var(--group-accent);
        }

        #groupOwnerInput[disabled] {
          --view-background-color: var(--group-subtle-surface);
        }

        /* UUID */

        .uuidContainer {
          align-items: center;
          background-color: var(--group-subtle-surface);
          border: 1px solid var(--group-divider);
          border-radius: var(--group-field-radius);
          box-sizing: border-box;
          display: grid;
          gap: 8px;
          grid-template-columns: minmax(0, 1fr) auto;
          min-height: var(--group-field-height);
          min-width: 0;
          padding: 8px 12px;
        }

        .uuidValue {
          color: var(--primary-text-color);
          font-family: var(--monospace-font-family, monospace);
          font-size: 12px;
          line-height: 20px;
          min-width: 0;
          overflow-wrap: anywhere;
          user-select: text;
          white-space: normal;
        }

        .uuidContainer gr-copy-clipboard {
          align-items: center;
          display: inline-flex;
          flex-shrink: 0;
          justify-content: center;
        }

        /* Description */

        .description {
          min-height: 104px;
        }

        /* Action buttons */

        .fieldActions,
        .cardActions {
          align-items: center;
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          justify-content: flex-end;
          min-width: 0;
        }

        .cardActions {
          margin-block-start: 16px;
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

        .saveButton {
          --gr-button-padding: 8px 14px;

          box-sizing: border-box;
          display: inline-block;
          flex: 0 0 auto;
          font-size: 13px;
          font-weight: var(--font-weight-medium, 500);
          margin: 0;
          max-width: 100%;
          white-space: nowrap;
        }

        .saveButton::part(md-elevated-button) {
          --md-elevated-button-container-shape: 8px;
          --md-elevated-button-container-elevation: 0;
          --md-elevated-button-hover-container-elevation: 0;
          --md-elevated-button-focus-container-elevation: 0;
          --md-elevated-button-pressed-container-elevation: 0;

          --md-elevated-button-container-height: var(--group-button-height);

          border-radius: 8px;
          box-shadow: none;
          box-sizing: border-box;
          min-height: var(--group-button-height);
          width: 100%;
        }

        /* Group options */

        .optionRow {
          align-items: center;
          display: grid;
          gap: 12px;
          grid-template-columns: minmax(0, 1fr) auto;
          min-width: 0;
        }

        .optionContent {
          display: flex;
          flex-direction: column;
          gap: 4px;
          min-width: 0;
        }

        .optionContent label {
          color: var(--primary-text-color);
          cursor: pointer;
          font-size: 14px;
          font-weight: var(--font-weight-medium, 500);
          line-height: 20px;
          overflow-wrap: anywhere;
        }

        md-checkbox {
          --md-checkbox-container-size: 18px;
          --md-checkbox-icon-size: 18px;

          --md-checkbox-selected-container-color: var(--group-accent);

          --md-checkbox-selected-hover-container-color: var(--group-accent);

          --md-checkbox-selected-focus-container-color: var(--group-accent);

          --md-checkbox-selected-pressed-container-color: var(--group-accent);

          flex-shrink: 0;
        }

        /* Delete group */

        .deleteCard {
          display: grid;
          gap: 12px;
          grid-template-columns: minmax(0, 1fr);
        }

        .deleteContent {
          align-items: start;
          display: grid;
          gap: 12px;
          grid-template-columns: auto minmax(0, 1fr);
          min-width: 0;
        }

        .deleteContent .cardIcon {
          background-color: color-mix(
            in srgb,
            var(--group-surface) 88%,
            var(--group-error-color)
          );
          color: var(--group-error-color);
        }

        .deleteContent h2 {
          color: var(--primary-text-color);
          font-size: 16px;
          font-weight: var(--font-weight-medium, 500);
          line-height: 24px;
          margin: 0;
          overflow-wrap: anywhere;
        }

        .deleteContent p {
          color: var(--deemphasized-text-color);
          font-size: 13px;
          line-height: 20px;
          margin: 4px 0 0;
          overflow-wrap: anywhere;
        }

        .deleteButton {
          --gr-button-padding: 8px 16px;
          --gr-button-text-color: var(--group-error-color);

          background-color: var(--group-surface);
          border: 1px solid var(--group-error-border);
          border-radius: 8px;
          box-sizing: border-box;
          display: inline-block;
          font-size: 13px;
          margin: 0;
          max-width: 100%;
          white-space: nowrap;
        }

        .deleteButton::part(md-text-button) {
          --md-text-button-container-shape: 7px;

          --md-text-button-label-text-color: var(--group-error-color);

          --md-text-button-hover-label-text-color: var(--group-error-color);

          --md-text-button-focus-label-text-color: var(--group-error-color);

          --md-text-button-pressed-label-text-color: var(--group-error-color);

          --md-text-button-hover-state-layer-color: var(--group-error-color);

          --md-text-button-pressed-state-layer-color: var(--group-error-color);

          background-color: transparent;
          border-radius: 7px;
          box-sizing: border-box;
          min-height: calc(var(--group-button-height) - 2px);
          width: 100%;
        }

        .deleteButton[disabled] {
          border-color: var(--group-divider);
        }

        /* Delete confirmation dialog */

        gr-dialog {
          box-sizing: border-box;
          max-width: calc(100vw - 32px);
        }

        #deleteGroupDialog {
          width: 30em;
        }

        .deleteDialogContent {
          display: flex;
          flex-direction: column;
          gap: 12px;
          min-width: 0;
        }

        .deleteDialogContent p {
          color: var(--primary-text-color);
          font-size: 14px;
          line-height: 22px;
          margin: 0;
          overflow-wrap: anywhere;
        }

        .deleteDialogContent .deleteWarning {
          color: var(--group-error-color);
          font-size: 13px;
          line-height: 20px;
        }

        /* Loading and error states */

        .listMessage {
          align-items: center;
          background-color: var(--group-surface);
          border: 1px solid var(--group-divider);
          border-radius: var(--group-card-radius);
          color: var(--deemphasized-text-color);
          display: flex;
          flex-direction: column;
          font-size: 14px;
          gap: 12px;
          justify-content: center;
          padding: 32px 16px;
          text-align: center;
        }

        .listMessage p {
          margin: 0;
        }

        /* Narrow mobile */

        @media screen and (max-width: 24em) {
          :host {
            --group-card-padding: 12px;
            --group-card-gap: 12px;
          }

          :host .pageHeading h1 {
            font-size: 24px;
            line-height: 32px;
          }

          :host .uuidValue {
            font-size: 11px;
          }

          :host .uuidContainer {
            padding-inline: 8px;
          }

          :host .saveButton,
          :host .deleteButton {
            --gr-button-padding: 8px 12px;

            font-size: 12px;
          }

          :host .buttonContent {
            gap: 4px;
          }

          :host .buttonContent gr-icon {
            --gr-icon-size: 16px;
          }
        }

        /* Desktop */

        @media screen and (width > 53em) {
          :host {
            --group-card-padding: 24px;
            --group-card-gap: 16px;
            --group-field-gap: 28px;
          }

          :host .pageHeading {
            column-gap: var(--spacing-m);
            margin-block-end: 24px;
          }

          :host .pageHeading > gr-icon {
            --gr-icon-size: 26px;
          }

          :host .pageHeading h1 {
            font-size: 28px;
            line-height: 36px;
          }

          :host .pageHeading p {
            font-size: 14px;
          }

          :host .cardIcon {
            flex-basis: 44px;
            height: 44px;
            width: 44px;
          }

          :host .cardHeading h2 {
            font-size: 18px;
            line-height: 26px;
          }

          :host .fieldRow {
            align-items: start;
            gap: 12px;
            grid-template-columns: minmax(0, 1fr) auto;
          }

          :host .fieldRow > .fieldActions {
            min-height: var(--group-field-height);
          }

          :host .fieldActions .saveButton {
            min-width: 142px;
          }

          :host .deleteCard {
            align-items: center;
            column-gap: 24px;
            grid-template-columns: minmax(0, 1fr) auto;
          }

          :host .deleteButton {
            min-width: 142px;
          }
        }

        /* Compact desktop */

        @media screen and (53em < width <= 70em) {
          :host {
            --group-card-padding: 20px;
          }

          :host .fieldActions .saveButton,
          :host .deleteButton {
            min-width: 132px;
          }
        }
      `,
    ];
  }

  override render() {
    return html`
      <div class="main groupPage">
        <div
          id="loading"
          class="listMessage ${this.computeLoadingClass()}"
          role="status"
          ?hidden=${!this.loading}
        >
          Loading...
        </div>

        <div
          id="loadedContent"
          class=${this.computeLoadingClass()}
          ?hidden=${this.loading}
        >
          ${this.loadError || !this.groupConfig
            ? this.renderLoadError()
            : html`
                ${this.renderHeading()}

                <div id="form">
                  ${this.renderGroupDetails()} ${this.renderGroupOptions()}
                  ${this.renderGroupDeleteButton()}
                </div>
              `}
        </div>
      </div>
    `;
  }

  private renderHeading() {
    return html`
      <header class="pageHeading" ?data-admin-heading=${this.adminHeading}>
        <gr-icon icon="group" aria-hidden="true"></gr-icon>

        <h1 id="Title">${this.originalName}</h1>

        <p>Manage group details, ownership and visibility settings.</p>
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

  private renderButtonContent(icon: string, label: string) {
    return html`
      <span class="buttonContent">
        <gr-icon icon=${icon} aria-hidden="true"></gr-icon>
        <span>${label}</span>
      </span>
    `;
  }

  private renderLoadError() {
    return html`
      <div class="listMessage" role="status">
        <p>Unable to load group configuration.</p>

        <gr-button link @click=${() => this.loadGroup()}>
          ${this.renderButtonContent('refresh', 'Retry')}
        </gr-button>
      </div>
    `;
  }

  /* Group details */

  private renderGroupDetails() {
    const nameEdited = this.originalName !== this.groupConfig?.name;

    const ownerEdited = this.originalOwnerName !== this.groupConfig?.owner;

    const descriptionEdited =
      (this.originalDescriptionName ?? '') !==
      (this.groupConfig?.description ?? '');

    return html`
      <section class="groupCard detailsCard" aria-labelledby="configurations">
        <header class="cardHeading">
          ${this.renderSectionIcon('group')}
          <h2
            id="configurations"
            class=${this.computeHeaderClass(
              nameEdited || ownerEdited || descriptionEdited
            )}
          >
            Group details
          </h2>
        </header>

        ${this.renderGroupUUID()} ${this.renderGroupName()}
        ${this.renderGroupOwner()} ${this.renderGroupDescription()}
      </section>
    `;
  }

  private renderGroupUUID() {
    const uuid = this.getGroupUUID() ?? '';

    return html`
      <div class="field">
        <h3 id="groupUUID" class="fieldLabel">Group UUID</h3>

        <div class="uuidContainer">
          <code class="uuidValue" aria-labelledby="groupUUID">${uuid}</code>

          <gr-copy-clipboard
            id="uuid"
            .text=${uuid}
            .hideInput=${true}
            buttonTitle="Copy Group UUID to clipboard"
            copyTargetName="Group UUID"
          ></gr-copy-clipboard>
        </div>
      </div>
    `;
  }

  private renderGroupName() {
    const name = this.groupConfig?.name ?? '';

    const groupNameEdited = this.originalName !== name;

    const disabled = this.computeGroupDisabled() || this.savingName;

    const error =
      groupNameEdited && !name.trim() ? 'Group name cannot be empty.' : '';

    return html`
      <div class="field">
        <h3
          id="groupName"
          class="fieldLabel ${this.computeHeaderClass(groupNameEdited)}"
        >
          Group name
        </h3>

        <div class="fieldRow">
          <div class="fieldControl">
            <md-outlined-text-field
              id="groupNameInput"
              aria-labelledby="groupName"
              .value=${name}
              .error=${!!error}
              .errorText=${error}
              ?disabled=${disabled}
              @input=${this.handleNameInput}
            ></md-outlined-text-field>
          </div>

          <div class="fieldActions">
            <gr-button
              id="inputUpdateNameBtn"
              class="saveButton"
              primary
              ?loading=${this.savingName}
              ?disabled=${disabled ||
              !groupNameEdited ||
              !name.trim() ||
              !!error}
              @click=${this.handleSaveName}
            >
              ${this.renderButtonContent('edit', 'Rename Group')}
            </gr-button>
          </div>
        </div>
      </div>
    `;
  }

  private renderGroupOwner() {
    const owner = this.groupConfig?.owner ?? '';

    const groupOwnerNameEdited = this.originalOwnerName !== owner;

    const disabled = this.computeGroupDisabled() || this.savingOwner;

    return html`
      <div class="field">
        <h3
          id="groupOwner"
          class="fieldLabel ${this.computeHeaderClass(groupOwnerNameEdited)}"
        >
          Owners
        </h3>

        <div class="fieldRow">
          <div class="fieldControl">
            <gr-autocomplete
              id="groupOwnerInput"
              aria-labelledby="groupOwner"
              .text=${owner}
              .value=${this.groupConfigOwner ?? ''}
              .query=${this.query}
              .verticalOffset=${GROUP_FIELD_HEIGHT + 1}
              .showBlueFocusBorder=${true}
              ?disabled=${disabled}
              @text-changed=${this.handleOwnerTextChanged}
              @value-changed=${this.handleOwnerValueChanged}
            ></gr-autocomplete>
          </div>

          <div class="fieldActions">
            <gr-button
              id="inputUpdateOwnerBtn"
              class="saveButton"
              primary
              ?loading=${this.savingOwner}
              ?disabled=${disabled || !groupOwnerNameEdited || !owner.trim()}
              @click=${this.handleSaveOwner}
            >
              ${this.renderButtonContent('group', 'Change Owners')}
            </gr-button>
          </div>
        </div>

        <p class="fieldHelp">
          The group responsible for managing this group and its membership.
        </p>
      </div>
    `;
  }

  /* Description */

  private renderGroupDescription() {
    const description = this.groupConfig?.description ?? '';

    const groupDescriptionEdited =
      (this.originalDescriptionName ?? '') !== description;

    const disabled = this.computeGroupDisabled() || this.savingDescription;

    return html`
      <div class="field">
        <h3
          id="descriptionHeading"
          class="fieldLabel ${this.computeHeaderClass(groupDescriptionEdited)}"
        >
          Description
        </h3>

        <md-outlined-text-field
          id="descriptionInput"
          class="description"
          type="textarea"
          rows="4"
          aria-labelledby="descriptionHeading"
          placeholder="Enter a group description"
          .value=${description}
          ?disabled=${disabled}
          @input=${this.handleDescriptionInput}
        ></md-outlined-text-field>

        <div class="fieldActions">
          <gr-button
            id="saveDescription"
            class="saveButton"
            primary
            ?loading=${this.savingDescription}
            ?disabled=${disabled || !groupDescriptionEdited}
            @click=${this.handleSaveDescription}
          >
            ${this.renderButtonContent('save', 'Save Description')}
          </gr-button>
        </div>
      </div>
    `;
  }

  /* Group options */

  private renderGroupOptions() {
    const visibleToAll = Boolean(this.groupConfig?.options?.visible_to_all);

    const groupOptionsEdited =
      Boolean(this.originalOptionsVisibleToAll) !== visibleToAll;

    const disabled = this.computeGroupDisabled() || this.savingOptions;

    return html`
      <section class="groupCard" aria-labelledby="options">
        <header class="cardHeading">
          ${this.renderSectionIcon('settings')}
          <h2 id="options" class=${this.computeHeaderClass(groupOptionsEdited)}>
            Group options
          </h2>
        </header>

        <div class="optionRow">
          <div class="optionContent">
            <label for="visibleToAll">
              Make group visible to all registered users
            </label>

            <p class="fieldHelp" id="visibilityHelp">
              Allow registered users to see this group and its members.
            </p>
          </div>

          <md-checkbox
            id="visibleToAll"
            aria-label="Make group visible to all registered users"
            aria-describedby="visibilityHelp"
            .checked=${visibleToAll}
            ?disabled=${disabled}
            @change=${this.handleOptionsChange}
          ></md-checkbox>
        </div>

        <div class="cardActions">
          <gr-button
            id="saveGroupOptions"
            class="saveButton"
            primary
            ?loading=${this.savingOptions}
            ?disabled=${disabled || !groupOptionsEdited}
            @click=${this.handleSaveOptions}
          >
            ${this.renderButtonContent('save', 'Save Group Options')}
          </gr-button>
        </div>
      </section>
    `;
  }

  /* Delete group */

  private renderGroupDeleteButton() {
    if (
      this.computeGroupDisabled() ||
      !this.canDelete ||
      !this.enableDeleteGroup
    ) {
      return nothing;
    }

    return html`
      <section
        id="deleteGroupContainer"
        class="groupCard deleteCard"
        aria-labelledby="deleteGroup"
      >
        <div class="deleteContent">
          ${this.renderSectionIcon('delete')}
          <div>
            <h2 id="deleteGroup">Delete Group</h2>

            <p>Permanently remove this group from Gerrit.</p>
          </div>
        </div>

        <div class="fieldActions">
          <gr-button
            id="deleteGroupButton"
            class="deleteButton"
            link
            ?loading=${this.deleting}
            ?disabled=${this.deleting || this.isSaving()}
            @click=${this.openDeleteDialog}
          >
            ${this.renderButtonContent('delete', 'Delete Group')}
          </gr-button>
        </div>
      </section>

      <dialog
        id="deleteGroupModal"
        tabindex="-1"
        @cancel=${this.handleDeleteCancel}
      >
        <gr-dialog
          id="deleteGroupDialog"
          confirm-label="Delete"
          ?disabled=${this.deleting}
          @confirm=${this.handleDeleteGroup}
          @cancel=${this.closeDeleteDialog}
        >
          <div class="header" slot="header">Delete Group</div>

          <div class="main" slot="main">
            <div
              class="deleteDialogContent"
              aria-busy=${this.deleting ? 'true' : 'false'}
            >
              <p>
                Are you sure you want to delete the group
                <strong>${this.originalName}</strong>?
              </p>

              <p class="deleteWarning">
                This action is destructive and cannot be undone through Gerrit.
              </p>

              ${this.deleting
                ? html` <p role="status">Deleting group...</p> `
                : nothing}
            </div>
          </div>
        </gr-dialog>
      </dialog>
    `;
  }

  private isSaving() {
    return (
      this.savingName ||
      this.savingOwner ||
      this.savingDescription ||
      this.savingOptions
    );
  }

  private openDeleteDialog() {
    if (
      this.deleting ||
      this.isSaving() ||
      this.computeGroupDisabled() ||
      !this.canDelete ||
      !this.enableDeleteGroup
    ) {
      return;
    }

    this.deleteGroupModal?.showModal();
  }

  private closeDeleteDialog() {
    if (this.deleting) return;

    this.deleteGroupModal?.close();
  }

  private handleDeleteCancel(e: Event) {
    if (e.target !== this.deleteGroupModal) return;

    e.preventDefault();

    this.closeDeleteDialog();
  }

  /* Group lifecycle */

  override willUpdate(changedProperties: PropertyValues) {
    if (changedProperties.has('groupId')) {
      void this.loadGroup();
    }
  }

  // Private but used in test.
  async loadGroup() {
    const groupId = this.groupId;
    const requestId = ++this.loadRequestId;

    this.loading = true;
    this.loadError = false;

    this.groupConfig = undefined;
    this.groupConfigOwner = undefined;
    this.groupIsInternal = false;

    this.isAdmin = false;
    this.groupOwner = false;

    this.originalName = undefined;
    this.originalOwnerName = undefined;
    this.originalDescriptionName = undefined;
    this.originalOptionsVisibleToAll = undefined;

    if (!groupId) {
      this.loading = false;
      return;
    }

    const isCurrentRequest = () =>
      requestId === this.loadRequestId && this.groupId === groupId;

    const errFn: ErrorCallback = response => {
      if (!isCurrentRequest()) return;

      this.loadError = true;
      firePageError(response);
    };

    try {
      const config = await this.restApiService.getGroupConfig(groupId, errFn);

      if (!isCurrentRequest()) return;

      if (!config || !config.name) {
        this.loadError = true;
        return;
      }

      if (config.description === undefined) {
        config.description = '';
      }

      this.originalName = config.name;
      this.originalOwnerName = config.owner;
      this.originalDescriptionName = config.description;

      this.originalOptionsVisibleToAll = config.options?.visible_to_all;

      this.groupIsInternal = INTERNAL_GROUP_REGEX.test(config.id);

      this.groupConfig = config;

      fireTitleChange(config.name);

      const [isAdmin, isOwner] = await Promise.all([
        this.restApiService.getIsAdmin(),
        this.restApiService.getIsGroupOwner(config.name),
      ]);

      if (!isCurrentRequest()) return;

      this.isAdmin = !!isAdmin;
      this.groupOwner = !!isOwner;
    } catch {
      if (!isCurrentRequest()) return;

      this.loadError = true;
    } finally {
      if (isCurrentRequest()) {
        this.loading = false;
      }
    }
  }

  // Private but used in test.
  computeLoadingClass() {
    return this.loading ? 'loading' : '';
  }

  /* Rename group */

  // Private but used in test.
  async handleSaveName() {
    const groupId = this.groupId;
    const groupConfig = this.groupConfig;

    if (!groupId || !groupConfig || !groupConfig.name) {
      return Promise.reject(new Error('invalid groupId or config name'));
    }

    const groupName = groupConfig.name;

    if (
      this.savingName ||
      this.computeGroupDisabled() ||
      !groupName.trim() ||
      this.originalName === groupName
    ) {
      return;
    }

    this.savingName = true;

    try {
      const response = await this.restApiService.saveGroupName(
        groupId,
        groupName
      );

      if (response.status === 200 && this.groupId === groupId) {
        this.originalName = groupName;

        const detail: GroupNameChangedDetail = {
          name: groupName,
          external: !this.groupIsInternal,
        };

        fire(this, 'name-changed', detail);
        fireTitleChange(groupName);

        this.requestUpdate();
      }
    } finally {
      this.savingName = false;
    }
  }

  /* Change group owner */

  // Private but used in test.
  async handleSaveOwner() {
    const groupId = this.groupId;

    if (
      !groupId ||
      !this.groupConfig ||
      this.savingOwner ||
      this.computeGroupDisabled()
    ) {
      return;
    }

    const ownerName = this.groupConfig.owner;

    if (!ownerName?.trim() || ownerName === this.originalOwnerName) {
      return;
    }

    let owner = ownerName;

    if (this.groupConfigOwner) {
      owner = decodeURIComponent(this.groupConfigOwner);
    }

    this.savingOwner = true;

    try {
      const response = await this.restApiService.saveGroupOwner(groupId, owner);
      if (!response?.ok) return;

      if (this.groupId !== groupId) return;

      this.originalOwnerName = ownerName;
      this.groupConfigOwner = undefined;
    } finally {
      this.savingOwner = false;
    }
  }

  /* Save description */

  // Private but used in test.
  async handleSaveDescription() {
    const groupId = this.groupId;
    const description = this.groupConfig?.description;

    if (
      !groupId ||
      description === undefined ||
      this.savingDescription ||
      this.computeGroupDisabled() ||
      description === this.originalDescriptionName
    ) {
      return;
    }

    this.savingDescription = true;

    try {
      const response = await this.restApiService.saveGroupDescription(
        groupId,
        description
      );
      if (!response?.ok) return;

      if (this.groupId !== groupId) return;

      this.originalDescriptionName = description;
    } finally {
      this.savingDescription = false;
    }
  }

  /* Save options */

  // Private but used in test.
  async handleSaveOptions() {
    const groupId = this.groupId;

    if (
      !groupId ||
      !this.groupConfig ||
      this.savingOptions ||
      this.computeGroupDisabled()
    ) {
      return;
    }

    const visible = Boolean(this.groupConfig.options?.visible_to_all);

    if (visible === Boolean(this.originalOptionsVisibleToAll)) {
      return;
    }

    this.savingOptions = true;

    try {
      const response = await this.restApiService.saveGroupOptions(groupId, {
        visible_to_all: visible,
      });
      if (!response?.ok) return;

      if (this.groupId !== groupId) return;

      this.originalOptionsVisibleToAll = visible;
    } finally {
      this.savingOptions = false;
    }
  }

  /* Delete group */

  async handleDeleteGroup() {
    const groupId = this.groupId;
    const groupName = this.originalName;

    if (
      !groupId ||
      !groupName ||
      this.deleting ||
      this.isSaving() ||
      this.computeGroupDisabled() ||
      !this.canDelete ||
      !this.enableDeleteGroup
    ) {
      return;
    }

    this.deleting = true;

    try {
      const response = await this.restApiService.deleteGroup(groupName);
      if (!response?.ok) return;

      this.restApiService.invalidateGroupsCache();

      if (this.groupId !== groupId) return;

      this.deleteGroupModal?.close();

      this.getNavigation().setUrl(
        createAdminUrl({
          adminView: AdminChildView.GROUPS,
        })
      );
    } finally {
      this.deleting = false;
    }
  }

  /* Helpers */

  private computeHeaderClass(configChanged: boolean) {
    return configChanged ? 'edited' : '';
  }

  private getGroupSuggestions(input: string) {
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
          groups.push({
            name,
            value: decodeURIComponent(group.id),
          });
        }

        return groups;
      });
  }

  // Private but used in test.
  computeGroupDisabled() {
    return !(this.groupIsInternal && (this.isAdmin || this.groupOwner));
  }

  private getGroupUUID() {
    const id = this.groupConfig?.id;

    if (!id) return;

    return INTERNAL_GROUP_REGEX.test(id) ? id : decodeURIComponent(id);
  }

  /* Field handlers */

  private handleNameInput(e: Event) {
    if (!this.groupConfig || this.loading || this.savingName) {
      return;
    }

    const target = e.currentTarget as MdOutlinedTextField;

    this.groupConfig = {
      ...this.groupConfig,
      name: target.value as GroupName,
    };
  }

  private handleOwnerTextChanged(e: ValueChangedEvent) {
    if (!this.groupConfig || this.loading || this.savingOwner) {
      return;
    }

    this.groupConfig = {
      ...this.groupConfig,
      owner: e.detail.value,
    };

    this.groupConfigOwner = undefined;
  }

  private handleOwnerValueChanged(e: ValueChangedEvent) {
    if (this.loading || this.savingOwner) return;

    this.groupConfigOwner = e.detail.value;
  }

  private handleDescriptionInput(e: Event) {
    if (!this.groupConfig || this.loading || this.savingDescription) {
      return;
    }

    const target = e.currentTarget as MdOutlinedTextField;

    this.groupConfig = {
      ...this.groupConfig,
      description: target.value ?? '',
    };
  }

  private handleOptionsChange(e: Event) {
    if (!this.groupConfig || this.loading || this.savingOptions) {
      return;
    }

    const target = e.currentTarget as MdCheckbox;

    this.groupConfig = {
      ...this.groupConfig,
      options: {
        ...this.groupConfig.options,
        visible_to_all: target.checked,
      },
    };
  }
}
