/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../shared/gr-button/gr-button';
import '../../shared/gr-icon/gr-icon';
import {encodeURL, getBaseUrl} from '../../../utils/url-util';
import {AccessPermissionId} from '../../../utils/access-util';
import {fire} from '../../../utils/event-util';
import {grFormStyles} from '../../../styles/gr-form-styles';
import {sharedStyles} from '../../../styles/shared-styles';
import {css, html, LitElement, PropertyValues} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {ValueChangedEvent} from '../../../types/events';
import {ifDefined} from 'lit/directives/if-defined.js';
import {EditablePermissionRuleInfo} from '../gr-repo-access/gr-repo-access-interfaces';
import {PermissionAction} from '../../../constants/constants';
import {formStyles} from '../../../styles/form-styles';
import '@material/web/select/outlined-select';
import '@material/web/select/select-option';
import '@material/web/textfield/outlined-text-field';
import type {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import type {MdOutlinedSelect} from '@material/web/select/outlined-select';
import {materialStyles} from '../../../styles/gr-material-styles';
import type {MdMenu} from '@material/web/menu/menu';
import {convertToString} from '../../../utils/string-util';

const PRIORITY_OPTIONS = [PermissionAction.BATCH, PermissionAction.INTERACTIVE];
const Action = {
  ALLOW: PermissionAction.ALLOW,
  DENY: PermissionAction.DENY,
  BLOCK: PermissionAction.BLOCK,
};
const DROPDOWN_OPTIONS = [
  PermissionAction.ALLOW,
  PermissionAction.DENY,
  PermissionAction.BLOCK,
];
const ForcePushOptions = {
  ALLOW: [
    {name: 'Allow pushing (but not force pushing)', value: false},
    {name: 'Allow pushing with or without force', value: true},
  ],
  BLOCK: [
    {name: 'Block pushing with or without force', value: false},
    {name: 'Block force pushing', value: true},
  ],
};
const FORCE_EDIT_OPTIONS = [
  {name: 'No Force Edit', value: false},
  {name: 'Force Edit', value: true},
];
type Rule = {value?: EditablePermissionRuleInfo};
interface RuleLabel {
  values: RuleLabelValue[];
}
interface RuleLabelValue {
  value: number;
  text: string;
}

declare global {
  interface HTMLElementTagNameMap {
    'gr-rule-editor': GrRuleEditor;
  }
  interface HTMLElementEventMap {
    'added-rule-removed': CustomEvent<{}>;
    'rule-changed': ValueChangedEvent<Rule | undefined>;
  }
}

@customElement('gr-rule-editor')
export class GrRuleEditor extends LitElement {
  @property({type: Boolean}) hasRange?: boolean;

  @property({type: Object}) label?: RuleLabel;

  @property({type: Boolean}) editing = false;

  @property({type: String}) groupId?: string;

  @property({type: String}) groupName?: string;

  @property({type: String}) permission!: AccessPermissionId;

  @property({type: Object}) rule?: Rule;

  @property({type: String}) section?: string;

  @state() deleted = false;

  @state() originalRuleValues?: EditablePermissionRuleInfo;

  constructor() {
    super();
    this.addEventListener('access-saved', () => this.handleAccessSaved());
  }

  override connectedCallback() {
    super.connectedCallback();
    if (this.rule) this.setupValues();
    if (!this.originalRuleValues && this.rule) this.setOriginalRuleValues();
  }

  static override get styles() {
    return [
      grFormStyles,
      formStyles,
      sharedStyles,
      materialStyles,
      css`
        #removeBtn,
        #undoBtn,
        #force,
        #deletedContainer,
        #mainContainer.deleted {
          display: none;
        }
        .editing #removeBtn {
          display: flex;
        }
        #mainContainer {
          display: flex;
          flex-wrap: nowrap;
          justify-content: space-between;
        }
        #deletedContainer.deleted {
          display: flex;
          justify-content: space-between;
        }
        #undoBtn.modified,
        #force.force {
          display: block;
        }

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
          --access-field-height: 36px;
          box-sizing: border-box;
          color: var(--primary-text-color);
          display: block;
          min-width: 0;
          max-width: 100%;
        }
        md-outlined-select,
        md-outlined-text-field,
        gr-autocomplete {
          --md-outlined-select-text-field-container-shape: 8px;
          --md-outlined-text-field-container-shape: 8px;
          --md-outlined-select-text-field-outline-color: var(--access-divider);
          --md-outlined-text-field-outline-color: var(--access-divider);
          --md-outlined-select-text-field-input-text-size: 13px;
          --md-outlined-select-text-field-input-text-line-height: 20px;
          --md-outlined-text-field-input-text-size: 13px;
          --md-outlined-text-field-input-text-line-height: 20px;
          --md-outlined-field-top-space: 8px;
          --md-outlined-field-bottom-space: 8px;
          --gr-autocomplete-height: var(--access-field-height);
          --gr-autocomplete-text-field-border-radius: 8px;
          --gr-autocomplete-text-field-padding: 0;
          --view-background-color: var(--access-surface);
          --prominent-border-color: var(--access-control-border);
          box-sizing: border-box;
          background: var(--access-surface);
          max-width: 100%;
          min-width: 0;
        }
        md-outlined-select {
          --access-menu-outline-width: 2px;
          --access-menu-outline-color: color-mix(
            in srgb,
            var(--primary-text-color, #202124) 65%,
            var(--access-surface, #ffffff)
          );
        }
        @media (forced-colors: active) {
          md-outlined-select {
            --access-menu-outline-color: CanvasText;
          }
        }
        /* Shade enabled dropdowns to distinguish them from text inputs. */
        md-outlined-select:not([disabled]) {
          --select-background-color: var(--access-select-surface);
          background-color: var(--access-select-surface);
          border-radius: 8px;
          box-shadow: 0 1px 2px rgb(0 0 0 / 12%), 0 2px 4px rgb(0 0 0 / 6%);
        }
        md-outlined-select:not([disabled]):hover {
          box-shadow: 0 1px 2px rgb(0 0 0 / 14%), 0 3px 6px rgb(0 0 0 / 8%);
        }
        md-outlined-select:not([disabled]):focus-within {
          box-shadow: none;
        }
        gr-button {
          flex-shrink: 0;
          --gr-button-padding: 4px 10px;
          --md-text-button-container-height: 32px;
          --md-elevated-button-container-height: 32px;
          font-size: 13px;
        }
        #deleteBtn,
        #removeBtn {
          --gr-button-text-color: var(--access-danger);
          --md-text-button-label-text-color: var(--access-danger);
          --md-text-button-hover-label-text-color: var(--access-danger);
          --md-text-button-focus-label-text-color: var(--access-danger);
          border: 1px solid var(--access-divider);
          border-radius: 8px;
          background: var(--access-surface);
          margin: 0;
          padding: 0;
        }
        #deleteBtn::part(md-text-button),
        #removeBtn::part(md-text-button) {
          --md-text-button-container-shape: 7px;
          --md-text-button-label-text-color: var(--access-danger);
          --md-text-button-hover-label-text-color: var(--access-danger);
          --md-text-button-pressed-label-text-color: var(--access-danger);
          --md-text-button-focus-label-text-color: var(--access-danger);
          min-height: 32px;
        }

        :host {
          padding: 8px;
          border-bottom: 1px solid var(--access-divider);
        }
        #mainContainer {
          min-width: 0;
          align-items: center;
          gap: 8px;
        }
        #mainContainer #options {
          display: flex;
          flex: 1 1 auto;
          flex-wrap: wrap;
          align-items: center;
          gap: 6px 8px;
          min-width: 0;
        }
        #mainContainer #options > *,
        #mainContainer .ruleControls > * {
          margin: 0;
        }
        .ruleControls {
          display: contents;
        }
        #mainContainer .groupLinkContainer {
          order: -2;
          display: flex;
          align-items: flex-start;
          flex: 1 1 160px;
          min-width: 0;
        }
        #mainContainer .groupPath {
          flex: 0 1 auto;
          width: fit-content;
          min-width: 0;
          max-width: 100%;
          color: var(--primary-text-color);
          font-weight: 500;
          text-decoration: none;
          overflow-wrap: anywhere;
        }
        #mainContainer .groupPath:hover {
          color: var(--primary-text-color);
          text-decoration: none;
        }
        #mainContainer .groupPath:any-link:hover span {
          text-decoration: underline;
        }
        #mainContainer .groupPath:focus-visible {
          outline: 2px solid var(--primary-text-color);
          outline-offset: 3px;
          border-radius: 2px;
        }
        #mainContainer md-outlined-select {
          flex: 0 1 150px;
          min-width: 0;
        }
        #mainContainer #labelMin,
        #mainContainer #labelMax {
          flex: 0 1 86px;
        }
        #mainContainer #force.force {
          flex: 0 1 auto;
          width: max-content;
          min-width: 0;
        }
        #mainContainer md-outlined-text-field {
          --md-outlined-text-field-outline-color: var(--access-control-border);
          --md-outlined-text-field-hover-outline-color: var(
            --deemphasized-text-color
          );
          --md-outlined-text-field-focus-outline-color: var(--link-color);
          --md-outlined-text-field-focus-outline-width: 2px;
          --md-outlined-text-field-input-text-line-height: 20px;
          --md-outlined-field-leading-space: 12px;
          --md-outlined-field-trailing-space: 12px;
          border-radius: 8px;
          box-shadow: none;
          flex: 0 1 120px;
          min-width: 0;
          width: 120px;
        }

        #mainContainer:not(.editing) .ruleControls > md-outlined-select,
        #mainContainer:not(.editing) .ruleControls > md-outlined-text-field {
          display: none;
        }

        .ruleSummary {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 8px 12px;
          flex: 0 1 auto;
          min-width: 0;
          font-size: 13px;
        }
        .ruleAction {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          white-space: nowrap;
          font-weight: 500;
        }
        .ruleAction[data-action='ALLOW'] {
          color: var(--positive-green-text-color, #168039);
        }
        .ruleAction[data-action='DENY'] {
          color: var(
            --warning-foreground,
            color-mix(in srgb, #c68400 65%, var(--primary-text-color))
          );
        }
        .ruleAction[data-action='BLOCK'] {
          color: var(--access-danger);
        }
        .ruleAction[data-action='ALLOW']::before,
        .ruleAction[data-action='DENY']::before,
        .ruleAction[data-action='BLOCK']::before {
          content: '';
          width: 7px;
          height: 7px;
          flex-shrink: 0;
          background: currentColor;
          border-radius: 50%;
        }
        .ruleDetail {
          color: var(--deemphasized-text-color);
          overflow-wrap: anywhere;
        }
        #deletedContainer.deleted {
          align-items: center;
          gap: 12px;
          overflow-wrap: anywhere;
        }
        @media screen and (width <= 53em) {
          #mainContainer {
            align-items: start;
            flex-wrap: wrap;
          }
          #mainContainer #options {
            flex-basis: 100%;
          }
          #mainContainer .groupLinkContainer {
            flex-basis: 100%;
          }
          md-outlined-select {
            --md-outlined-field-top-space: 7px;
            --md-outlined-field-bottom-space: 7px;
            --md-outlined-field-leading-space: 8px;
            --md-outlined-field-content-space: 4px;
            --md-outlined-field-with-trailing-content-trailing-space: 4px;
            --md-outlined-select-text-field-trailing-icon-size: 20px;
          }
          #mainContainer.editing:not(.deleted) {
            display: grid;
            grid-template-columns: minmax(0, 1fr) auto;
            align-items: center;
            gap: 6px 8px;
          }
          #mainContainer.editing #options {
            display: contents;
          }
          #mainContainer.editing .groupLinkContainer {
            grid-column: 1;
            grid-row: 1;
          }
          #mainContainer.editing #removeBtn {
            grid-column: 2;
            grid-row: 1;
            justify-self: end;
          }
          /* Keep related controls together, wrapping only when necessary. */
          #mainContainer.editing .ruleControls {
            grid-column: 1 / -1;
            grid-row: 2;
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 6px;
            min-width: 0;
          }
          #mainContainer.editing #action {
            flex: 0 0 auto;
            width: 112px;
          }
          #mainContainer.editing
            #action:has(md-select-option[value='INTERACTIVE']) {
            width: 132px;
          }
          #mainContainer.editing #labelMin,
          #mainContainer.editing #labelMax {
            flex: 0 0 auto;
            width: 64px;
          }
          #mainContainer.editing #minInput,
          #mainContainer.editing #maxInput {
            flex: 0 0 auto;
            width: 112px;
            max-width: 100%;
          }
          /* Short force options fit alongside the action. Longer descriptions
             wrap onto their own row without squeezing the dropdown text. */
          #mainContainer.editing #force.force {
            flex: 0 0 auto;
            width: max-content;
            max-width: 100%;
          }
          .ruleSummary {
            flex-basis: 100%;
          }
        }

        @media screen and (30em < width <= 53em) {
          #mainContainer.editing:not(.deleted):not(
              :has(#labelMin, #minInput, #force.force)
            ) {
            grid-template-columns: minmax(0, 1fr) auto auto;
          }
          #mainContainer.editing:not(:has(#labelMin, #minInput, #force.force))
            .ruleControls {
            grid-column: 2;
            grid-row: 1;
          }
          #mainContainer.editing:not(:has(#labelMin, #minInput, #force.force))
            #removeBtn {
            grid-column: 3;
          }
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

        #mainContainer .groupPath {
          display: inline-flex;
          align-items: flex-start;
          gap: 8px;
        }
        #mainContainer .groupPath gr-icon {
          --gr-icon-size: 20px;
          color: var(--deemphasized-text-color);
          flex: none;
        }
        #mainContainer .groupPath span {
          min-width: 0;
          overflow-wrap: anywhere;
        }

        :host([compact]) {
          padding: 5px 0 5px 12px;
        }
        :host([compact]) #mainContainer {
          gap: 6px;
        }
        :host([compact]) #mainContainer #options {
          gap: 6px 12px;
        }
        :host([compact]) #mainContainer .groupPath gr-icon {
          --gr-icon-size: 18px;
        }
        :host([compact]) #mainContainer .groupLinkContainer {
          flex: 1 1 130px;
        }
        :host([compact]) .ruleSummary {
          flex: 0 1 auto;
        }
        @media screen and (width <= 53em) {
          :host([compact]) {
            padding: 6px 0 6px 8px;
          }
          :host([compact]) #mainContainer #options {
            align-items: center;
          }
          :host([compact]) #mainContainer .groupLinkContainer {
            flex-basis: 120px;
          }
        }
      `,
    ];
  }

  override render() {
    return html` <div
        id="mainContainer"
        class="gr-form-styles ${this.computeSectionClass()}"
      >
        <div id="options">
          ${this.editing
            ? ''
            : html`
                <span class="ruleSummary">
                  <span
                    class="ruleAction"
                    data-action=${this.rule?.value?.action ?? ''}
                  >
                    ${this.rule?.value?.action
                      ? this.rule.value.action.charAt(0) +
                        this.rule.value.action.slice(1).toLowerCase()
                      : 'Not set'}
                  </span>
                  ${this.label || this.hasRange
                    ? html`
                        <span class="ruleDetail"
                          >Range: ${this.rule?.value?.min ?? '—'} to
                          ${this.rule?.value?.max ?? '—'}</span
                        >
                      `
                    : ''}
                  ${this.computeForce(this.rule?.value?.action)
                    ? html`
                        <span class="ruleDetail"
                          >${this.computeForceOptions(
                            this.rule?.value?.action
                          ).find(
                            option => option.value === !!this.rule?.value?.force
                          )?.name ?? ''}</span
                        >
                      `
                    : ''}
                </span>
              `}
          <div class="groupLinkContainer">
            <a
              class="groupPath"
              href=${ifDefined(this.computeGroupPath(this.groupId))}
            >
              <gr-icon icon="group" aria-hidden="true"></gr-icon>
              <span>${this.groupName}</span>
            </a>
          </div>
          <div class="ruleControls">
            <md-outlined-select
              id="action"
              aria-label="Permission action"
              menu-positioning="absolute"
              value=${convertToString(this.rule?.value?.action)}
              ?disabled=${!this.editing}
              @opening=${this.styleMenuOutline}
              @opened=${this.styleMenuOutline}
              @change=${this.handleActionChange}
            >
              ${this.computeOptions().map(
                item =>
                  html`<md-select-option value=${item}
                    ><div slot="headline">${item}</div></md-select-option
                  >`
              )}
            </md-outlined-select>
            ${this.renderMinAndMaxLabel()} ${this.renderMinAndMaxInput()}
            <md-outlined-select
              id="force"
              aria-label="Force option"
              menu-positioning="absolute"
              class=${this.computeForce(this.rule?.value?.action)
                ? 'force'
                : ''}
              value=${convertToString(this.rule?.value?.force)}
              ?disabled=${!this.editing}
              @opening=${this.styleMenuOutline}
              @opened=${this.styleMenuOutline}
              @change=${this.handleForceChange}
            >
              ${this.computeForceOptions(this.rule?.value?.action).map(
                item =>
                  html`<md-select-option value=${item.value}
                    ><div slot="headline">${item.name}</div></md-select-option
                  >`
              )}
            </md-outlined-select>
          </div>
        </div>
        <gr-button link id="removeBtn" @click=${this.handleRemoveRule}
          ><span class="buttonContent"
            ><gr-icon icon="delete" aria-hidden="true"></gr-icon
            ><span>Remove</span></span
          ></gr-button
        >
      </div>
      <div
        id="deletedContainer"
        class="gr-form-styles ${this.computeSectionClass()}"
      >
        ${this.groupName} was deleted
        <gr-button link id="undoRemoveBtn" @click=${this.handleUndoRemove}
          ><span class="buttonContent"
            ><gr-icon icon="undo" aria-hidden="true"></gr-icon
            ><span>Undo</span></span
          ></gr-button
        >
      </div>`;
  }

  private renderMinAndMaxLabel() {
    if (!this.label) return;
    return html` <md-outlined-select
        id="labelMin"
        aria-label="Minimum vote"
        menu-positioning="absolute"
        value=${convertToString(this.rule?.value?.min)}
        ?disabled=${!this.editing}
        @opening=${this.styleMenuOutline}
        @opened=${this.styleMenuOutline}
        @change=${this.handleMinChange}
      >
        ${this.label.values.map(
          item =>
            html`<md-select-option value=${item.value}
              ><div slot="headline">${item.value}</div></md-select-option
            >`
        )}
      </md-outlined-select>
      <md-outlined-select
        id="labelMax"
        aria-label="Maximum vote"
        menu-positioning="absolute"
        value=${convertToString(this.rule?.value?.max)}
        ?disabled=${!this.editing}
        @opening=${this.styleMenuOutline}
        @opened=${this.styleMenuOutline}
        @change=${this.handleMaxChange}
      >
        ${this.label.values.map(
          item =>
            html`<md-select-option value=${item.value}
              ><div slot="headline">${item.value}</div></md-select-option
            >`
        )}
      </md-outlined-select>`;
  }

  private renderMinAndMaxInput() {
    if (!this.hasRange) return;
    return html` <md-outlined-text-field
        id="minInput"
        class="min"
        type="number"
        aria-label="Min value"
        placeholder="Min value"
        .value=${this.rule?.value?.min?.toString() ?? ''}
        ?disabled=${!this.editing}
        @input=${this.handleMinChange}
      ></md-outlined-text-field>
      <md-outlined-text-field
        id="maxInput"
        class="max"
        type="number"
        aria-label="Max value"
        placeholder="Max value"
        .value=${this.rule?.value?.max?.toString() ?? ''}
        ?disabled=${!this.editing}
        @input=${this.handleMaxChange}
      ></md-outlined-text-field>`;
  }

  private styleMenuOutline(event: Event) {
    const select = event.currentTarget as MdOutlinedSelect;
    const menu = select.shadowRoot?.querySelector<MdMenu>(
      'md-menu[part="menu"]'
    );
    const surface = menu?.shadowRoot?.querySelector<HTMLElement>('.menu');
    if (!surface) return;

    // Style the popup, not the select or the display: contents menu host.
    // Separate properties keep the outline style independent of CSS variables.
    surface.style.outlineStyle = 'solid';
    surface.style.outlineWidth = 'var(--access-menu-outline-width, 2px)';
    surface.style.outlineColor = 'var(--access-menu-outline-color, #666)';
    surface.style.outlineOffset = '0';
  }

  override willUpdate(changedProperties: PropertyValues) {
    if (changedProperties.has('editing'))
      this.handleEditingChanged(changedProperties.get('editing') as boolean);
  }

  setupValues() {
    if (!this.rule?.value) this.setDefaultRuleValues();
  }

  computeForce(action?: string) {
    return (
      (AccessPermissionId.PUSH === this.permission && action !== Action.DENY) ||
      AccessPermissionId.EDIT_TOPIC_NAME === this.permission
    );
  }

  computeGroupPath(groupId?: string) {
    if (!groupId) return;
    return `${getBaseUrl()}/admin/groups/${encodeURL(groupId)}`;
  }

  handleAccessSaved() {
    this.setOriginalRuleValues();
  }

  private handleEditingChanged(editingOld: boolean) {
    if (editingOld && !this.editing) this.handleUndoChange();
  }

  computeSectionClass() {
    const classes = [];
    if (this.editing) classes.push('editing');
    if (this.deleted) classes.push('deleted');
    return classes.join(' ');
  }

  computeForceOptions(action?: string) {
    if (this.permission === AccessPermissionId.PUSH) {
      if (action === Action.ALLOW) return ForcePushOptions.ALLOW;
      if (action === Action.BLOCK) return ForcePushOptions.BLOCK;
      return [];
    }
    if (this.permission === AccessPermissionId.EDIT_TOPIC_NAME)
      return FORCE_EDIT_OPTIONS;
    return [];
  }

  getDefaultRuleValues(): EditablePermissionRuleInfo {
    if (this.permission === AccessPermissionId.PRIORITY)
      return {action: PRIORITY_OPTIONS[0]};
    if (this.label)
      return {
        action: DROPDOWN_OPTIONS[0],
        min: this.label.values[0].value,
        max: this.label.values[this.label.values.length - 1].value,
      };
    if (this.computeForce(Action.ALLOW))
      return {
        action: DROPDOWN_OPTIONS[0],
        force: this.computeForceOptions(Action.ALLOW)[0].value,
      };
    return {action: DROPDOWN_OPTIONS[0]};
  }

  setDefaultRuleValues() {
    this.rule!.value = this.getDefaultRuleValues();
    this.handleRuleChange();
  }

  computeOptions() {
    return this.permission === 'priority' ? PRIORITY_OPTIONS : DROPDOWN_OPTIONS;
  }

  private handleRemoveRule() {
    if (!this.rule?.value) return;
    if (this.rule.value.added) {
      fire(this, 'added-rule-removed', {});
      return;
    }
    this.deleted = true;
    this.rule.value.deleted = true;
    this.handleRuleChange();
    fire(this, 'access-modified', {});
  }

  private handleUndoRemove() {
    if (!this.rule?.value) return;
    this.deleted = false;
    delete this.rule.value.deleted;
    this.handleRuleChange();
    fire(this, 'access-modified', {});
  }

  private handleUndoChange() {
    if (!this.originalRuleValues || !this.rule?.value || this.rule.value.added)
      return;
    this.rule.value = {...this.originalRuleValues};
    this.deleted = false;
    delete this.rule.value.deleted;
    delete this.rule.value.modified;
    this.handleRuleChange();
    fire(this, 'access-modified', {});
  }

  handleValueChange() {
    if (!this.originalRuleValues || !this.rule?.value) return;
    const current = this.rule.value;
    const original = this.originalRuleValues;
    current.modified =
      current.action !== original.action ||
      current.min !== original.min ||
      current.max !== original.max ||
      !!current.force !== !!original.force;
    this.handleRuleChange();
    fire(this, 'access-modified', {});
  }

  setOriginalRuleValues() {
    if (this.rule?.value) this.originalRuleValues = {...this.rule.value};
  }

  private handleActionChange(e: Event) {
    const select = e.target as HTMLSelectElement;
    if (
      !this.rule?.value ||
      select.value === undefined ||
      this.rule.value.action === select.value
    )
      return;
    this.rule.value.action = select.value as PermissionAction;
    this.handleValueChange();
  }

  private handleMinChange(e: Event) {
    const select = e.target as MdOutlinedSelect | MdOutlinedTextField;
    if (
      !this.rule?.value ||
      select.value === undefined ||
      this.rule.value.min === Number(select.value)
    )
      return;
    this.rule.value.min = Number(select.value);
    this.handleValueChange();
  }

  private handleMaxChange(e: Event) {
    const select = e.target as MdOutlinedSelect | MdOutlinedTextField;
    if (
      !this.rule?.value ||
      select.value === undefined ||
      this.rule.value.max === Number(select.value)
    )
      return;
    this.rule.value.max = Number(select.value);
    this.handleValueChange();
  }

  private handleForceChange(e: Event) {
    const select = e.target as HTMLSelectElement;
    const forceValue = String(select.value) === 'true';
    if (
      !this.rule?.value ||
      select.value === undefined ||
      this.rule.value.force === forceValue
    )
      return;
    this.rule.value.force = forceValue;
    this.handleValueChange();
  }

  private handleRuleChange() {
    this.requestUpdate('rule');
    fire(this, 'rule-changed', {value: this.rule});
  }
}
