/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {permissionLegacyStyles, permissionStyles} from './gr-permission-styles';
import '@material/web/switch/switch';
import {MdSwitch} from '@material/web/switch/switch';
import '../../shared/gr-autocomplete/gr-autocomplete';
import {
  AutocompleteQuery,
  GrAutocomplete,
} from '../../shared/gr-autocomplete/gr-autocomplete';
import '../../shared/gr-button/gr-button';
import '../../shared/gr-icon/gr-icon';
import '../gr-rule-editor/gr-rule-editor';
import {html, LitElement, PropertyValues} from 'lit';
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
import {repeat} from 'lit/directives/repeat.js';
import {KnownExperimentId} from '../../../services/flags/flags';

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

  private get modernLayout() {
    return getAppContext().flagsService.isEnabled(
      KnownExperimentId.ADMIN_MODERN_LAYOUT
    );
  }

  constructor() {
    super();
    if (this.modernLayout) {
      this.query = () => this.getGroupSuggestions();
    } else {
      this.query = () => this.legacyGetGroupSuggestions();
    }
    this.addEventListener('access-saved', () => this.handleAccessSaved());
    subscribe(
      this,
      () => this.getConfigModel().docsBaseUrl$,
      docsBaseUrl => (this.docsBaseUrl = docsBaseUrl)
    );
  }

  static override get styles() {
    return [
      sharedStyles,
      materialStyles,
      grFormStyles,
      menuPageStyles,
      permissionLegacyStyles,
      permissionStyles,
    ];
  }

  override connectedCallback() {
    this.toggleAttribute('modern-layout', this.modernLayout);
    super.connectedCallback();
    this.setupValues();
  }

  override willUpdate(changedProperties: PropertyValues<GrPermission>) {
    const oldEditing = changedProperties.get('editing');
    if (oldEditing !== null && oldEditing !== undefined) {
      if (this.modernLayout) {
        this.handleEditingChanged(oldEditing);
      } else {
        this.legacyHandleEditingChanged(oldEditing);
      }
    }
    if (
      changedProperties.has('permission') ||
      changedProperties.has('labels')
    ) {
      if (this.modernLayout) {
        this.label = this.computeLabel();
      } else {
        this.label = this.legacyComputeLabel();
      }
    }
    if (changedProperties.has('permission'))
      this.sortPermission(this.permission);
  }

  override render() {
    return this.modernLayout
      ? this.renderModernLayout()
      : this.renderLegacyLayout();
  }

  private renderModernLayout() {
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

  private renderLegacyLayout() {
    if (!this.section || !this.permission) {
      return;
    }
    const helpUrl = this.computeHelpUrl();
    return html`
      <section
        id="permission"
        class="gr-form-styles ${this.legacyComputeSectionClass(
          this.editing,
          this.deleted
        )}"
      >
        <div id="mainContainer">
          <div class="header">
            <span class="title">
              ${this.name}
              ${when(
                helpUrl,
                () => html`
                  <a
                    href=${ifDefined(helpUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <gr-icon icon="help" title="Help"></gr-icon>
                  </a>
                `
              )}
            </span>
            <div class="right">
              ${when(
                !this.permissionIsOwnerOrGlobal(
                  this.permission.id ?? '',
                  this.section
                ),
                () => html`
                  <md-switch
                    id="exclusiveToggle"
                    ?selected=${!!this.permission?.value.exclusive}
                    ?disabled=${!this.editing}
                    @change=${this.handleValueChange}
                  ></md-switch
                  >${this.computeExclusiveLabel(this.permission?.value)}
                `
              )}
              <gr-button
                link=""
                id="removeBtn"
                @click=${this.handleRemovePermission}
                >Remove</gr-button
              >
            </div>
          </div>
          <!-- end header -->
          <div class="rules">
            ${repeat(
              this.rules ?? [],
              rule => rule.id,
              (rule, index) => html`
                <gr-rule-editor
                  .hasRange=${this.computeHasRange(this.name)}
                  .label=${this.label}
                  .editing=${this.editing}
                  .groupId=${rule.id}
                  .groupName=${this.computeGroupName(this.groups, rule.id)}
                  .permission=${this.permission!.id as AccessPermissionId}
                  .rule=${rule}
                  .section=${this.section}
                  @rule-changed=${(e: CustomEvent) =>
                    this.legacyHandleRuleChanged(e, index)}
                  @added-rule-removed=${(_: Event) =>
                    this.legacyHandleAddedRuleRemoved(index)}
                ></gr-rule-editor>
              `
            )}
            <div id="addRule">
              <gr-autocomplete
                id="groupAutocomplete"
                .text=${this.groupFilter ?? ''}
                @text-changed=${(e: ValueChangedEvent) =>
                  (this.groupFilter = e.detail.value)}
                .query=${this.query}
                placeholder="Add group"
                @commit=${this.legacyHandleAddRuleItem}
              >
              </gr-autocomplete>
            </div>
            <!-- end addRule -->
          </div>
          <!-- end rules -->
        </div>
        <!-- end mainContainer -->
        <div id="deletedContainer">
          <span>${this.name} was deleted</span>
          <gr-button link="" id="undoRemoveBtn" @click=${this.handleUndoRemove}
            >Undo</gr-button
          >
        </div>
        <!-- end deletedContainer -->
      </section>
    `;
  }

  setupValues() {
    if (!this.permission) return;
    this.originalExclusiveValue = !!this.permission.value.exclusive;
    this.requestUpdate();
  }

  computeHelpUrl(): string | undefined {
    if (this.modernLayout) {
      if (!this.permission?.id || !this.docsBaseUrl) return undefined;
    } else {
      if (!this.permission || !this.permission.id || !this.docsBaseUrl) {
        return undefined;
      }
    }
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

  private legacyHandleEditingChanged(editingOld: boolean) {
    // Ignore when editing gets set initially.
    if (!editingOld) {
      return;
    }
    if (!this.permission || !this.rules) {
      return;
    }

    // Restore original values if no longer editing.
    if (!this.editing) {
      this.deleted = false;
      delete this.permission.value.deleted;
      this.groupFilter = '';
      this.rules = this.rules.filter(rule => !rule.value!.added);
      this.handleRulesChanged();
      for (const key of Object.keys(this.permission.value.rules)) {
        if (this.permission.value.rules[key].added) {
          delete this.permission.value.rules[key];
        }
      }

      // Restore exclusive bit to original.
      this.permission.value.exclusive = this.originalExclusiveValue;
      fire(this, 'permission-changed', {value: this.permission});
      this.requestUpdate();
    }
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

  private legacyHandleAddedRuleRemoved(index: number) {
    if (!this.rules) {
      return;
    }
    this.rules = this.rules
      .slice(0, index)
      .concat(this.rules.slice(index + 1, this.rules.length));
    this.handleRulesChanged();
  }

  handleValueChange(e: Event) {
    if (!this.permission) return;
    if (this.modernLayout) {
      this.permission.value.exclusive = (e.target as MdSwitch).selected;
      this.permission.value.modified =
        !!this.permission.value.exclusive !== !!this.originalExclusiveValue;
    } else {
      this.permission.value.modified = true;
      this.permission.value.exclusive = (e.target as MdSwitch).selected;
    }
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
    if (this.modernLayout) {
      // Update the groups to exclude in the autocomplete.
      if (this.rules)
        this.groupsWithRules = this.computeGroupsWithRules(this.rules);
    } else {
      if (!this.rules) {
        return;
      }
      // Update the groups to exclude in the autocomplete.
      this.groupsWithRules = this.computeGroupsWithRules(this.rules);
    }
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

  legacyComputeSectionClass(editing: boolean, deleted: boolean) {
    const classList = [];
    if (editing) {
      classList.push('editing');
    }
    if (deleted) {
      classList.push('deleted');
    }
    return classList.join(' ');
  }

  handleUndoRemove() {
    if (!this.permission) return;
    this.deleted = false;
    delete this.permission.value.deleted;
    if (this.modernLayout) {
      fire(this, 'access-modified', {});
    }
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

  legacyComputeLabel(): ComputedLabel | undefined {
    const {permission, labels} = this;
    if (
      !labels ||
      !permission ||
      !permission.value ||
      !permission.value.label
    ) {
      return;
    }

    const labelName = permission.value.label;

    // It is possible to have a label name that is not included in the
    // 'labels' object. In this case, treat it like anything else.
    if (!labels[labelName]) {
      return;
    }
    return {
      name: labelName,
      values: this.legacyComputeLabelValues(labels[labelName].values),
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

  legacyComputeLabelValues(values: LabelTypeInfoValues): ComputedLabelValue[] {
    const valuesArr: ComputedLabelValue[] = [];
    const keys = Object.keys(values).sort((a, b) => Number(a) - Number(b));

    for (const key of keys) {
      let text = values[key];
      if (!text) {
        text = '';
      }
      // The value from the server being used to choose which item is
      // selected is in integer form, so this must be converted.
      valuesArr.push({value: Number(key), text});
    }
    return valuesArr;
  }

  computeGroupsWithRules(
    rules: PermissionArray<EditablePermissionRuleInfo | undefined>
  ): GroupsWithRulesMap {
    const groups: GroupsWithRulesMap = {};
    if (this.modernLayout) {
      for (const rule of rules) groups[rule.id] = true;
    } else {
      for (const rule of rules) {
        groups[rule.id] = true;
      }
    }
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

  legacyGetGroupSuggestions(): Promise<AutocompleteSuggestion[]> {
    return this.restApiService
      .getSuggestedGroups(
        this.groupFilter || '',
        this.repo,
        MAX_AUTOCOMPLETE_RESULTS,
        throwingErrorCallback
      )
      .then(response => {
        const groups: GroupSuggestion[] = [];
        for (const [name, value] of Object.entries(response ?? {})) {
          groups.push({name, value});
        }
        // Does not return groups in which we already have rules for.
        return groups
          .filter(
            group =>
              this.groupsWithRules && !this.groupsWithRules[group.value.id]
          )
          .map((group: GroupSuggestion) => {
            const autocompleteSuggestion: AutocompleteSuggestion = {
              name: group.name,
              value: group.value.id,
            };
            return autocompleteSuggestion;
          });
      });
  }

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

  /**
   * Handles adding a skeleton item to the dom-repeat.
   * gr-rule-editor handles setting the default values.
   */
  async legacyHandleAddRuleItem(e: AutocompleteCommitEvent) {
    if (!this.permission || !this.rules) {
      return;
    }

    // The group id is encoded, but have to decode in order for the access
    // API to work as expected.
    const groupId = decodeURIComponent(e.detail.value).replace(/\+/g, ' ');
    this.permission.value.rules[groupId] = {} as EditablePermissionRuleInfo;

    // Purposely don't recompute sorted array so that the newly added rule
    // is the last item of the array.
    this.rules.push({
      id: groupId as GitRef,
      value: undefined,
    });
    // Wait for new rule to get value populated via gr-rule-editor, and then
    // add to permission values as well, so that the change gets propagated
    // back to the section. Since the rule is inside a dom-repeat, a flush
    // is needed.
    this.requestUpdate();
    await this.updateComplete;

    // Add the new group name to the groups object so the name renders
    // correctly.
    if (this.groups && !this.groups[groupId]) {
      this.groups[groupId] = {name: this.groupAutocomplete.text};
    }

    // Clear the text of the auto-complete box, so that the user can add the
    // next group.
    this.groupAutocomplete.text = '';

    const value = this.rules[this.rules.length - 1].value;
    value!.added = true;
    this.permission.value.rules[groupId] = value!;
    fire(this, 'access-modified', {});
    this.requestUpdate();
  }

  computeHasRange(name?: string) {
    if (this.modernLayout) {
      return !!name && RANGE_NAMES.includes(name.toUpperCase());
    } else {
      if (!name) {
        return false;
      }
      return RANGE_NAMES.includes(name.toUpperCase());
    }
  }

  private computeExclusiveLabel(permission?: EditablePermissionInfo) {
    return permission?.exclusive ? 'Exclusive' : 'Not Exclusive';
  }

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

  // TODO: Do not use generic `CustomEvent`.
  // There is something fishy going on here though.
  // `e.detail.value` is of type `Rule`, but `splice()` expects a `number`.
  // Did not look closer, but this seems to be broken. Should `e.detail.value`
  // be replaced by `1` maybe??
  private legacyHandleRuleChanged(e: CustomEvent, index: number) {
    this.rules!.splice(index, e.detail.value);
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
