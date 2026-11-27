/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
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
import {css, html, LitElement, PropertyValues} from 'lit';
import {customElement, property, query, state} from 'lit/decorators.js';
import {ValueChangedEvent} from '../../../types/events';
import {assertIsDefined, queryAndAssert} from '../../../utils/common-util';
import {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import '@material/web/textfield/outlined-text-field';
import {materialStyles} from '../../../styles/gr-material-styles';
import {repeat} from 'lit/directives/repeat.js';
import '@material/web/select/outlined-select';
import '@material/web/select/select-option';
import {MdOutlinedSelect} from '@material/web/select/outlined-select';
import type {MdMenu} from '@material/web/menu/menu';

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

  // private but used in test
  @state() editingRef = false;

  // private but used in test
  @state() deleted = false;

  // private but used in test
  @state() permissions?: PermissionArray<EditablePermissionInfo>;

  @state() private selectedIndex = 0;

  constructor() {
    super();
    this.addEventListener('access-saved', () => this.handleAccessSaved());
    this.addEventListener('access-modified', () => this.requestUpdate());
  }

  override disconnectedCallback() {
    this.removePermissionMenuListeners();
    super.disconnectedCallback();
  }

  private get permissionMenu() {
    return this.permissionSelect?.shadowRoot?.querySelector<MdMenu>(
      'md-menu[part="menu"]'
    );
  }

  private handlePermissionMenuOpening() {
    // The menu host uses display: contents. Style the actual popup surface
    // rather than adding an outline to the invisible host.
    const root = this.permissionMenu?.shadowRoot;
    root
      ?.querySelector<HTMLElement>('.menu')
      ?.style.setProperty(
        'outline',
        '1px solid var(--permission-menu-outline-color)'
      );
    root
      ?.querySelector<HTMLElement>('.items')
      ?.style.setProperty('overscroll-behavior-y', 'contain');
  }

  private handlePermissionMenuOpened() {
    this.revealPermissionMenuOption();
    window.addEventListener('scroll', this.handlePermissionMenuOutside, true);
    window.addEventListener('wheel', this.handlePermissionMenuOutside, {
      capture: true,
      passive: true,
    });
    window.addEventListener(
      'pointerdown',
      this.handlePermissionMenuOutside,
      true
    );
  }

  private revealPermissionMenuOption() {
    const select = this.permissionSelect;
    const items =
      this.permissionMenu?.shadowRoot?.querySelector<HTMLElement>('.items');
    if (!select || !items?.clientHeight) return;

    // Keep keyboard navigation (Home/End) intact; otherwise reveal the
    // selected option. Scroll only the popup, never the surrounding page.
    const option =
      select.options.find(option => option.matches(':focus-within')) ??
      select.selectedOptions[0];
    if (!option) return;

    const viewport = items.getBoundingClientRect();
    const bounds = option.getBoundingClientRect();
    const padding = 4;
    if (bounds.top < viewport.top + padding) {
      items.scrollTop += bounds.top - viewport.top - padding;
    } else if (bounds.bottom > viewport.bottom - padding) {
      items.scrollTop += bounds.bottom - viewport.bottom + padding;
    }
  }

  private removePermissionMenuListeners() {
    window.removeEventListener(
      'scroll',
      this.handlePermissionMenuOutside,
      true
    );
    window.removeEventListener('wheel', this.handlePermissionMenuOutside, true);
    window.removeEventListener(
      'pointerdown',
      this.handlePermissionMenuOutside,
      true
    );
  }

  private handlePermissionMenuClosed() {
    this.removePermissionMenuListeners();
    const menu = this.permissionMenu;
    if (menu) menu.skipRestoreFocus = false;
  }

  private handlePermissionMenuOutside = (event: Event) => {
    // Interactions with the select, its options and its scrollbar are internal.
    if (
      this.permissionSelect &&
      event.composedPath().includes(this.permissionSelect)
    ) {
      return;
    }
    this.removePermissionMenuListeners();
    const menu = this.permissionMenu;
    if (!menu) return;
    // Do not return focus to the field and undo an intentional page scroll.
    menu.skipRestoreFocus = true;
    menu.close();
  };

  static override get styles() {
    return [
      materialStyles,
      grFormStyles,
      fontStyles,
      sharedStyles,
      css`
        .name {
          display: flex;
          align-items: center;
        }
        .header,
        #deletedContainer {
          display: flex;
          justify-content: space-between;
        }
        #editBtn,
        .editing #editBtn.global,
        #deletedContainer,
        .deleted #mainContainer,
        #addPermission,
        #deleteBtn,
        .editingRef .name,
        .editRefInput {
          display: none;
        }
        .editing #editBtn,
        .editingRef .editRefInput,
        .deleted #deletedContainer {
          display: flex;
        }
        .editing #deleteBtn {
          display: block;
        }
        #mainContainer {
          display: block;
        }
        .deleted #mainContainer {
          display: none;
        }
        #editBtn.global {
          display: none;
        }
        .editingRef .name {
          display: none;
        }
        #undoRemoveBtn {
          flex-shrink: 0;
        }
        #section:not(.editing) #addPermission {
          display: none;
        }
        #section #addBtn[disabled] {
          opacity: 0.55;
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
          --access-field-height: 44px;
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
          --md-outlined-text-field-input-text-size: 13px;
          --md-outlined-field-top-space: 12px;
          --md-outlined-field-bottom-space: 12px;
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
        /* Text inputs use a flat surface and a more visible outline. */
        md-outlined-text-field {
          --md-outlined-text-field-outline-color: var(--access-control-border);
          border-radius: 8px;
          box-shadow: none;
        }
        md-outlined-text-field[disabled] {
          background-color: var(
            --background-color-secondary,
            var(--access-surface)
          );
        }
        gr-button {
          flex-shrink: 0;
          --gr-button-padding: 8px 12px;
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
          min-height: 36px;
        }

        :host {
          margin: 0;
        }
        #section {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
          min-width: 0;
          width: 100%;
          background: var(--access-surface);
          border: 1px solid var(--access-divider);
          border-radius: var(--access-radius, 12px);
          box-shadow: var(--access-shadow, none);
        }
        #section #mainContainer {
          min-width: 0;
        }
        #section .header,
        #section #deletedContainer {
          background: var(--access-subtle);
          border-radius: 11px 11px 0 0;
          border-bottom: 1px solid var(--access-divider);
          min-width: 0;
          gap: 12px;
          padding: 16px 20px;
          align-items: center;
          flex-wrap: wrap;
        }
        #section #deletedContainer {
          border: none;
          border-radius: 11px;
        }
        #section .name {
          flex: 1;
          gap: 8px;
          min-width: 0;
        }
        #section .name .referenceName {
          font-size: 18px;
          line-height: 26px;
          font-weight: 600;
          margin: 0;
          overflow-wrap: anywhere;
        }
        #section .editRefInput {
          flex: 1 1 240px;
          width: 100%;
        }
        #section .sectionContent {
          display: block;
          padding: 0 20px;
          min-width: 0;
        }
        #section gr-permission + gr-permission {
          border-top: 1px solid var(--access-divider);
        }
        #section.editing #addPermission {
          display: grid;
          grid-template-columns: minmax(0, 420px) max-content;
          align-items: center;
          gap: 10px;
          padding: 16px 0;
          border-top: 1px solid var(--access-divider);
        }
        #section #addPermission .addPermissionLabel {
          grid-column: 1 / -1;
          font-weight: 500;
        }
        #section #permissionSelect {
          width: 100%;
        }
        #permissionSelect::part(menu) {
          --permission-menu-outline-color: color-mix(
            in srgb,
            var(--access-control-border) 55%,
            var(--deemphasized-text-color)
          );
          --md-menu-container-color: var(--access-surface);
          --md-menu-container-shape: 8px;
          --md-menu-container-elevation: 3;
          --md-menu-item-one-line-container-height: 44px;
          max-height: min(360px, 50dvh);
        }
        #section #addBtn {
          border: 1px solid var(--access-divider);
          border-radius: 8px;
        }
        @media screen and (width <= 53em) {
          #section .header,
          #section #deletedContainer {
            padding: 14px;
          }
          #section .sectionContent {
            padding: 0 14px;
          }
          #section .name .referenceName {
            font-size: 16px;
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

        #section .name .referenceName {
          display: flex;
          align-items: center;
          gap: 8px;
          min-width: 0;
        }
        #section .name .referenceName gr-icon {
          --gr-icon-size: 22px;
          color: var(--deemphasized-text-color);
          flex: none;
        }
        #section .name .referenceName span {
          min-width: 0;
          overflow-wrap: anywhere;
        }
        #section .name #editBtn {
          flex: none;
        }

        :host([hidden]),
        #section .sectionContent[hidden] {
          display: none !important;
        }
        #section .referenceToggle {
          display: flex;
          align-items: center;
          gap: 8px;
          flex: 1 1 0;
          min-width: 0;
          color: inherit;
          background: transparent;
          border: 0;
          padding: 0;
          text-align: start;
          font: inherit;
          cursor: pointer;
        }
        #section .referenceToggle:focus-visible {
          outline: 2px solid var(--primary-text-color);
          outline-offset: 3px;
          border-radius: 4px;
        }
        #section .referenceToggle > gr-icon {
          --gr-icon-size: 20px;
          flex: none;
        }
        #section .referenceTitle {
          min-width: 0;
        }
        #section .referenceSummary {
          display: block;
          margin-top: 2px;
          color: var(--deemphasized-text-color);
          font-size: 12px;
          font-weight: 400;
          line-height: 18px;
        }
        #section.editingRef .name {
          display: flex;
          flex: 1 1 100%;
        }
        #section.editingRef #editBtn {
          display: none;
        }
        #section.collapsed .header {
          border-bottom: none;
          border-radius: 11px;
        }
        #section.compact .header {
          padding: 9px 14px;
          gap: 8px;
        }
        #section.compact .name .referenceName {
          font-size: 16px;
          line-height: 22px;
        }
        #section.compact .sectionContent {
          padding: 0 14px;
        }
        @media screen and (width <= 53em) {
          #section .referenceToggle {
            min-height: 44px;
          }
          #section.compact .header {
            padding: 6px 10px;
          }
          #section.compact .sectionContent {
            padding: 0 10px;
          }
        }
      `,
    ];
  }

  override render() {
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
            <button
              class="referenceToggle"
              type="button"
              aria-expanded=${String(!collapsed)}
              aria-controls="sectionContent"
              @click=${() => this.dispatchEvent(new Event('reference-toggle'))}
            >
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
            </button>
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
          <gr-button link id="deleteBtn" @click=${this.handleRemoveReference}
            ><span class="buttonContent"
              ><gr-icon icon="delete" aria-hidden="true"></gr-icon
              ><span>Remove</span></span
            ></gr-button
          >
        </div>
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
              menu-positioning="popover"
              clamp-menu-width
              quick
              @opening=${this.handlePermissionMenuOpening}
              @opened=${this.handlePermissionMenuOpened}
              @closed=${this.handlePermissionMenuClosed}
              value=${permissions[this.selectedIndex]?.value.id ??
              permissions[0]?.value.id ??
              ''}
              ?disabled=${!permissions.length}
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
        </div>
      </div>
      <div id="deletedContainer">
        <span>${this.computeSectionName()} was deleted</span>
        <gr-button link id="undoRemoveBtn" @click=${this.handleUndoRemove}
          ><span class="buttonContent"
            ><gr-icon icon="undo" aria-hidden="true"></gr-icon
            ><span>Undo</span></span
          ></gr-button
        >
      </div>
    </fieldset>`;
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

  override willUpdate(changedProperties: PropertyValues) {
    if (changedProperties.has('section')) this.updateSection();
    if (changedProperties.has('editing'))
      this.handleEditingChanged(changedProperties.get('editing') as boolean);
  }

  // private but used in test
  updateSection() {
    if (!this.section) return;
    this.permissions = toSortedPermissionsArray(this.section.value.permissions);
    this.originalId = this.section.id;
  }

  // private but used in test
  handleAccessSaved() {
    if (this.section) this.updateSection();
  }

  // private but used in test
  handleValueChange(e?: InputEvent) {
    if (!this.section) return;
    if (e) {
      this.section.id = (e.target as HTMLInputElement).value as GitRef;
      this.requestUpdate();
      fire(this, 'section-changed', {value: this.section});
    }
    if (!this.section.value.added) {
      this.section.value.modified = this.section.id !== this.originalId;
    }
    this.section.value.updatedId = this.section.id;
    this.requestUpdate();
    fire(this, 'access-modified', {});
  }

  private handleEditingChanged(editingOld: boolean) {
    if (!editingOld || !this.section || !this.permissions || this.editing)
      return;
    this.editingRef = false;
    this.deleted = false;
    delete this.section.value.deleted;
    this.section.id = this.originalId as GitRef;
    this.requestUpdate();
    fire(this, 'section-changed', {value: this.section});
    this.permissions = this.permissions.filter(p => !p.value.added);
    for (const key of Object.keys(this.section.value.permissions)) {
      if (this.section.value.permissions[key].added)
        delete this.section.value.permissions[key];
    }
  }

  // private but used in test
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

  private handleAddedPermissionRemoved(index: number) {
    if (!this.permissions) return;
    delete this.section?.value.permissions[this.permissions[index].id];
    this.permissions = this.permissions
      .slice(0, index)
      .concat(this.permissions.slice(index + 1));
    fire(this, 'access-modified', {});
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

  // private but used in test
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
      fire(this, 'section-changed', {value: this.section!});
      this.requestUpdate();
    }
    if (name === GLOBAL_NAME) return 'Global Capabilities';
    if (name.startsWith(REFS_NAME)) return `Reference: ${name}`;
    return name;
  }

  private handleRemoveReference() {
    if (!this.section) return;
    if (this.section.value.added) {
      fire(this, 'added-section-removed', {});
      return;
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
    fire(this, 'access-modified', {});
  }

  editRefInput() {
    return queryAndAssert<MdOutlinedTextField>(
      this,
      'md-outlined-text-field.editRefInput'
    );
  }

  editReference() {
    if (this.collapsed) this.dispatchEvent(new Event('reference-toggle'));
    this.editingRef = true;
    void this.updateComplete.then(() => this.editRefInput().focus());
  }

  private isEditEnabled() {
    return (
      this.canUpload ||
      (this.ownerOf && this.ownerOf.indexOf(this.section!.id) >= 0)
    );
  }

  // private but used in test
  computeSectionClass() {
    const classes = [];
    if (this.editing && this.section && this.isEditEnabled())
      classes.push('editing');
    if (this.editingRef) classes.push('editingRef');
    if (this.deleted) classes.push('deleted');
    return classes.join(' ');
  }

  // private but used in test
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
    if (value.startsWith('label') || value.startsWith('removeLabel')) {
      permission.value.label = value
        .replace('label-', '')
        .replace('labelAs-', '')
        .replace('removeLabel-', '');
    }
    this.permissions.push(permission);
    this.section.value.permissions[permission.id] = permission.value;
    this.requestUpdate();
    fire(this, 'section-changed', {value: this.section});
    fire(this, 'access-modified', {});
  }

  private handlePermissionChanged = (
    e: ValueChangedEvent<PermissionArrayItem<EditablePermissionInfo>>,
    index: number
  ) => {
    this.permissions![index] = e.detail.value;
    this.requestUpdate();
  };

  private setSelectionIndex(value: string) {
    const options = this.computePermissions();
    this.selectedIndex = Math.max(
      0,
      options.findIndex(p => p.value.id === value)
    );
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
