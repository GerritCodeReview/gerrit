/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '@material/web/button/text-button';
import {
  accessSectionLegacyStyles,
  accessSectionStyles,
} from './gr-access-section-styles';
import '../../shared/gr-button/gr-button';
import '../../shared/gr-icon/gr-icon';
import '../gr-permission/gr-permission';
import {
  AccessPermissions,
  PermissionArray,
  PermissionArrayItem,
  toSortedPermissionsArray,
} from '../../../utils/access-util';
import {
  EditablePermissionInfo,
  EditableRepoAccessGroups,
  PermissionAccessSection,
} from '../gr-repo-access/gr-repo-access-interfaces';
import {
  CapabilityInfoMap,
  GitRef,
  LabelNameToLabelTypeInfoMap,
  RepoName,
} from '../../../types/common';
import {fire} from '../../../utils/event-util';
import {fontStyles} from '../../../styles/gr-font-styles';
import {grFormStyles} from '../../../styles/gr-form-styles';
import {sharedStyles} from '../../../styles/shared-styles';
import {html, LitElement, PropertyValues} from 'lit';
import {customElement, property, query, state} from 'lit/decorators.js';
import {ValueChangedEvent} from '../../../types/events';
import {assertIsDefined, queryAndAssert} from '../../../utils/common-util';
import '@material/web/textfield/outlined-text-field';
import {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import {materialStyles} from '../../../styles/gr-material-styles';
import {type MdMenu} from '@material/web/menu/menu';
import {repeat} from 'lit/directives/repeat.js';
import '@material/web/select/outlined-select';
import {MdOutlinedSelect} from '@material/web/select/outlined-select';
import '@material/web/select/select-option';
import {KnownExperimentId} from '../../../services/flags/flags';
import {getAppContext} from '../../../services/app-context';

const GLOBAL_NAME = 'GLOBAL_CAPABILITIES';

// The name that gets automatically input when a new reference is added.
const NEW_NAME = 'refs/heads/*';

const REFS_NAME = 'refs/';

@customElement('gr-access-section')
export class GrAccessSection extends LitElement {
  @query('#permissionSelect') private permissionSelect?: MdOutlinedSelect;

  @property({type: String}) repo?: RepoName;

  @property({type: Object}) capabilities?: CapabilityInfoMap;

  @property({type: Object}) section?: PermissionAccessSection;

  @property({type: Object}) groups?: EditableRepoAccessGroups;

  @property({type: Object}) labels?: LabelNameToLabelTypeInfoMap;

  @property({type: Boolean}) editing = false;

  @property({type: Boolean}) collapsed = false;

  @property({type: Boolean}) canUpload?: boolean;

  @property({type: Array}) ownerOf?: GitRef[];

  // private but used in test
  @state() originalId?: GitRef;

  @state() editingRef = false;

  @state() deleted = false;

  @state() permissions?: PermissionArray<EditablePermissionInfo>;

  @state() private selectedIndex = 0;

  private referenceBeforeEditing?: Pick<PermissionAccessSection, 'id'> &
    Pick<PermissionAccessSection['value'], 'updatedId' | 'modified'>;

  private handlePermissionChanged = (
    e: ValueChangedEvent<PermissionArrayItem<EditablePermissionInfo>>,
    index: number
  ) => {
    this.permissions![index] = e.detail.value;
    this.requestUpdate();
  };

  private get modernLayout() {
    return getAppContext().flagsService.isEnabled(
      KnownExperimentId.ADMIN_MODERN_LAYOUT
    );
  }

  constructor() {
    super();
    this.addEventListener('access-saved', () => this.handleAccessSaved());
    if (this.modernLayout) {
      this.addEventListener('access-modified', () => this.requestUpdate());
    }
  }

  static override get styles() {
    return [
      materialStyles,
      grFormStyles,
      fontStyles,
      sharedStyles,
      accessSectionLegacyStyles,
      accessSectionStyles,
    ];
  }

  override connectedCallback() {
    this.toggleAttribute('modern-layout', this.modernLayout);
    super.connectedCallback();
  }

  override willUpdate(changedProperties: PropertyValues) {
    if (changedProperties.has('section')) {
      if (this.modernLayout) {
        this.updateSection();
      } else {
        this.legacyUpdateSection();
      }
    }
    if (changedProperties.has('editing')) {
      if (this.modernLayout) {
        this.handleEditingChanged(changedProperties.get('editing') as boolean);
      } else {
        this.legacyHandleEditingChanged(
          changedProperties.get('editing') as boolean
        );
      }
    }
  }

  override render() {
    return this.modernLayout
      ? this.renderModernLayout()
      : this.renderLegacyLayout();
  }

  private renderModernLayout() {
    if (!this.section) return;
    const permissions = this.computePermissions();
    const active = Object.values(this.section.value.permissions).filter(
      p => !p.deleted
    );
    const rules = active.reduce(
      (count, p) =>
        count +
        Object.values(p.rules ?? {}).filter(rule => !rule?.deleted).length,
      0
    );
    const collapsed = this.collapsed;
    const summary = `${active.length} permission${
      active.length === 1 ? '' : 's'
    } · ${rules} rule${rules === 1 ? '' : 's'}`;
    return html` <fieldset
      id="section"
      class="gr-form-styles ${this.computeSectionClass()} ${this.editing
        ? ''
        : 'compact'} ${collapsed ? 'collapsed' : ''}"
    >
      <div id="mainContainer">
        <div class="header">
          <div class="name">
            <md-text-button
              class="referenceToggle"
              aria-expanded=${String(!collapsed)}
              aria-controls="sectionContent"
              @click=${() => this.dispatchEvent(new Event('reference-toggle'))}
            >
              <span class="referenceToggleContent">
                <gr-icon
                  .icon=${collapsed ? 'chevron_right' : 'expand_more'}
                  aria-hidden="true"
                ></gr-icon>
                <span class="referenceTitle">
                  <span class="referenceName"
                    ><gr-icon icon="alt_route" aria-hidden="true"></gr-icon
                    ><span>${this.computeSectionName()}</span></span
                  >
                  <span class="referenceSummary">${summary}</span>
                </span>
              </span>
            </md-text-button>
            <gr-button
              id="editBtn"
              link
              class=${this.section.id === GLOBAL_NAME ? 'global' : ''}
              @click=${this.editReference}
              aria-label="Edit reference"
            >
              <gr-icon id="icon" icon="edit" filled small></gr-icon>
            </gr-button>
          </div>
          <md-outlined-text-field
            class="editRefInput showBlueFocusBorder"
            aria-label="Reference"
            .value=${this.section.id ?? ''}
            @input=${this.handleValueChange}
          ></md-outlined-text-field>
          <gr-button
            link
            id="cancelEditBtn"
            aria-label="Cancel editing reference"
            @click=${this.cancelEditReference}
            ><span class="buttonContent"
              ><gr-icon icon="close" aria-hidden="true"></gr-icon
              ><span>Cancel</span></span
            ></gr-button
          >
          <gr-button link id="deleteBtn" @click=${this.handleRemoveReference}
            ><span class="buttonContent"
              ><gr-icon icon="delete" aria-hidden="true"></gr-icon
              ><span>Remove</span></span
            ></gr-button
          >
        </div>
        <!-- end header -->
        <div class="sectionContent" id="sectionContent" ?hidden=${collapsed}>
          ${repeat(
            this.permissions ?? [],
            perm => perm.id,
            (permission, index) => this.renderPermission(permission, index)
          )}
          <div id="addPermission">
            <span class="addPermissionLabel">Add permission</span>
            <md-outlined-select
              id="permissionSelect"
              aria-label="Permission to add"
              menu-positioning="absolute"
              clamp-menu-width
              value=${permissions[this.selectedIndex]?.value.id ??
              permissions[0]?.value.id ??
              ''}
              ?disabled=${!permissions.length}
              @opening=${this.styleMenuOutline}
              @opened=${this.styleMenuOutline}
              @change=${(e: Event) =>
                this.setSelectionIndex((e.target as MdOutlinedSelect).value)}
            >
              ${repeat(
                permissions,
                item => item.value.id,
                item => html` <md-select-option value=${item.value.id}>
                  <div slot="headline">${item.value.name}</div>
                </md-select-option>`
              )}
            </md-outlined-select>
            <gr-button
              link
              id="addBtn"
              ?disabled=${!permissions.length}
              @click=${this.handleAddPermission}
              ><span class="buttonContent"
                ><gr-icon icon="add" aria-hidden="true"></gr-icon
                ><span>Add</span></span
              ></gr-button
            >
          </div>
          <!-- end addPermission -->
        </div>
        <!-- end sectionContent -->
      </div>
      <!-- end mainContainer -->
      <div id="deletedContainer">
        <span>${this.computeSectionName()} was deleted</span>
        <gr-button link id="undoRemoveBtn" @click=${this.handleUndoRemove}
          ><span class="buttonContent"
            ><gr-icon icon="undo" aria-hidden="true"></gr-icon
            ><span>Undo</span></span
          ></gr-button
        >
      </div>
      <!-- end deletedContainer -->
    </fieldset>`;
  }

  private renderLegacyLayout() {
    if (!this.section) return;

    const permissions = this.legacyComputePermissions();
    return html`
      <fieldset
        id="section"
        class="gr-form-styles ${this.legacyComputeSectionClass()}"
      >
        <div id="mainContainer">
          <div class="header">
            <div class="name">
              <h3 class="heading-3">${this.computeSectionName()}</h3>
              <gr-button
                id="editBtn"
                link
                class=${this.section?.id === GLOBAL_NAME ? 'global' : ''}
                @click=${this.legacyEditReference}
              >
                <gr-icon id="icon" icon="edit" filled small></gr-icon>
              </gr-button>
            </div>
            <md-outlined-text-field
              class="editRefInput showBlueFocusBorder"
              .value=${this.section?.id ?? ''}
              @input=${this.legacyHandleValueChange}
            >
            </md-outlined-text-field>
            <gr-button link id="deleteBtn" @click=${this.handleRemoveReference}
              >Remove</gr-button
            >
          </div>
          <!-- end header -->
          <div class="sectionContent">
            ${repeat(
              this.permissions ?? [],
              perm => perm.id,
              (permission, index) =>
                this.legacyRenderPermission(permission, index)
            )}
            <div id="addPermission">
              Add permission:
              <md-outlined-select
                id="permissionSelect"
                value=${permissions[this.selectedIndex]?.value.id ??
                permissions[0]?.value.id ??
                ''}
                @change=${(e: Event) => {
                  const sel = e.target as HTMLSelectElement;
                  this.setSelectionIndex(sel.value);
                }}
              >
                ${repeat(
                  permissions,
                  item => item.value.id,
                  item => html`
                    <md-select-option value=${item.value.id}>
                      <div slot="headline">${item.value.name}</div>
                    </md-select-option>
                  `
                )}
              </md-outlined-select>
              <gr-button
                link
                id="addBtn"
                @click=${this.legacyHandleAddPermission}
                >Add</gr-button
              >
            </div>
            <!-- end addPermission -->
          </div>
          <!-- end sectionContent -->
        </div>
        <!-- end mainContainer -->
        <div id="deletedContainer">
          <span>${this.computeSectionName()} was deleted</span>
          <gr-button link="" id="undoRemoveBtn" @click=${this.handleUndoRemove}
            >Undo</gr-button
          >
        </div>
        <!-- end deletedContainer -->
      </fieldset>
    `;
  }

  private renderPermission(
    permission: PermissionArrayItem<EditablePermissionInfo>,
    index: number
  ) {
    return html`<gr-permission
      ?compact=${!this.editing}
      .name=${this.computePermissionName(permission)}
      .permission=${permission}
      .labels=${this.labels}
      .section=${this.section?.id}
      .editing=${this.editing}
      .groups=${this.groups}
      .repo=${this.repo}
      @added-permission-removed=${() =>
        this.handleAddedPermissionRemoved(index)}
      @permission-changed=${(
        e: ValueChangedEvent<PermissionArrayItem<EditablePermissionInfo>>
      ) => this.handlePermissionChanged(e, index)}
    ></gr-permission>`;
  }

  private legacyRenderPermission(
    permission: PermissionArrayItem<EditablePermissionInfo>,
    index: number
  ) {
    return html`
      <gr-permission
        .name=${this.legacyComputePermissionName(permission)}
        .permission=${permission}
        .labels=${this.labels}
        .section=${this.section?.id}
        .editing=${this.editing}
        .groups=${this.groups}
        .repo=${this.repo}
        @added-permission-removed=${() => {
          this.legacyHandleAddedPermissionRemoved(index);
        }}
        @permission-changed=${(
          e: ValueChangedEvent<PermissionArrayItem<EditablePermissionInfo>>
        ) => {
          this.handlePermissionChanged(e, index);
        }}
      >
      </gr-permission>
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

  updateSection() {
    if (!this.section) return;
    this.permissions = toSortedPermissionsArray(this.section.value.permissions);
    this.originalId = this.section.id;
    this.referenceBeforeEditing = undefined;
  }

  legacyUpdateSection() {
    this.permissions = toSortedPermissionsArray(
      this.section!.value.permissions
    );
    this.originalId = this.section!.id;
  }

  handleAccessSaved() {
    if (this.modernLayout) {
      // Set a new 'original' value to keep track of after the value has been
      // saved.
      if (this.section) this.updateSection();
    } else {
      if (!this.section) return;
      // Set a new 'original' value to keep track of after the value has been
      // saved.
      this.legacyUpdateSection();
    }
  }

  handleValueChange(e?: InputEvent) {
    if (!this.section) return;

    if (e) {
      this.section.id = (e.target as HTMLInputElement).value as GitRef;
      this.requestUpdate();
      fire(this, 'section-changed', {value: this.section});
    }

    this.section.value.updatedId = this.section.id;

    if (!this.section.value.added) {
      this.section.value.modified = this.section.id !== this.originalId;
      // Allows overall access page to know a change has been made.
      // For a new section, this is not fired because new permissions and
      // rules have to be added in order to save, modifying the ref is not
      // enough.
      fire(this, 'access-modified', {});
    }

    this.requestUpdate();
  }

  legacyHandleValueChange(e?: InputEvent) {
    if (e) {
      this.section!.id = (e.target as HTMLInputElement).value as GitRef;
      this.requestUpdate();
      fire(this, 'section-changed', {value: this.section!});
    }

    if (!this.section) {
      return;
    }

    if (!this.section.value.added) {
      this.section.value.modified = this.section.id !== this.originalId;
      this.requestUpdate();
      // Allows overall access page to know a change has been made.
      // For a new section, this is not fired because new permissions and
      // rules have to be added in order to save, modifying the ref is not
      // enough.
      fire(this, 'access-modified', {});
    }
    this.section.value.updatedId = this.section.id;
    this.requestUpdate();
  }

  private handleEditingChanged(editingOld: boolean) {
    // Ignore when editing gets set initially.
    if (!editingOld || !this.section || !this.permissions || this.editing)
      return;
    // Restore original values if no longer editing.
    this.editingRef = false;
    this.referenceBeforeEditing = undefined;
    this.deleted = false;
    delete this.section.value.deleted;
    // Restore section ref.
    this.section.id = this.originalId as GitRef;
    this.requestUpdate();
    fire(this, 'section-changed', {value: this.section});
    // Remove any unsaved but added permissions.
    this.permissions = this.permissions.filter(p => !p.value.added);
    for (const key of Object.keys(this.section.value.permissions)) {
      if (this.section.value.permissions[key].added)
        delete this.section.value.permissions[key];
    }
  }

  private legacyHandleEditingChanged(editingOld: boolean) {
    // Ignore when editing gets set initially.
    if (!editingOld) {
      return;
    }
    if (!this.section || !this.permissions) {
      return;
    }
    // Restore original values if no longer editing.
    if (!this.editing) {
      this.editingRef = false;
      this.deleted = false;
      delete this.section.value.deleted;
      // Restore section ref.
      this.section.id = this.originalId as GitRef;
      this.requestUpdate();
      fire(this, 'section-changed', {value: this.section});
      // Remove any unsaved but added permissions.
      this.permissions = this.permissions.filter(p => !p.value.added);
      for (const key of Object.keys(this.section.value.permissions)) {
        if (this.section.value.permissions[key].added) {
          delete this.section.value.permissions[key];
        }
      }
    }
  }

  computePermissions() {
    const section = this.section;
    if (!section?.value) return [];
    const allPermissions =
      section.id === GLOBAL_NAME
        ? toSortedPermissionsArray(this.capabilities)
        : this.computeLabelOptions().concat(
            toSortedPermissionsArray(AccessPermissions)
          );
    return allPermissions.filter(
      permission => !section.value.permissions[permission.id]
    );
  }

  legacyComputePermissions() {
    let allPermissions;
    const section = this.section;
    if (!section || !section.value) {
      return [];
    }
    if (section.id === GLOBAL_NAME) {
      allPermissions = toSortedPermissionsArray(this.capabilities);
    } else {
      const labelOptions = this.legacyComputeLabelOptions();
      allPermissions = labelOptions.concat(
        toSortedPermissionsArray(AccessPermissions)
      );
    }
    return allPermissions.filter(
      permission => !section.value.permissions[permission.id]
    );
  }

  private handleAddedPermissionRemoved(index: number) {
    if (!this.permissions) return;
    delete this.section?.value.permissions[this.permissions[index].id];
    this.permissions = this.permissions
      .slice(0, index)
      .concat(this.permissions.slice(index + 1));
    fire(this, 'access-modified', {});
  }

  private legacyHandleAddedPermissionRemoved(index: number) {
    if (!this.permissions) {
      return;
    }
    delete this.section?.value.permissions[this.permissions[index].id];
    this.permissions = this.permissions
      .slice(0, index)
      .concat(this.permissions.slice(index + 1, this.permissions.length));
  }

  computeLabelOptions() {
    const options = [];
    for (const labelName of Object.keys(this.labels ?? {})) {
      options.push({
        id: 'label-' + labelName,
        value: {name: `Label ${labelName}`, id: 'label-' + labelName},
      });
      options.push({
        id: 'labelAs-' + labelName,
        value: {
          name: `Label ${labelName} (On Behalf Of)`,
          id: 'labelAs-' + labelName,
        },
      });
      options.push({
        id: 'removeLabel-' + labelName,
        value: {
          name: `Remove Label ${labelName}`,
          id: 'removeLabel-' + labelName,
        },
      });
    }
    return options;
  }

  legacyComputeLabelOptions() {
    const labelOptions = [];
    if (!this.labels) {
      return [];
    }
    for (const labelName of Object.keys(this.labels)) {
      labelOptions.push({
        id: 'label-' + labelName,
        value: {
          name: `Label ${labelName}`,
          id: 'label-' + labelName,
        },
      });
      labelOptions.push({
        id: 'labelAs-' + labelName,
        value: {
          name: `Label ${labelName} (On Behalf Of)`,
          id: 'labelAs-' + labelName,
        },
      });
      labelOptions.push({
        id: 'removeLabel-' + labelName,
        value: {
          name: `Remove Label ${labelName}`,
          id: 'removeLabel-' + labelName,
        },
      });
    }
    return labelOptions;
  }

  computePermissionName(
    permission: PermissionArrayItem<EditablePermissionInfo>
  ): string | undefined {
    if (this.section?.id === GLOBAL_NAME)
      return this.capabilities?.[permission.id]?.name;
    if (AccessPermissions[permission.id])
      return AccessPermissions[permission.id]?.name;
    if (!permission.value.label) return undefined;
    if (permission.id.startsWith('labelAs-'))
      return `Label ${permission.value.label} (On Behalf Of)`;
    if (permission.id.startsWith('removeLabel-'))
      return `Remove Label ${permission.value.label}`;
    return `Label ${permission.value.label}`;
  }

  legacyComputePermissionName(
    permission: PermissionArrayItem<EditablePermissionInfo>
  ): string | undefined {
    if (this.section?.id === GLOBAL_NAME) {
      return this.capabilities?.[permission.id]?.name;
    } else if (AccessPermissions[permission.id]) {
      return AccessPermissions[permission.id]?.name;
    } else if (permission.value.label) {
      if (permission.id.startsWith('labelAs-')) {
        return `Label ${permission.value.label} (On Behalf Of)`;
      } else if (permission.id.startsWith('removeLabel-')) {
        return `Remove Label ${permission.value.label}`;
      } else {
        return `Label ${permission.value.label}`;
      }
    }
    return undefined;
  }

  computeSectionName() {
    let name = this.section?.id;
    // When a new section is created, it doesn't yet have a ref. Set into
    // edit mode so that the user can input one.
    if (!name) {
      this.editingRef = true;
      // Needed for the title value. This is the same default as GWT.
      name = NEW_NAME as GitRef;
      // Needed for the input field value.
      this.section!.id = name;
      if (this.modernLayout) {
        this.rememberReferenceName();
      }
      fire(this, 'section-changed', {value: this.section!});
      this.requestUpdate();
    }
    if (this.modernLayout) {
      if (name === GLOBAL_NAME) return 'Global Capabilities';
      if (name.startsWith(REFS_NAME)) return `Reference: ${name}`;
    } else {
      if (name === GLOBAL_NAME) {
        return 'Global Capabilities';
      } else if (name.startsWith(REFS_NAME)) {
        return `Reference: ${name}`;
      }
    }
    return name;
  }

  private handleRemoveReference() {
    if (!this.section) return;
    if (this.section.value.added) {
      fire(this, 'added-section-removed', {});
    }
    this.deleted = true;
    this.section.value.deleted = true;
    fire(this, 'access-modified', {});
  }

  private handleUndoRemove() {
    if (!this.section) return;
    this.deleted = false;
    delete this.section.value.deleted;
    this.requestUpdate();
    if (this.modernLayout) {
      fire(this, 'access-modified', {});
    }
  }

  editRefInput() {
    return queryAndAssert<MdOutlinedTextField>(
      this,
      'md-outlined-text-field.editRefInput'
    );
  }

  editReference() {
    if (this.collapsed) this.dispatchEvent(new Event('reference-toggle'));
    this.rememberReferenceName();
    this.editingRef = true;
    void this.updateComplete.then(() => this.editRefInput().focus());
  }

  legacyEditReference() {
    this.editingRef = true;
    this.editRefInput().focus();
  }

  private rememberReferenceName() {
    if (!this.section || this.referenceBeforeEditing) return;
    this.referenceBeforeEditing = {
      id: this.section.id,
      updatedId: this.section.value.updatedId,
      modified: this.section.value.modified,
    };
  }

  private cancelEditReference() {
    if (!this.section || !this.referenceBeforeEditing) return;
    const {id, updatedId, modified} = this.referenceBeforeEditing;
    this.section.id = id;
    if (updatedId === undefined) {
      delete this.section.value.updatedId;
    } else {
      this.section.value.updatedId = updatedId;
    }
    if (modified === undefined) {
      delete this.section.value.modified;
    } else {
      this.section.value.modified = modified;
    }
    this.referenceBeforeEditing = undefined;
    this.editingRef = false;
    this.requestUpdate();
    fire(this, 'section-changed', {value: this.section});
    fire(this, 'access-modified', {});
    void this.updateComplete.then(() =>
      this.renderRoot.querySelector<HTMLElement>('#editBtn')?.focus()
    );
  }

  private isEditEnabled() {
    return (
      this.canUpload ||
      (this.ownerOf && this.ownerOf.indexOf(this.section!.id) >= 0)
    );
  }

  computeSectionClass() {
    const classes = [];
    if (this.editing && this.section && this.isEditEnabled())
      classes.push('editing');
    if (this.editingRef) classes.push('editingRef');
    if (this.deleted) classes.push('deleted');
    return classes.join(' ');
  }

  legacyComputeSectionClass() {
    const classList = [];
    if (this.editing && this.section && this.isEditEnabled()) {
      classList.push('editing');
    }
    if (this.editingRef) {
      classList.push('editingRef');
    }
    if (this.deleted) {
      classList.push('deleted');
    }
    return classList.join(' ');
  }

  handleAddPermission() {
    assertIsDefined(this.permissionSelect, 'permissionSelect');
    if (!this.section || !this.permissions) return;
    const value = (this.permissionSelect.value ||
      this.permissionSelect.getAttribute('value')) as GitRef;
    if (!value || this.section.value.permissions[value]) return;
    this.setSelectionIndex(value);
    const permission: PermissionArrayItem<EditablePermissionInfo> = {
      id: value,
      value: {rules: {}, added: true},
    };
    // This is needed to update the 'label' property of the
    // 'label-<label-name>' permission.
    //
    // The value from the add permission dropdown will either be
    // label-<label-name> or labelAs-<labelName>.
    // But, the format of the API response is as such:
    // "permissions": {
    //  "label-Code-Review": {
    //    "label": "Code-Review",
    //    "rules": {...}
    //    }
    //  }
    // }
    // When we add a new item, we have to push the new permission in the same
    // format as the ones that have been returned by the API.
    if (value.startsWith('label') || value.startsWith('removeLabel')) {
      permission.value.label = value
        .replace('label-', '')
        .replace('labelAs-', '')
        .replace('removeLabel-', '');
    }
    // Add to the end of the array (used in dom-repeat) and also to the
    // section object that is two way bound with its parent element.
    this.permissions.push(permission);
    this.section.value.permissions[permission.id] = permission.value;
    this.requestUpdate();
    fire(this, 'section-changed', {value: this.section});
  }

  legacyHandleAddPermission() {
    assertIsDefined(this.permissionSelect, 'permissionSelect');
    const value = this.permissionSelect.getAttribute('value') as GitRef;
    this.setSelectionIndex(value);

    const permission: PermissionArrayItem<EditablePermissionInfo> = {
      id: value,
      value: {rules: {}, added: true},
    };

    // This is needed to update the 'label' property of the
    // 'label-<label-name>' permission.
    //
    // The value from the add permission dropdown will either be
    // label-<label-name> or labelAs-<labelName>.
    // But, the format of the API response is as such:
    // "permissions": {
    //  "label-Code-Review": {
    //    "label": "Code-Review",
    //    "rules": {...}
    //    }
    //  }
    // }
    // When we add a new item, we have to push the new permission in the same
    // format as the ones that have been returned by the API.
    if (value.startsWith('label') || value.startsWith('removeLabel')) {
      permission.value.label = value
        .replace('label-', '')
        .replace('labelAs-', '')
        .replace('removeLabel-', '');
    }
    // Add to the end of the array (used in dom-repeat) and also to the
    // section object that is two way bound with its parent element.
    this.permissions!.push(permission);
    this.section!.value.permissions[permission.id] = permission.value;
    this.requestUpdate();
    fire(this, 'section-changed', {value: this.section!});
  }

  private setSelectionIndex(value: string) {
    if (this.modernLayout) {
      const options = this.computePermissions();
      this.selectedIndex = Math.max(
        0,
        options.findIndex(p => p.value.id === value)
      );
    } else {
      const currentIndex = this.legacyComputePermissions().findIndex(
        p => p.value.id === value
      );
      const nextIndex = currentIndex % this.legacyComputePermissions().length;
      this.selectedIndex = nextIndex;
    }
  }
}

declare global {
  interface HTMLElementEventMap {
    /** Fired when the section has been modified or removed. */
    'access-modified': CustomEvent<{}>;
    /** Fired when a section that was previously added was removed. */
    'added-section-removed': CustomEvent<{}>;
    'section-changed': ValueChangedEvent<PermissionAccessSection>;
  }
  interface HTMLElementTagNameMap {
    'gr-access-section': GrAccessSection;
  }
}
