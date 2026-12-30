/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {
  ruleEditorLegacyStyles,
  ruleEditorStyles,
} from './gr-rule-editor-styles';
import '../../shared/gr-button/gr-button';
import '../../shared/gr-icon/gr-icon';
import {encodeURL, getBaseUrl} from '../../../utils/url-util';
import {AccessPermissionId} from '../../../utils/access-util';
import {fire} from '../../../utils/event-util';
import {grFormStyles} from '../../../styles/gr-form-styles';
import {sharedStyles} from '../../../styles/shared-styles';
import {html, LitElement, PropertyValues} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {ValueChangedEvent} from '../../../types/events';
import {ifDefined} from 'lit/directives/if-defined.js';
import {EditablePermissionRuleInfo} from '../gr-repo-access/gr-repo-access-interfaces';
import {PermissionAction} from '../../../constants/constants';
import {formStyles} from '../../../styles/form-styles';
import '@material/web/select/outlined-select';
import {type MdOutlinedSelect} from '@material/web/select/outlined-select';
import '@material/web/select/select-option';
import {type MdSelectOption} from '@material/web/select/select-option';
import '@material/web/textfield/outlined-text-field';
import {type MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import {materialStyles} from '../../../styles/gr-material-styles';
import {type MdMenu} from '@material/web/menu/menu';
import {convertToString} from '../../../utils/string-util';
import '../../shared/gr-autogrow-textarea/gr-autogrow-textarea';
import {GrAutogrowTextarea} from '../../shared/gr-autogrow-textarea/gr-autogrow-textarea';
import {KnownExperimentId} from '../../../services/flags/flags';
import {getAppContext} from '../../../services/app-context';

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

@customElement('gr-rule-editor')
export class GrRuleEditor extends LitElement {
  @property({type: Boolean}) hasRange?: boolean;

  @property({type: Object}) label?: RuleLabel;

  @property({type: Boolean}) editing = false;

  @property({type: String}) groupId?: string;

  @property({type: String}) groupName?: string;

  // This is required value for this component
  @property({type: String}) permission!: AccessPermissionId;

  @property({type: Object}) rule?: Rule;

  @property({type: String}) section?: string;

  // private but used in test
  @state() deleted = false;

  @state() originalRuleValues?: EditablePermissionRuleInfo;

  private forceSelectionUpdate?: Promise<void>;

  private get modernLayout() {
    return getAppContext().flagsService.isEnabled(
      KnownExperimentId.ADMIN_MODERN_LAYOUT
    );
  }

  constructor() {
    super();
    this.addEventListener('access-saved', () => this.handleAccessSaved());
  }

  static override get styles() {
    return [
      grFormStyles,
      formStyles,
      sharedStyles,
      materialStyles,
      ruleEditorLegacyStyles,
      ruleEditorStyles,
    ];
  }

  override connectedCallback() {
    this.toggleAttribute('modern-layout', this.modernLayout);
    super.connectedCallback();
    if (this.rule) this.setupValues();
    // Check needed for test purposes.
    if (!this.originalRuleValues && this.rule) this.setOriginalRuleValues();
  }

  override willUpdate(changedProperties: PropertyValues) {
    if (changedProperties.has('editing'))
      this.handleEditingChanged(changedProperties.get('editing') as boolean);
  }

  override updated() {
    if (this.modernLayout) {
      this.forceSelectionUpdate = this.syncForceSelection();
    } else {
      super.updated(new Map());
    }
  }

  override render() {
    return this.modernLayout
      ? this.renderModernLayout()
      : this.renderLegacyLayout();
  }

  private renderModernLayout() {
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
              label="Action"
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
              label="Push behavior"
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

  private renderLegacyLayout() {
    return html`
      <div
        id="mainContainer"
        class="gr-form-styles ${this.computeSectionClass()}"
      >
        <div id="options">
          <md-outlined-select
            id="action"
            value=${convertToString(this.rule?.value?.action)}
            ?disabled=${!this.editing}
            @change=${this.handleActionChange}
          >
            ${this.computeOptions().map(
              item => html`
                <md-select-option value=${item}>
                  <div slot="headline">${item}</div>
                </md-select-option>
              `
            )}
          </md-outlined-select>
          ${this.legacyRenderMinAndMaxLabel()}
          ${this.legacyRenderMinAndMaxInput()}
          <a
            class="groupPath"
            href=${ifDefined(this.computeGroupPath(this.groupId))}
          >
            ${this.groupName}
          </a>
          <md-outlined-select
            id="force"
            class=${this.computeForce(this.rule?.value?.action) ? 'force' : ''}
            value=${convertToString(this.rule?.value?.force)}
            ?disabled=${!this.editing}
            @change=${this.legacyHandleForceChange}
          >
            ${this.computeForceOptions(this.rule?.value?.action).map(
              item => html`
                <md-select-option value=${item.value}>
                  <div slot="headline">${item.name}</div>
                </md-select-option>
              `
            )}
          </md-outlined-select>
        </div>
        <gr-button
          link
          id="removeBtn"
          @click=${() => {
            this.handleRemoveRule();
          }}
          >Remove</gr-button
        >
      </div>
      <div
        id="deletedContainer"
        class="gr-form-styles ${this.computeSectionClass()}"
      >
        ${this.groupName} was deleted
        <gr-button
          link
          id="undoRemoveBtn"
          @click=${() => {
            this.handleUndoRemove();
          }}
          >Undo</gr-button
        >
      </div>
    `;
  }

  private renderMinAndMaxLabel() {
    if (!this.label) return;
    return html` <md-outlined-select
        id="labelMin"
        label="Min"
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
        label="Max"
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

  private legacyRenderMinAndMaxLabel() {
    if (!this.label) return;

    return html`
      <md-outlined-select
        id="labelMin"
        value=${convertToString(this.rule?.value?.min)}
        ?disabled=${!this.editing}
        @change=${this.legacyHandleMinChange}
      >
        ${this.label.values.map(
          item => html`
            <md-select-option value=${item.value}>
              <div slot="headline">${item.value}</div>
            </md-select-option>
          `
        )}
      </md-outlined-select>
      <md-outlined-select
        id="labelMax"
        value=${convertToString(this.rule?.value?.max)}
        ?disabled=${!this.editing}
        @change=${this.legacyHandleMaxChange}
      >
        ${this.label.values.map(
          item => html`
            <md-select-option value=${item.value}>
              <div slot="headline">${item.value}</div>
            </md-select-option>
          `
        )}
      </md-outlined-select>
    `;
  }

  private renderMinAndMaxInput() {
    if (!this.hasRange) return;
    return html` <md-outlined-text-field
        id="minInput"
        label="Min"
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
        label="Max"
        class="max"
        type="number"
        aria-label="Max value"
        placeholder="Max value"
        .value=${this.rule?.value?.max?.toString() ?? ''}
        ?disabled=${!this.editing}
        @input=${this.handleMaxChange}
      ></md-outlined-text-field>`;
  }

  private legacyRenderMinAndMaxInput() {
    if (!this.hasRange) return;

    return html`
      <gr-autogrow-textarea
        id="minInput"
        class="min"
        autocomplete="on"
        placeholder="Min value"
        .value=${this.rule?.value?.min?.toString() ?? ''}
        ?disabled=${!this.editing}
        @input=${(e: InputEvent) => {
          const value = (e.target as GrAutogrowTextarea).value ?? '';
          if (
            !this.rule?.value ||
            value === undefined ||
            this.rule.value.min === Number(value)
          )
            return;
          this.rule.value.min = Number(value);

          this.handleValueChange();
        }}
      ></gr-autogrow-textarea>
      <gr-autogrow-textarea
        id="maxInput"
        class="max"
        autocomplete="on"
        placeholder="Max value"
        .value=${this.rule?.value?.max?.toString() ?? ''}
        ?disabled=${!this.editing}
        @input=${(e: InputEvent) => {
          const value = (e.target as GrAutogrowTextarea).value ?? '';
          if (
            !this.rule?.value ||
            value === undefined ||
            this.rule.value.max === Number(value)
          )
            return;
          this.rule.value.max = Number(value);

          this.handleValueChange();
        }}
      ></gr-autogrow-textarea>
    `;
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
    if (!this.rule?.value) {
      this.setDefaultRuleValues();
    }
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
    // Set a new 'original' value to keep track of after the value has been
    // saved.
    this.setOriginalRuleValues();
  }

  private handleEditingChanged(editingOld: boolean) {
    // Ignore when editing gets set initially.
    if (!editingOld) return;
    // Restore original values if no longer editing.
    if (!this.editing) this.handleUndoChange();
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
      if (this.modernLayout) {
        return;
      }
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
    if (this.modernLayout) {
      fire(this, 'access-modified', {});
    }
  }

  private handleUndoChange() {
    if (!this.originalRuleValues || !this.rule?.value) return;
    // gr-permission will take care of removing rules that were added but
    // unsaved. We need to keep the added bit for the filter.
    if (this.rule.value.added) return;
    this.rule.value = {...this.originalRuleValues};
    this.deleted = false;
    delete this.rule.value.deleted;
    delete this.rule.value.modified;
    this.handleRuleChange();
    if (this.modernLayout) fire(this, 'access-modified', {});
  }

  handleValueChange() {
    if (!this.originalRuleValues || !this.rule?.value) return;
    const current = this.rule.value;
    const original = this.originalRuleValues;
    current.modified =
      !this.modernLayout ||
      current.action !== original.action ||
      current.min !== original.min ||
      current.max !== original.max ||
      !!current.force !== !!original.force;
    this.handleRuleChange();
    // Allows overall access page to know a change has been made.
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

  private legacyHandleMinChange(e: Event) {
    const select = e.target as HTMLSelectElement;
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

  private legacyHandleMaxChange(e: Event) {
    const select = e.target as HTMLSelectElement;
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

  private legacyHandleForceChange(e: Event) {
    const select = e.target as HTMLSelectElement;
    const forceValue = String(select.value) === 'true' ? true : false;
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

declare global {
  interface HTMLElementTagNameMap {
    'gr-rule-editor': GrRuleEditor;
  }
  interface HTMLElementEventMap {
    /** Fired when a rule that was previously added was removed. */
    'added-rule-removed': CustomEvent<{}>;
    'rule-changed': ValueChangedEvent<Rule | undefined>;
  }
}
