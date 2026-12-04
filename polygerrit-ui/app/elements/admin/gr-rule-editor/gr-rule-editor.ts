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
import type {MdSelectOption} from '@material/web/select/select-option';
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

  private forceSelectionUpdate?: Promise<void>;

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
          flex-wrap: wrap;
          justify-content: flex-start;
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
        md-outlined-select[disabled] {
          --md-outlined-select-text-field-disabled-input-text-color: var(
            --deemphasized-text-color
          );
          --md-outlined-select-text-field-disabled-input-text-opacity: 1;
          --md-outlined-select-text-field-disabled-outline-color: var(
            --access-divider
          );
          --md-outlined-select-text-field-disabled-outline-opacity: 0.8;
          --md-outlined-select-text-field-disabled-trailing-icon-color: var(
            --deemphasized-text-color
          );
          --md-outlined-select-text-field-disabled-trailing-icon-opacity: 0.55;
          background-color: color-mix(
            in srgb,
            var(--access-surface) 97%,
            var(--primary-text-color)
          );
          border-radius: 8px;
          box-shadow: none;
        }
        md-outlined-text-field[disabled] {
          --md-outlined-text-field-disabled-input-text-color: var(
            --primary-text-color
          );
          --md-outlined-text-field-disabled-input-text-opacity: 1;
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
          padding: 10px 14px;
        }
        #mainContainer {
          min-width: 0;
          align-items: center;
          gap: 6px 8px;
        }
        #mainContainer.editing #removeBtn {
          margin-inline-start: auto;
        }
        #mainContainer #options {
          display: contents;
        }
        #mainContainer #options > *,
        #mainContainer .ruleIdentity > *,
        #mainContainer .ruleControls > * {
          margin: 0;
        }
        .ruleIdentity,
        .ruleControls {
          display: contents;
        }
        #mainContainer .groupLinkContainer {
          display: flex;
          align-items: flex-start;
          flex: 0 1 184px;
          min-width: 0;
          max-width: 100%;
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
          flex: 0 1 120px;
          min-width: 0;
        }
        #mainContainer #action {
          flex: 0 0 144px;
          width: 144px;
          max-width: 100%;
        }
        #mainContainer #labelMin,
        #mainContainer #labelMax {
          flex: 0 1 76px;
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

        #deletedContainer.deleted {
          align-items: center;
          gap: 12px;
          overflow-wrap: anywhere;
        }
        .deletedGroup {
          display: flex;
          align-items: flex-start;
          gap: 8px;
          min-width: 0;
        }
        .deletedGroup gr-icon {
          --gr-icon-size: 20px;
          color: var(--access-danger);
          flex: none;
        }
        .deletedGroup span {
          min-width: 0;
          overflow-wrap: anywhere;
        }
        :host {
          container-type: inline-size;
        }
        /* Keep the group and Remove above a left-aligned row of controls. */
        #mainContainer:not(.deleted) {
          display: grid;
          grid-template-columns: max-content minmax(0, 1fr) auto;
          align-items: center;
          gap: 6px 8px;
        }
        #mainContainer .groupLinkContainer {
          grid-column: 1 / -1;
          grid-row: 1;
          min-width: 0;
        }
        #mainContainer.editing .groupLinkContainer {
          grid-column: 1 / 3;
        }
        #mainContainer.editing #removeBtn {
          grid-column: 3;
          /* The button must not determine the height of the group-name row. */
          grid-row: 1 / 3;
          align-self: start;
          justify-self: end;
          margin-inline-start: 0;
        }
        md-outlined-select {
          --md-outlined-field-top-space: 6px;
          --md-outlined-field-bottom-space: 6px;
          --md-outlined-field-leading-space: 8px;
          --md-outlined-field-content-space: 4px;
          --md-outlined-field-with-trailing-content-trailing-space: 4px;
          --md-outlined-select-text-field-trailing-icon-size: 20px;
        }
        #mainContainer #action {
          grid-column: 1;
          grid-row: 2;
          align-self: start;
          width: 132px;
        }
        #mainContainer:has(
            .ruleControls > :is(#labelMin, #minInput, #force.force)
          )
          #action {
          width: 104px;
        }
        #mainContainer .ruleControls:has(#labelMin, #minInput, #force.force) {
          grid-column: 2 / -1;
          grid-row: 2;
          align-self: start;
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: flex-start;
          gap: 8px;
          min-width: 0;
        }
        #mainContainer.editing
          .ruleControls:has(#labelMin, #minInput, #force.force) {
          grid-column: 2 / 3;
        }
        /* On narrow cards, keep the full width for the controls below Remove. */
        @container (max-width: 520px) {
          #mainContainer.editing:has(
              .ruleControls > :is(#labelMin, #minInput, #force.force)
            ) {
            row-gap: 2px;
          }
          #mainContainer.editing:has(
              .ruleControls > :is(#labelMin, #minInput, #force.force)
            )
            #removeBtn {
            grid-row: 1;
          }
          #mainContainer.editing
            .ruleControls:has(#labelMin, #minInput, #force.force) {
            grid-column: 2 / -1;
          }
        }
        @container (max-width: 235px) {
          #mainContainer.editing #removeBtn {
            grid-row: 1;
          }
        }
        #mainContainer #labelMin,
        #mainContainer #labelMax {
          flex: 0 0 64px;
          width: 64px;
          max-width: 100%;
        }
        #mainContainer #minInput,
        #mainContainer #maxInput {
          flex: 1 1 76px;
          width: 100px;
          max-width: 100px;
        }
        #mainContainer #force.force {
          flex: 0 1 auto;
          width: max-content;
          max-width: 100%;
        }
        /* Only move the extra controls below the action when they cannot
           fit beside it without becoming too narrow. */
        @container (max-width: 360px) {
          #mainContainer #action {
            width: 104px;
          }
        }
        @container (max-width: 275px) {
          #mainContainer:has(.ruleControls > :is(#labelMin, #minInput))
            .ruleControls,
          #mainContainer.editing .ruleControls:has(#labelMin, #minInput) {
            grid-column: 1 / -1;
            grid-row: 3;
          }
        }
        @container (max-width: 375px) {
          #mainContainer:has(.ruleControls > #force.force) .ruleControls,
          #mainContainer.editing .ruleControls:has(#force.force) {
            grid-column: 1 / -1;
            grid-row: 3;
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

        :host([compact]) #mainContainer .groupPath gr-icon {
          --gr-icon-size: 18px;
        }
      `,
    ];
  }

  override render() {
    const showForce = this.computeForce(this.rule?.value?.action);
    // In non-editing mode an unset force flag means false.
    const force =
      this.rule?.value?.force ??
      (!this.editing && showForce ? false : undefined);
    return html` <div
        id="mainContainer"
        class="gr-form-styles ${this.computeSectionClass()}"
      >
        <div id="options">
          <div class="ruleIdentity">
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
            <div class="groupLinkContainer">
              <a
                class="groupPath"
                href=${ifDefined(this.computeGroupPath(this.groupId))}
              >
                <gr-icon icon="group" aria-hidden="true"></gr-icon>
                <span>${this.groupName}</span>
              </a>
            </div>
          </div>
          <div class="ruleControls">
            ${this.renderMinAndMaxLabel()} ${this.renderMinAndMaxInput()}
            <md-outlined-select
              id="force"
              aria-label="Force option"
              menu-positioning="absolute"
              class=${showForce ? 'force' : ''}
              value=${convertToString(force)}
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
        <span class="deletedGroup">
          <gr-icon icon="group_remove" aria-hidden="true"></gr-icon>
          <span>${this.groupName} was deleted</span>
        </span>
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

  override updated() {
    this.forceSelectionUpdate = this.syncForceSelection();
  }

  protected override async getUpdateComplete(): Promise<boolean> {
    const result = await super.getUpdateComplete();
    await this.forceSelectionUpdate;
    return result;
  }

  private async syncForceSelection() {
    const select = this.shadowRoot?.querySelector<MdOutlinedSelect>('#force');
    if (!select || !select.classList.contains('force')) return;

    // The force options can be added after md-select receives its value.
    // Wait for the options to render before restoring the selection.
    await select.updateComplete;
    await Promise.all(
      Array.from(
        select.querySelectorAll<MdSelectOption>('md-select-option'),
        option => option.updateComplete
      )
    );
    if (!select.classList.contains('force')) return;
    const value = select.getAttribute('value');
    if (value && select.value !== value) {
      select.value = value;
      await select.updateComplete;
    }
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
