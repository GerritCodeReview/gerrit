/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '@material/web/switch/switch';
import '../../shared/gr-autocomplete/gr-autocomplete';
import '../../shared/gr-button/gr-button';
import '../../shared/gr-icon/gr-icon';
import '../gr-rule-editor/gr-rule-editor';
import {css, html, LitElement, PropertyValues} from 'lit';
import {
  AccessPermissionId,
  getAccessDocsAnchor,
  PermissionArray,
  PermissionArrayItem,
  toSortedPermissionsArray,
} from '../../../utils/access-util';
import {resolve} from '../../../models/dependency';
import {configModelToken} from '../../../models/config/config-model';
import {subscribe} from '../../lit/subscription-controller';
import {getDocUrl} from '../../../utils/url-util';
import {customElement, property, query, state} from 'lit/decorators.js';
import {
  GitRef,
  GroupInfo,
  LabelNameToLabelTypeInfoMap,
  LabelTypeInfoValues,
  RepoName,
} from '../../../types/common';
import {
  AutocompleteQuery,
  GrAutocomplete,
} from '../../shared/gr-autocomplete/gr-autocomplete';
import {AutocompleteSuggestion} from '../../../utils/autocomplete-util';
import {
  EditablePermissionInfo,
  EditablePermissionRuleInfo,
  EditableRepoAccessGroups,
} from '../gr-repo-access/gr-repo-access-interfaces';
import {getAppContext} from '../../../services/app-context';
import {fire} from '../../../utils/event-util';
import {sharedStyles} from '../../../styles/shared-styles';
import {materialStyles} from '../../../styles/gr-material-styles';
import {grFormStyles} from '../../../styles/gr-form-styles';
import {menuPageStyles} from '../../../styles/gr-menu-page-styles';
import {ifDefined} from 'lit/directives/if-defined.js';
import {when} from 'lit/directives/when.js';
import {
  AutocompleteCommitEvent,
  ValueChangedEvent,
} from '../../../types/events';
import {throwingErrorCallback} from '../../shared/gr-rest-api-interface/gr-rest-apis/gr-rest-api-helper';
import {MdSwitch} from '@material/web/switch/switch';
import {repeat} from 'lit/directives/repeat.js';

const MAX_AUTOCOMPLETE_RESULTS = 20;
const RANGE_NAMES = ['QUERY LIMIT', 'BATCH CHANGES LIMIT'];
type GroupsWithRulesMap = {[ruleId: string]: boolean};
interface ComputedLabelValue {
  value: number;
  text: string;
}
interface ComputedLabel {
  name: string;
  values: ComputedLabelValue[];
}
interface GroupSuggestion {
  name: string;
  value: GroupInfo;
}

@customElement('gr-permission')
export class GrPermission extends LitElement {
  @property({type: String}) repo?: RepoName;

  @property({type: Object}) labels?: LabelNameToLabelTypeInfoMap;

  @property({type: String}) name?: string;

  @property({type: Object})
  permission?: PermissionArrayItem<EditablePermissionInfo>;

  @property({type: Object}) groups?: EditableRepoAccessGroups;

  @property({type: String}) section?: GitRef;

  @property({type: Boolean}) editing = false;

  @state() private label?: ComputedLabel;

  @state() private groupFilter?: string;

  @state() private query: AutocompleteQuery;

  @state() rules?: PermissionArray<EditablePermissionRuleInfo | undefined>;

  @state() groupsWithRules?: GroupsWithRulesMap;

  @state() deleted = false;

  @state() originalExclusiveValue?: boolean;

  // private but used in test
  @state() docsBaseUrl = '';

  @query('#groupAutocomplete') private groupAutocomplete!: GrAutocomplete;

  private readonly restApiService = getAppContext().restApiService;

  private readonly getConfigModel = resolve(this, configModelToken);

  constructor() {
    super();
    this.query = () => this.getGroupSuggestions();
    this.addEventListener('access-saved', () => this.handleAccessSaved());
    subscribe(
      this,
      () => this.getConfigModel().docsBaseUrl$,
      docsBaseUrl => (this.docsBaseUrl = docsBaseUrl)
    );
  }

  override connectedCallback() {
    super.connectedCallback();
    this.setupValues();
  }

  override willUpdate(changedProperties: PropertyValues<GrPermission>): void {
    const oldEditing = changedProperties.get('editing');
    if (oldEditing !== null && oldEditing !== undefined)
      this.handleEditingChanged(oldEditing);
    if (changedProperties.has('permission') || changedProperties.has('labels'))
      this.label = this.computeLabel();
    if (changedProperties.has('permission'))
      this.sortPermission(this.permission);
  }

  static override get styles() {
    return [
      sharedStyles,
      materialStyles,
      grFormStyles,
      menuPageStyles,
      css`
        .header {
          display: flex;
          justify-content: space-between;
        }
        .title a {
          display: inline-block;
          vertical-align: middle;
          text-decoration: none;
        }
        #addRule,
        #removeBtn,
        #deletedContainer,
        .deleted #mainContainer {
          display: none;
        }
        .right {
          display: flex;
          align-items: center;
        }
        .editing #removeBtn,
        .editing #addRule {
          display: block;
        }
        .deleted #deletedContainer {
          display: flex;
          justify-content: space-between;
          padding: var(--spacing-m);
          border: 1px solid var(--border-color);
        }
        #mainContainer {
          display: block;
        }
        .deleted #mainContainer {
          display: none;
        }

        :host {
          --access-surface: var(--background-color-primary);
          --access-divider: var(--border-color);
          --access-control-border: color-mix(
            in srgb,
            var(--access-divider) 72%,
            var(--deemphasized-text-color)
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
          margin: 0;
          padding: 10px 0;
        }
        #permission {
          display: block;
          min-width: 0;
        }
        #permission .header {
          align-items: center;
          flex-wrap: wrap;
          min-height: 34px;
          gap: 6px 8px;
          margin: 0 0 8px;
        }
        #permission .title {
          font-size: 15px;
          font-weight: 600;
          margin: 0;
          flex: 1 1 160px;
          min-width: 0;
          overflow-wrap: anywhere;
        }
        #permission .title a {
          color: var(--deemphasized-text-color);
          margin-inline-start: 6px;
        }
        #permission .right {
          flex: 0 1 auto;
          flex-wrap: wrap;
          gap: 8px;
          font-size: 13px;
          color: var(--deemphasized-text-color);
        }
        .exclusiveControl {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          min-width: 0;
        }
        .exclusiveControl md-switch {
          flex: none;
        }
        #permission .rules {
          min-width: 0;
          background: var(--access-surface);
          border: 1px solid var(--access-divider);
          border-radius: 8px;
        }
        #permission .rules > gr-rule-editor + gr-rule-editor {
          border-top: 1px solid var(--access-divider);
        }
        #permission.editing #removeBtn {
          margin: 0;
        }
        #permission.editing #addRule {
          padding: 4px 8px;
        }
        #permission.editing .rules > gr-rule-editor + #addRule {
          border-top: 1px solid var(--access-divider);
        }
        #groupAutocomplete {
          display: block;
          width: 100%;
          max-width: 360px;
        }
        #permission #deletedContainer {
          border-radius: 8px;
          background: var(--access-subtle);
          align-items: center;
          gap: 12px;
        }
        .deletedPermission {
          display: flex;
          align-items: flex-start;
          gap: 8px;
          min-width: 0;
        }
        .deletedPermission gr-icon {
          --gr-icon-size: 20px;
          color: var(--access-danger);
          flex: none;
        }
        .deletedPermission span {
          min-width: 0;
          overflow-wrap: anywhere;
        }
        @media screen and (width <= 53em) {
          #permission .title {
            flex-basis: auto;
          }
          #permission .right {
            justify-content: flex-end;
            margin-inline-start: auto;
          }
          #permission.editing .title {
            width: auto;
          }
          #permission.editing .right {
            flex: 1 1 max-content;
            width: auto;
            min-width: 0;
            justify-content: space-between;
            margin-inline-start: 0;
          }
          #permission.editing #removeBtn {
            margin-inline-start: auto;
          }
          #groupAutocomplete {
            max-width: none;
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

        .addGroupField {
          display: flex;
          align-items: center;
          gap: 8px;
          min-width: 0;
        }
        .addGroupField > gr-icon {
          --gr-icon-size: 22px;
          color: var(--deemphasized-text-color);
          flex: none;
        }
        .addGroupField #groupAutocomplete {
          flex: 1;
          min-width: 0;
        }

        :host([compact]) #permission .title {
          font-size: 14px;
        }
        :host([compact]) #permission .right {
          flex-basis: auto;
        }
        @media screen and (width <= 53em) {
          :host([compact]) #permission .title {
            flex-basis: 120px;
          }
        }
      `,
    ];
  }

  override render() {
    if (!this.section || !this.permission) return;
    const helpUrl = this.computeHelpUrl();
    return html` <section
      id="permission"
      class="gr-form-styles ${this.computeSectionClass(
        this.editing,
        this.deleted
      )}"
    >
      <div id="mainContainer">
        <div class="header">
          <span class="title"
            >${this.name}
            ${when(
              helpUrl,
              () =>
                html`<a
                  href=${ifDefined(helpUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Permission documentation"
                  ><gr-icon icon="help" title="Help"></gr-icon
                ></a>`
            )}
          </span>
          <div class="right">
            ${when(
              !this.permissionIsOwnerOrGlobal(
                this.permission.id ?? '',
                this.section
              ),
              () => html` <div class="exclusiveControl">
                <md-switch
                  id="exclusiveToggle"
                  aria-label="Exclusive permission"
                  ?selected=${!!this.permission?.value.exclusive}
                  ?disabled=${!this.editing}
                  @change=${this.handleValueChange}
                ></md-switch>
                <span
                  >${this.computeExclusiveLabel(this.permission?.value)}</span
                >
              </div>`
            )}
            <gr-button link id="removeBtn" @click=${this.handleRemovePermission}
              ><span class="buttonContent"
                ><gr-icon icon="delete" aria-hidden="true"></gr-icon
                ><span>Remove</span></span
              ></gr-button
            >
          </div>
        </div>
        <!-- end header -->
        <div class="rules">
          ${repeat(
            this.rules ?? [],
            rule => rule.id,
            (rule, index) => html` <gr-rule-editor
              ?compact=${!this.editing}
              .hasRange=${this.computeHasRange(this.name)}
              .label=${this.label}
              .editing=${this.editing}
              .groupId=${rule.id}
              .groupName=${this.computeGroupName(this.groups, rule.id)}
              .permission=${this.permission!.id as AccessPermissionId}
              .rule=${rule}
              .section=${this.section}
              @rule-changed=${(e: CustomEvent) =>
                this.handleRuleChanged(e, index)}
              @added-rule-removed=${() => this.handleAddedRuleRemoved(index)}
            ></gr-rule-editor>`
          )}
          <div id="addRule">
            <div class="addGroupField">
              <gr-icon icon="group_add" aria-hidden="true"></gr-icon>
              <gr-autocomplete
                id="groupAutocomplete"
                .verticalOffset=${37}
                .showBlueFocusBorder=${true}
                .text=${this.groupFilter ?? ''}
                @text-changed=${(e: ValueChangedEvent) =>
                  (this.groupFilter = e.detail.value)}
                .query=${this.query}
                placeholder="Add group"
                @commit=${this.handleAddRuleItem}
              ></gr-autocomplete>
            </div>
          </div>
          <!-- end addRule -->
        </div>
        <!-- end rules -->
      </div>
      <!-- end mainContainer -->
      <div id="deletedContainer">
        <span class="deletedPermission">
          <gr-icon icon="delete" aria-hidden="true"></gr-icon>
          <span>${this.name} was deleted</span>
        </span>
        <gr-button link id="undoRemoveBtn" @click=${this.handleUndoRemove}
          ><span class="buttonContent"
            ><gr-icon icon="undo" aria-hidden="true"></gr-icon
            ><span>Undo</span></span
          ></gr-button
        >
      </div>
      <!-- end deletedContainer -->
    </section>`;
  }

  setupValues() {
    if (!this.permission) return;
    this.originalExclusiveValue = !!this.permission.value.exclusive;
    this.requestUpdate();
  }

  // private but used in test
  computeHelpUrl(): string | undefined {
    if (!this.permission?.id || !this.docsBaseUrl) return undefined;
    let anchor = getAccessDocsAnchor(this.permission.id);
    if (!anchor && this.section === 'GLOBAL_CAPABILITIES')
      anchor = `capability_${this.permission.id}`;
    if (!anchor) return undefined;
    return getDocUrl(this.docsBaseUrl, `access-control.html#${anchor}`);
  }

  private handleAccessSaved() {
    // Set a new 'original' value to keep track of after the value has been
    // saved.
    this.setupValues();
  }

  private permissionIsOwnerOrGlobal(permissionId: string, section: string) {
    return permissionId === 'owner' || section === 'GLOBAL_CAPABILITIES';
  }

  private handleEditingChanged(editingOld: boolean) {
    // Ignore when editing gets set initially.
    if (!editingOld || !this.permission || !this.rules || this.editing) return;
    // Restore original values if no longer editing.
    this.deleted = false;
    delete this.permission.value.deleted;
    this.groupFilter = '';
    this.rules = this.rules.filter(rule => !rule.value?.added);
    this.handleRulesChanged();
    for (const key of Object.keys(this.permission.value.rules)) {
      if (this.permission.value.rules[key].added)
        delete this.permission.value.rules[key];
    }
    // Restore exclusive bit to original.
    this.permission.value.exclusive = this.originalExclusiveValue;
    fire(this, 'permission-changed', {value: this.permission});
    this.requestUpdate();
  }

  private handleAddedRuleRemoved(index: number) {
    if (!this.rules || !this.permission) return;
    const rule = this.rules[index];
    if (!rule) return;
    delete this.permission.value.rules[rule.id];
    this.rules = this.rules.slice(0, index).concat(this.rules.slice(index + 1));
    this.handleRulesChanged();
    fire(this, 'access-modified', {});
  }

  handleValueChange(e: Event) {
    if (!this.permission) return;
    this.permission.value.exclusive = (e.target as MdSwitch).selected;
    this.permission.value.modified =
      !!this.permission.value.exclusive !== !!this.originalExclusiveValue;
    // Allows overall access page to know a change has been made.
    fire(this, 'access-modified', {});
    this.requestUpdate();
  }

  handleRemovePermission() {
    if (!this.permission) {
      return;
    }
    if (this.permission.value.added) {
      fire(this, 'added-permission-removed', {});
    }
    this.deleted = true;
    this.permission.value.deleted = true;
    fire(this, 'access-modified', {});
  }

  private handleRulesChanged() {
    // Update the groups to exclude in the autocomplete.
    if (this.rules)
      this.groupsWithRules = this.computeGroupsWithRules(this.rules);
  }

  sortPermission(permission?: PermissionArrayItem<EditablePermissionInfo>) {
    this.rules = toSortedPermissionsArray(permission?.value.rules);
    this.handleRulesChanged();
  }

  computeSectionClass(editing: boolean, deleted: boolean) {
    const classes = [];
    if (editing) classes.push('editing');
    if (deleted) classes.push('deleted');
    return classes.join(' ');
  }

  handleUndoRemove() {
    if (!this.permission) return;
    this.deleted = false;
    delete this.permission.value.deleted;
    fire(this, 'access-modified', {});
  }

  computeLabel(): ComputedLabel | undefined {
    const {permission, labels} = this;
    const labelName = permission?.value?.label;
    // It is possible to have a label name that is not included in the
    // 'labels' object. In this case, treat it like anything else.
    if (!labels || !labelName || !labels[labelName]) return undefined;
    return {
      name: labelName,
      values: this.computeLabelValues(labels[labelName].values),
    };
  }

  computeLabelValues(values: LabelTypeInfoValues): ComputedLabelValue[] {
    return Object.keys(values)
      .sort((a, b) => Number(a) - Number(b))
      .map(key => {
        // The value from the server being used to choose which item is
        // selected is in integer form, so this must be converted.
        return {value: Number(key), text: values[key] || ''};
      });
  }

  computeGroupsWithRules(
    rules: PermissionArray<EditablePermissionRuleInfo | undefined>
  ): GroupsWithRulesMap {
    const groups: GroupsWithRulesMap = {};
    for (const rule of rules) groups[rule.id] = true;
    return groups;
  }

  computeGroupName(
    groups: EditableRepoAccessGroups | undefined,
    groupId: GitRef
  ) {
    return groups && groups[groupId] && groups[groupId].name
      ? groups[groupId].name
      : `${groupId} (Group is unavailable)`;
  }

  getGroupSuggestions(): Promise<AutocompleteSuggestion[]> {
    return this.restApiService
      .getSuggestedGroups(
        this.groupFilter || '',
        this.repo,
        MAX_AUTOCOMPLETE_RESULTS,
        throwingErrorCallback
      )
      .then(response => {
        const groups: GroupSuggestion[] = [];
        for (const [name, value] of Object.entries(response ?? {}))
          groups.push({name, value});
        // Does not return groups in which we already have rules for.
        return groups
          .filter(
            group =>
              this.groupsWithRules && !this.groupsWithRules[group.value.id]
          )
          .map(group => {
            return {name: group.name, value: group.value.id};
          });
      });
  }

  /**
   * Handles adding a skeleton item to the list rendered by repeat().
   * gr-rule-editor handles setting the default values.
   */
  async handleAddRuleItem(e: AutocompleteCommitEvent) {
    if (!this.permission || !this.rules) return;
    // The group id is encoded, but have to decode in order for the access
    // API to work as expected.
    const groupId = decodeURIComponent(e.detail.value).replace(/\+/g, ' ');
    if (this.permission.value.rules[groupId]) return;
    this.permission.value.rules[groupId] = {} as EditablePermissionRuleInfo;
    // Purposely don't recompute sorted array so that the newly added rule
    // is the last item of the array.
    this.rules.push({id: groupId as GitRef, value: undefined});
    // Wait for new rule to get value populated via gr-rule-editor, and then
    // add to permission values as well, so that the change gets propagated
    // back to the section. Wait for the Lit update to render the new rule.
    this.requestUpdate();
    await this.updateComplete;
    // Add the new group name to the groups object so the name renders
    // correctly.
    if (this.groups && !this.groups[groupId])
      this.groups[groupId] = {name: this.groupAutocomplete.text};
    // Clear the text of the auto-complete box, so that the user can add the
    // next group.
    this.groupAutocomplete.text = '';
    const value = this.rules.find(rule => rule.id === groupId)?.value;
    if (!value) return;
    value.added = true;
    this.permission.value.rules[groupId] = value;
    fire(this, 'access-modified', {});
    this.requestUpdate();
  }

  computeHasRange(name?: string) {
    return !!name && RANGE_NAMES.includes(name.toUpperCase());
  }

  private computeExclusiveLabel(permission?: EditablePermissionInfo) {
    return permission?.exclusive ? 'Exclusive' : 'Not Exclusive';
  }

  // TODO: Do not use generic `CustomEvent`.
  private handleRuleChanged(e: CustomEvent, index: number) {
    if (!this.rules || !this.permission) return;
    const rule = this.rules[index];
    const value = e.detail.value?.value as
      | EditablePermissionRuleInfo
      | undefined;
    if (!rule || !value) return;
    // Keep the REST payload tree in sync when an editor replaces its value.
    rule.value = value;
    this.permission.value.rules[rule.id] = value;
    this.handleRulesChanged();
    this.requestUpdate();
  }
}

declare global {
  interface HTMLElementEventMap {
    /** Fired when a permission that was previously added was removed. */
    'added-permission-removed': CustomEvent<{}>;
    'permission-changed': ValueChangedEvent<
      PermissionArrayItem<EditablePermissionInfo>
    >;
  }
  interface HTMLElementTagNameMap {
    'gr-permission': GrPermission;
  }
}
