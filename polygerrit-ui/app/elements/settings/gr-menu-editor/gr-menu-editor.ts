/**
 * @license
 * Copyright 2016 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '@material/web/button/filled-button';
import '@material/web/button/outlined-button';
import '@material/web/checkbox/checkbox';
import '@material/web/iconbutton/outlined-icon-button';
import '@material/web/textfield/outlined-text-field';
import '../../shared/gr-icon/gr-icon';
import {PreferencesInfo, TopMenuItemInfo} from '../../../types/common';
import {css, html, LitElement, nothing} from 'lit';
import {sharedStyles} from '../../../styles/shared-styles';
import {grFormStyles} from '../../../styles/gr-form-styles';
import {customElement, state} from 'lit/decorators.js';
import {subscribe} from '../../lit/subscription-controller';
import {deepEqual} from '../../../utils/deep-util';
import {createDefaultPreferences} from '../../../constants/constants';
import {fontStyles} from '../../../styles/gr-font-styles';
import {materialStyles} from '../../../styles/gr-material-styles';
import {classMap} from 'lit/directives/class-map.js';
import {userModelToken} from '../../../models/user/user-model';
import {resolve} from '../../../models/dependency';

@customElement('gr-menu-editor')
export class GrMenuEditor extends LitElement {
  @state() menuItems: TopMenuItemInfo[] = [];

  @state() originalPrefs: PreferencesInfo = createDefaultPreferences();

  @state() newName = '';

  @state() newUrl = '';

  @state() newTarget = false;

  @state() private editingIndex: number | null = null;

  @state() private draft?: TopMenuItemInfo;

  @state() private dragIndex: number | null = null;

  @state() private dropIndex: number | null = null;

  @state() private dragOffsetY = 0;

  private dragPointerId: number | null = null;

  private dragHandle?: HTMLElement;

  private dragStartY = 0;

  private readonly getUserModel = resolve(this, userModelToken);

  constructor() {
    super();
    subscribe(
      this,
      () => this.getUserModel().preferences$,
      prefs => {
        // Saving an unrelated preference must not discard menu edits.
        if (!deepEqual(this.originalPrefs.my, prefs.my)) {
          this.menuItems = [...prefs.my];
          this.clearEdit();
          this.clearDrag();
        }
        this.originalPrefs = prefs;
      }
    );
  }

  override disconnectedCallback() {
    this.clearDrag();
    super.disconnectedCallback();
  }

  static override get styles() {
    return [
      materialStyles,
      grFormStyles,
      sharedStyles,
      fontStyles,
      css`
        :host {
          display: block;
          min-width: 0;
        }
        .gr-form-styles > h2 {
          display: flex;
          align-items: center;
          gap: 8px;
          margin: calc(-1 * var(--settings-card-padding, 0px));
          margin-bottom: var(--spacing-l);
          padding: max(10px, var(--spacing-m)) var(--settings-card-padding, 0px);
          border-radius: 11px 11px 0 0;
          background: var(--settings-card-header-background, transparent);
          font-size: 1.25rem;
          line-height: 1.3;
          font-weight: var(--font-weight-bold);
        }
        h2 > gr-icon {
          flex: none;
          color: var(--settings-icon-color, var(--primary-text-color));
          --gr-icon-size: var(--settings-heading-icon-size, 24px);
        }
        h2 > span {
          min-width: 0;
          overflow-wrap: anywhere;
        }
        /* The marker is real markup so it cannot disappear when shared styles change. */
        h2.edited::after {
          content: none;
        }
        /* Reserve room for the marker without changing the heading's height. */
        .editable-heading-title {
          position: relative;
          display: inline-block;
          box-sizing: border-box;
          max-inline-size: 100%;
          min-inline-size: 0;
          padding-inline-end: 1em;
        }
        .unsaved-marker {
          position: absolute;
          inset-inline-end: 0;
          inset-block-end: 0;
          inline-size: 1em;
          line-height: inherit;
          text-align: center;
          color: var(--deemphasized-text-color);
          visibility: hidden;
        }
        h2.edited .unsaved-marker {
          visibility: visible;
        }
        .description {
          color: var(--deemphasized-text-color);
          margin-bottom: var(--spacing-l);
        }
        #menu {
          border: 0;
          padding: 0;
          margin: 0;
          min-width: 0;
          container: menu-editor / inline-size;
          --menu-table-heading-background: var(--table-header-background-color);
          /* Scope Material interaction colours to the menu editor. */
          --md-sys-color-primary: var(--link-color);
          --md-sys-color-on-primary: var(--primary-button-text-color);
          --md-sys-color-on-surface: var(--primary-text-color);
          --md-sys-color-on-surface-variant: var(--deemphasized-text-color);
          --md-focus-ring-color: var(--link-color);
        }
        .table-container {
          border: 1px solid var(--border-color);
          border-radius: 10px;
        }
        #menu table {
          width: 100%;
          table-layout: fixed;
          border-collapse: separate;
          border-spacing: 0;
        }
        #menu th,
        #menu td {
          box-sizing: border-box;
          padding: var(--spacing-s) var(--spacing-m);
          vertical-align: middle;
          overflow-wrap: anywhere;
        }
        #menu thead th {
          text-align: left;
          color: var(--deemphasized-text-color);
          background: var(--menu-table-heading-background);
          font-weight: var(--font-weight-bold);
          border-bottom: 1px solid var(--border-color);
        }
        #menu thead th:first-child {
          border-top-left-radius: 9px;
        }
        #menu thead th:last-child {
          border-top-right-radius: 9px;
        }
        #menu tbody tr:not(:last-child) > td:not(.mobileCell) {
          border-bottom: 1px solid var(--border-color);
        }
        #menu td {
          width: auto;
        }
        #menu th:first-child {
          width: 28%;
        }
        #menu th.newTabCell {
          width: 90px;
        }
        #menu th.actionsCell {
          width: 198px;
        }
        #menu .newTabCell {
          text-align: center;
        }
        #menu .actionsCell {
          text-align: right;
        }
        .desktopName {
          display: flex;
          align-items: center;
          gap: 8px;
          min-width: 0;
          font-weight: var(--font-weight-medium);
        }
        .desktopName .text {
          min-width: 0;
          overflow-wrap: anywhere;
        }
        .urlCell .text {
          color: var(--deemphasized-text-color);
        }
        .rowActions {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 8px;
          flex: none;
        }
        .newTabControl {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          cursor: pointer;
          min-height: 44px;
          white-space: nowrap;
        }
        md-checkbox {
          background-color: transparent;
          --md-checkbox-container-shape: 4px;
        }
        md-outlined-icon-button {
          flex: none;
          --md-outlined-icon-button-container-width: 34px;
          --md-outlined-icon-button-container-height: 34px;
          --md-outlined-icon-button-container-shape: 8px;
          --md-outlined-icon-button-outline-color: var(
            --prominent-border-color,
            var(--border-color)
          );
          --md-outlined-icon-button-icon-size: 18px;
          --md-outlined-icon-button-icon-color: var(--primary-text-color);
          --md-outlined-icon-button-hover-icon-color: var(--primary-text-color);
          --md-outlined-icon-button-focus-icon-color: var(--primary-text-color);
          --md-outlined-icon-button-pressed-icon-color: var(
            --primary-text-color
          );
          --md-outlined-icon-button-hover-state-layer-color: var(
            --primary-text-color
          );
          --md-outlined-icon-button-pressed-state-layer-color: var(
            --primary-text-color
          );
          --md-outlined-icon-button-hover-state-layer-opacity: 0.08;
          --md-outlined-icon-button-pressed-state-layer-opacity: 0.12;
        }
        md-outlined-icon-button gr-icon {
          --gr-icon-size: 18px;
          color: inherit;
        }
        md-outlined-icon-button.remove-button {
          --md-outlined-icon-button-icon-color: var(--error-text-color);
          --md-outlined-icon-button-hover-icon-color: var(--error-text-color);
          --md-outlined-icon-button-focus-icon-color: var(--error-text-color);
          --md-outlined-icon-button-pressed-icon-color: var(--error-text-color);
          --md-outlined-icon-button-hover-state-layer-color: var(
            --error-text-color
          );
          --md-outlined-icon-button-pressed-state-layer-color: var(
            --error-text-color
          );
        }
        md-outlined-text-field {
          box-sizing: border-box;
          width: 100%;
          min-width: 0;
          background: var(--background-color-primary);
          border-radius: 8px;
          --md-outlined-text-field-container-shape: 8px;
          --md-outlined-field-top-space: 12px;
          --md-outlined-field-bottom-space: 12px;
          --md-outlined-field-leading-space: 12px;
          --md-outlined-field-trailing-space: 12px;
        }
        .addForm {
          margin-top: var(--spacing-l);
          border-top: 1px solid var(--border-color);
          padding-top: var(--spacing-l);
        }
        .addTitle {
          font-weight: var(--font-weight-bold);
          margin: 0 0 12px;
          font-size: var(--font-size-normal);
        }
        .addFields {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(0, 1.3fr) auto auto;
          align-items: end;
          gap: 12px;
        }
        .addFields md-outlined-text-field {
          --md-outlined-text-field-outline-color: var(
            --prominent-border-color,
            var(--border-color)
          );
          --md-outlined-text-field-input-text-color: var(--primary-text-color);
          --md-outlined-text-field-focus-outline-color: var(--link-color);
        }
        .addField {
          display: grid;
          gap: 6px;
          min-width: 0;
        }
        .addFieldLabel {
          color: var(--deemphasized-text-color);
          font-size: 0.75rem;
          font-weight: var(--font-weight-bold);
          letter-spacing: 0.04em;
          text-transform: uppercase;
        }
        md-filled-button {
          --md-filled-button-container-shape: 8px;
          --md-filled-button-container-height: 40px;
          --md-filled-button-container-color: var(
            --primary-button-background-color
          );
          --md-filled-button-label-text-color: var(--primary-button-text-color);
          --md-filled-button-hover-label-text-color: var(
            --primary-button-text-color
          );
          --md-filled-button-focus-label-text-color: var(
            --primary-button-text-color
          );
          --md-filled-button-pressed-label-text-color: var(
            --primary-button-text-color
          );
          --md-filled-button-hover-state-layer-color: var(
            --primary-button-text-color
          );
          --md-filled-button-pressed-state-layer-color: var(
            --primary-button-text-color
          );
          --md-filled-button-hover-container-elevation: 0;
          --md-filled-button-leading-space: 16px;
          --md-filled-button-trailing-space: 16px;
        }
        md-outlined-button {
          --md-outlined-button-container-shape: 8px;
          --md-outlined-button-container-height: 40px;
          --md-outlined-button-outline-color: var(
            --prominent-border-color,
            var(--border-color)
          );
          --md-outlined-button-pressed-outline-color: var(--link-color);
          --md-outlined-button-label-text-color: var(--link-color);
          --md-outlined-button-hover-label-text-color: var(--link-color);
          --md-outlined-button-focus-label-text-color: var(--link-color);
          --md-outlined-button-pressed-label-text-color: var(--link-color);
          --md-outlined-button-hover-state-layer-color: var(--link-color);
          --md-outlined-button-pressed-state-layer-color: var(--link-color);
          --md-outlined-button-leading-space: 16px;
          --md-outlined-button-trailing-space: 16px;
        }
        @supports (color: color-mix(in srgb, black, white)) {
          #add {
            --md-filled-button-container-color: color-mix(
              in srgb,
              var(--link-color) 16%,
              var(--background-color-primary)
            );
            --md-filled-button-label-text-color: var(--link-color);
            --md-filled-button-hover-label-text-color: var(--link-color);
            --md-filled-button-focus-label-text-color: var(--link-color);
            --md-filled-button-pressed-label-text-color: var(--link-color);
            --md-filled-button-hover-state-layer-color: var(--link-color);
            --md-filled-button-pressed-state-layer-color: var(--link-color);
            --md-filled-button-icon-color: var(--link-color);
            --md-filled-button-hover-icon-color: var(--link-color);
            --md-filled-button-focus-icon-color: var(--link-color);
            --md-filled-button-pressed-icon-color: var(--link-color);
          }
        }
        .menuActions {
          display: flex;
          flex-wrap: wrap;
          justify-content: flex-start;
          gap: var(--spacing-m);
          margin-top: var(--spacing-l);
          padding-top: var(--spacing-l);
          border-top: 1px solid var(--border-color);
        }
        #menu .mobileCell {
          display: none;
        }
        /* Use one full-width inline editor at every screen size. */
        #menu tr.mobileEditing > td:not(.mobileCell) {
          display: none;
        }
        #menu tr.mobileEditing > .mobileCell {
          display: table-cell;
          width: 100%;
          padding: 0;
        }
        .mobileCard {
          min-width: 0;
          box-sizing: border-box;
          padding: 10px 12px;
          border: 1px solid var(--border-color);
          border-radius: 12px;
          background: var(--background-color-primary);
          box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
        }
        .mobileCard.editing {
          border-color: var(--link-color);
          background: var(--background-color-secondary);
          background: color-mix(
            in srgb,
            var(--link-color) 5%,
            var(--background-color-primary)
          );
        }
        .mobileCard.dragging {
          position: relative;
          z-index: 2;
          border-color: var(--link-color);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.16);
          transform: translateY(var(--menu-drag-offset, 0px));
          cursor: grabbing;
          pointer-events: none;
        }
        /* Keep the captured handle interactive while the card is lifted. */
        .mobileCard.dragging .dragHandle {
          pointer-events: auto;
          cursor: grabbing;
        }
        #menu tbody.reordering,
        #menu tbody.reordering * {
          -webkit-user-select: none;
          user-select: none;
        }
        .mobileCard.dropTarget {
          outline: 2px solid var(--link-color);
          outline-offset: -2px;
        }
        .mobileSummary {
          display: flex;
          align-items: center;
          gap: 8px;
          min-width: 0;
          min-height: 44px;
        }
        .mobileDetails {
          flex: 1;
          min-width: 0;
          display: grid;
          gap: 3px;
        }
        .mobileName {
          font-weight: var(--font-weight-bold);
          line-height: 1.35;
          overflow-wrap: anywhere;
        }
        .mobileUrl,
        .mobileNewTab {
          color: var(--deemphasized-text-color);
          font-size: var(--font-size-small);
          line-height: 1.4;
          overflow-wrap: anywhere;
        }
        .dragHandle {
          display: grid;
          place-items: center;
          flex: none;
          width: 24px;
          min-height: 44px;
          color: var(--deemphasized-text-color);
          cursor: grab;
          touch-action: none;
          -webkit-user-select: none;
          user-select: none;
        }
        .dragHandle.inactive {
          cursor: default;
          opacity: 0.5;
          touch-action: auto;
        }
        .dragHandle gr-icon {
          pointer-events: none;
        }
        .mobileEditForm {
          display: grid;
          gap: 12px;
          margin: 4px 0 0 32px;
          min-width: 0;
        }
        .mobileCard.editing .mobileSummary {
          min-height: 32px;
        }
        .mobileCard.editing .dragHandle {
          min-height: 32px;
        }
        .mobileEditActions {
          display: flex;
          flex-wrap: wrap;
          justify-content: flex-start;
          gap: 8px;
        }
        @container menu-editor (width > 44rem) {
          #menu thead th {
            padding: 6px 12px;
            font-size: var(--font-size-small);
            line-height: 18px;
            letter-spacing: 0.04em;
            text-transform: uppercase;
          }
          #menu thead th:first-child {
            width: 27%;
            padding-inline-start: 44px;
          }
          #menu th.actionsCell {
            width: 224px;
          }
          #menu th.newTabCell {
            width: 78px;
          }
          #menu td:not(.mobileCell) {
            padding: 4px 10px;
            background: var(--background-color-primary);
          }
          #menu
            tbody
            tr:nth-child(even):not(.desktopDragging):not(.desktopDropTarget)
            > td:not(.mobileCell):not([colspan]) {
            background: var(--settings-row-background, transparent);
          }
          .desktopName {
            font-size: 1rem;
            font-weight: var(--font-weight-bold);
          }
          .urlCell .text {
            font-size: 1rem;
          }
          .rowActions {
            gap: 6px;
          }
          md-outlined-icon-button {
            --md-outlined-icon-button-container-width: 44px;
            --md-outlined-icon-button-container-height: 34px;
            --md-outlined-icon-button-icon-size: 20px;
          }
          md-outlined-icon-button gr-icon {
            --gr-icon-size: 20px;
          }
          .addForm {
            margin-top: 24px;
            padding-top: 18px;
          }
          .addTitle {
            font-size: 1.25rem;
            margin-bottom: 18px;
          }
          .addFields {
            grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr) auto auto;
            gap: 16px;
          }
          .addFields md-outlined-text-field {
            --md-outlined-field-top-space: 14px;
            --md-outlined-field-bottom-space: 14px;
            --md-outlined-text-field-input-text-size: 1rem;
          }
          #add {
            --md-filled-button-container-height: 48px;
            --md-filled-button-label-text-size: 1rem;
            --md-filled-button-leading-space: 20px;
            --md-filled-button-trailing-space: 20px;
          }
          .addFields .newTabControl {
            min-height: 48px;
          }
          #menu tbody tr:last-child > .nameCell {
            border-bottom-left-radius: 9px;
          }
          #menu tbody tr:last-child > .actionsCell {
            border-bottom-right-radius: 9px;
          }
          #menu tr.desktopDragging > td:not(.mobileCell) {
            position: relative;
            z-index: 2;
            transform: translateY(var(--menu-drag-offset, 0px));
            background: var(--background-color-secondary);
          }
          #menu tr.desktopDropTarget > td:not(.mobileCell) {
            box-shadow: inset 0 -2px var(--link-color);
          }
          .mobileCard.editing .mobileEditForm {
            grid-template-columns: minmax(0, 1fr) minmax(0, 1.3fr) auto;
            align-items: center;
          }
          .mobileCard.editing .mobileEditActions {
            grid-column: 1 / -1;
          }
        }
        @container menu-editor (max-width: 44rem) {
          .table-container {
            border: 0;
          }
          #menu table,
          #menu tbody {
            display: block;
            width: 100%;
          }
          #menu thead {
            display: none;
          }
          #menu tbody {
            display: grid;
            gap: 8px;
          }
          #menu tbody tr {
            display: block;
          }
          #menu tbody tr > td:not(.mobileCell) {
            display: none;
          }
          #menu tbody tr > .mobileCell,
          #menu tbody tr.mobileEditing > .mobileCell {
            display: block;
            width: 100%;
            padding: 0;
            border: 0;
            min-width: 0;
          }
          .mobileSummary {
            display: grid;
            grid-template-columns: 24px minmax(0, 1fr) auto;
            gap: 8px;
          }
          .mobileSummary .rowActions {
            gap: 8px;
          }
          md-outlined-icon-button {
            --md-outlined-icon-button-container-width: 44px;
            --md-outlined-icon-button-container-height: 44px;
            --md-outlined-icon-button-icon-size: 20px;
          }
          md-outlined-icon-button gr-icon {
            --gr-icon-size: 20px;
          }
          .addForm {
            margin-top: 20px;
            padding: 14px;
            border: 1px solid var(--border-color);
            border-radius: 12px;
            background: var(--background-color-secondary);
          }
          .addFields {
            grid-template-columns: minmax(0, 1fr) auto;
          }
          .addFields .addField {
            grid-column: 1 / -1;
          }
          .menuActions {
            display: grid;
            grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
            gap: 12px;
            margin-top: 20px;
          }
          .menuActions > * {
            width: 100%;
            min-width: 0;
          }
          md-filled-button {
            --md-filled-button-container-height: 44px;
          }
          md-outlined-button {
            --md-outlined-button-container-height: 44px;
          }
        }
        @container menu-editor (max-width: 30rem) {
          .mobileSummary {
            grid-template-columns: 24px minmax(0, 1fr);
          }
          .mobileSummary .rowActions {
            grid-column: 1 / -1;
            justify-content: flex-end;
            flex-wrap: wrap;
            gap: 8px;
          }
        }
        @container menu-editor (max-width: 17rem) {
          .mobileSummary .rowActions {
            gap: 4px;
          }
          .menuActions {
            grid-template-columns: minmax(0, 1fr);
          }
        }

        .gr-form-styles > h2 {
          margin-bottom: 0;
          padding: 14px var(--settings-card-padding, 0px) 4px;
        }
        h2 + .description {
          margin-inline: calc(-1 * var(--settings-card-padding, 0px));
          padding: 0 var(--settings-card-padding, 0px) 16px;
          padding-inline-start: calc(var(--settings-card-padding, 0px) + 30px);
          background: var(--settings-card-header-background, transparent);
          border-bottom: 1px solid var(--border-color);
        }
        @container menu-editor (max-width: 640px) {
          .mobileSummary {
            align-items: center;
            flex-wrap: wrap;
          }
          .mobileDetails {
            flex: 1 1 9rem;
            min-width: 0;
          }
          .mobileSummary .rowActions {
            flex: none;
            margin-inline-start: auto;
          }
          .mobileUrl {
            overflow-wrap: anywhere;
          }
        }
      `,
    ];
  }

  override render() {
    const changed = this.hasUnsavedChanges();
    const classes = {
      'heading-2': true,
      edited: changed || this.hasDraftChanges(),
    };
    return html`
      <div class="gr-form-styles">
        <h2 id="Menu" class=${classMap(classes)}>
          <gr-icon icon="format_list_bulleted" aria-hidden="true"></gr-icon>
          <span class="editable-heading-title">
            Menu<span
              class="unsaved-marker"
              role="img"
              aria-label="Unsaved changes"
              >*</span
            >
          </span>
        </h2>
        <p class="description">Customize the links in your navigation menu.</p>
        <fieldset id="menu">
          <div class="table-container">
            <table aria-label="Menu links">
              <thead>
                <tr>
                  <th scope="col">Title</th>
                  <th scope="col">URL</th>
                  <th scope="col" class="newTabCell">New tab</th>
                  <th scope="col" class="actionsCell">Actions</th>
                </tr>
              </thead>
              <tbody class=${this.dragIndex !== null ? 'reordering' : nothing}>
                ${this.menuItems.map((item, index) =>
                  this.renderMenuItemRow(item, index)
                )}
              </tbody>
            </table>
          </div>
          ${this.renderAddForm()}
          <div class="menuActions">
            <md-filled-button
              id="save"
              @click=${this.handleSave}
              ?disabled=${!changed || !!this.draft}
              ><gr-icon slot="icon" icon="check" aria-hidden="true"></gr-icon
              >Save Changes</md-filled-button
            >
            <md-outlined-button
              id="reset"
              @click=${this.handleReset}
              ?disabled=${!classes.edited}
            >
              <gr-icon slot="icon" icon="refresh" aria-hidden="true"></gr-icon
              >Reset
            </md-outlined-button>
          </div>
        </fieldset>
      </div>
    `;
  }

  private renderMenuItemRow(item: TopMenuItemInfo, index: number) {
    const classes = {
      mobileEditing: this.editingIndex === index,
      desktopDragging: this.dragIndex === index,
      desktopDropTarget: this.dropIndex === index && this.dragIndex !== index,
    };
    return html`
      <tr
        class=${classMap(classes)}
        style=${this.dragIndex === index
          ? `--menu-drag-offset: ${this.dragOffsetY}px`
          : nothing}
      >
        <td class="nameCell">
          <div class="desktopName">
            ${this.renderDragHandle(index)}
            <span class="text">${item.name}</span>
          </div>
        </td>
        <td class="urlCell"><span class="text">${item.url}</span></td>
        <td class="newTabCell">
          <md-checkbox
            aria-label=${`Open ${item.name} in a new tab`}
            ?checked=${item.target === '_blank'}
            ?disabled=${!!this.draft}
            @change=${(e: Event) => this.handleCheckboxChange(e, index)}
          ></md-checkbox>
        </td>
        <td class="actionsCell">
          ${this.renderItemActions(item, index, false)}
        </td>
        <td class="mobileCell" colspan="4">
          ${this.renderMobileItem(item, index)}
        </td>
      </tr>
    `;
  }

  private renderDragHandle(index: number) {
    return html`
      <span
        class=${classMap({dragHandle: true, inactive: !!this.draft})}
        aria-hidden="true"
        @pointerdown=${(e: PointerEvent) => this.startDrag(e, index)}
        @pointermove=${this.moveDrag}
        @pointerup=${this.endDrag}
        @pointercancel=${this.cancelDrag}
        @lostpointercapture=${this.cancelDrag}
        ><gr-icon icon="drag_indicator"></gr-icon
      ></span>
    `;
  }

  private renderItemActions(
    item: TopMenuItemInfo,
    index: number,
    mobile: boolean
  ) {
    return html`
      <div class="rowActions">
        <md-outlined-icon-button
          class=${mobile ? 'mobileEditButton' : 'desktopEditButton'}
          aria-label=${`Edit ${item.name}`}
          title="Edit menu item"
          ?disabled=${!!this.draft}
          @click=${() => this.startEdit(index)}
          ><gr-icon icon="edit" aria-hidden="true"></gr-icon
        ></md-outlined-icon-button>
        <md-outlined-icon-button
          class="moveUpButton"
          aria-label=${`Move ${item.name} up`}
          title="Move up"
          ?disabled=${index === 0 || !!this.draft}
          @click=${() => this.swapItems(index, index - 1)}
          ><gr-icon icon="arrow_upward" aria-hidden="true"></gr-icon
        ></md-outlined-icon-button>
        <md-outlined-icon-button
          class="moveDownButton"
          aria-label=${`Move ${item.name} down`}
          title="Move down"
          ?disabled=${index === this.menuItems.length - 1 || !!this.draft}
          @click=${() => this.swapItems(index, index + 1)}
          ><gr-icon icon="arrow_downward" aria-hidden="true"></gr-icon
        ></md-outlined-icon-button>
        <md-outlined-icon-button
          class="remove-button"
          aria-label=${`Delete ${item.name}`}
          title="Delete menu item"
          ?disabled=${!!this.draft}
          @click=${() => this.deleteItem(index)}
          ><gr-icon icon="delete" aria-hidden="true"></gr-icon
        ></md-outlined-icon-button>
      </div>
    `;
  }

  private renderMobileItem(item: TopMenuItemInfo, index: number) {
    const editing = this.editingIndex === index;
    const classes = {
      mobileCard: true,
      editing,
      dragging: this.dragIndex === index,
      dropTarget: this.dropIndex === index && this.dragIndex !== index,
    };
    return html`
      <div
        class=${classMap(classes)}
        data-index=${index}
        style=${this.dragIndex === index
          ? `--menu-drag-offset: ${this.dragOffsetY}px`
          : nothing}
      >
        <div class="mobileSummary">
          ${this.renderDragHandle(index)}
          <div class="mobileDetails">
            <span class="mobileName">${item.name}</span>
            ${editing
              ? nothing
              : html` <span class="mobileUrl">${item.url}</span>
                  ${item.target === '_blank'
                    ? html`<span class="mobileNewTab">Opens in new tab</span>`
                    : nothing}`}
          </div>
          ${editing ? nothing : this.renderItemActions(item, index, true)}
        </div>
        ${editing && this.draft
          ? this.renderMobileEditForm(this.draft)
          : nothing}
      </div>
    `;
  }

  private renderMobileEditForm(draft: TopMenuItemInfo) {
    return html`
      <div class="mobileEditForm" @keydown=${this.handleEditKeydown}>
        <md-outlined-text-field
          class="mobileEditName showBlueFocusBorder"
          label="Title"
          .value=${draft.name}
          @input=${(e: InputEvent) => this.updateDraft('name', e)}
        ></md-outlined-text-field>
        <md-outlined-text-field
          class="mobileEditUrl showBlueFocusBorder"
          label="URL"
          .value=${draft.url}
          @input=${(e: InputEvent) => this.updateDraft('url', e)}
        ></md-outlined-text-field>
        <label class="newTabControl">
          <md-checkbox
            class="mobileEditTarget"
            aria-label="Open in new tab"
            ?checked=${draft.target === '_blank'}
            @change=${this.updateDraftTarget}
          ></md-checkbox>
          <span>Open in new tab</span>
        </label>
        <div class="mobileEditActions">
          <md-filled-button
            class="mobileDone"
            ?disabled=${!this.isDraftValid()}
            @click=${this.applyEdit}
            >Apply</md-filled-button
          >
          <md-outlined-button class="mobileCancel" @click=${this.cancelEdit}>
            Cancel
          </md-outlined-button>
        </div>
      </div>
    `;
  }

  private renderAddForm() {
    return html`
      <div class="addForm">
        <h3 class="addTitle">Add menu link</h3>
        <div class="addFields">
          <div class="addField">
            <span class="addFieldLabel">New title</span>
            <md-outlined-text-field
              class="newNameInput showBlueFocusBorder"
              placeholder="e.g. My Changes"
              aria-label="New title"
              .value=${this.newName}
              @input=${(e: InputEvent) =>
                (this.newName = (e.target as HTMLInputElement).value)}
              @keydown=${this.handleInputKeydown}
            ></md-outlined-text-field>
          </div>
          <div class="addField">
            <span class="addFieldLabel">New URL</span>
            <md-outlined-text-field
              class="newUrlInput showBlueFocusBorder"
              placeholder="e.g. /q/owner:self"
              aria-label="New URL"
              .value=${this.newUrl}
              @input=${(e: InputEvent) =>
                (this.newUrl = (e.target as HTMLInputElement).value)}
              @keydown=${this.handleInputKeydown}
            ></md-outlined-text-field>
          </div>
          <label class="newTabControl">
            <md-checkbox
              aria-label="Open new menu link in a new tab"
              ?checked=${this.newTarget}
              @change=${(e: Event) =>
                (this.newTarget = (e.target as HTMLInputElement).checked)}
            ></md-checkbox>
            <span>New tab</span>
          </label>
          <md-filled-button
            id="add"
            ?disabled=${!!this.draft ||
            !this.newName.trim() ||
            !this.newUrl.trim()}
            @click=${this.handleAddButton}
            ><gr-icon slot="icon" icon="add" aria-hidden="true"></gr-icon
            >Add</md-filled-button
          >
        </div>
      </div>
    `;
  }

  private hasUnsavedChanges() {
    return !deepEqual(this.menuItems, this.originalPrefs.my);
  }

  private hasDraftChanges() {
    return (
      this.editingIndex !== null &&
      !!this.draft &&
      !deepEqual(this.draft, this.menuItems[this.editingIndex])
    );
  }

  private isDraftValid() {
    return !!this.draft?.name.trim() && !!this.draft?.url.trim();
  }

  private handleSave() {
    this.clearDrag();
    if (this.draft || !this.hasUnsavedChanges()) return;
    this.getUserModel().updatePreferences({my: this.menuItems});
  }

  private handleReset() {
    this.menuItems = [...this.originalPrefs.my];
    this.clearEdit();
    this.clearDrag();
  }

  private async startEdit(index: number) {
    this.clearDrag();
    if (this.draft) return;
    this.editingIndex = index;
    this.draft = {...this.menuItems[index]};
    await this.updateComplete;
    this.renderRoot.querySelector<HTMLElement>('.mobileEditName')?.focus();
  }

  private updateDraft(field: 'name' | 'url', e: InputEvent) {
    if (!this.draft) return;
    this.draft = {
      ...this.draft,
      [field]: (e.target as HTMLInputElement).value,
    };
  }

  private updateDraftTarget(e: Event) {
    if (!this.draft) return;
    const draft = {...this.draft};
    if ((e.target as HTMLInputElement).checked) {
      draft.target = '_blank';
    } else {
      const originalTarget =
        this.editingIndex === null
          ? undefined
          : this.menuItems[this.editingIndex].target;
      if (originalTarget !== undefined && originalTarget !== '_blank') {
        draft.target = originalTarget;
      } else {
        delete draft.target;
      }
    }
    this.draft = draft;
  }

  private async applyEdit() {
    const index = this.editingIndex;
    const draft = this.draft;
    if (index === null || !draft || !this.isDraftValid()) return;
    this.menuItems = this.menuItems.map((item, i) =>
      i === index ? draft : item
    );
    await this.finishEdit();
  }

  private cancelEdit() {
    return this.finishEdit();
  }

  private async finishEdit() {
    const index = this.editingIndex;
    this.clearEdit();
    await this.updateComplete;
    if (index === null) return;
    const row = this.renderRoot.querySelector(
      `tbody tr:nth-child(${index + 1})`
    );
    const mobile = row?.querySelector<HTMLElement>('.mobileEditButton');
    const desktop = row?.querySelector<HTMLElement>('.desktopEditButton');
    (mobile?.getClientRects().length ? mobile : desktop)?.focus();
  }

  private clearEdit() {
    this.editingIndex = null;
    this.draft = undefined;
  }

  private handleEditKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      this.cancelEdit();
    }
    // Let Enter activate the currently focused Material button normally.
  }

  // Pointer capture keeps the drag on the handle even when the pointer moves
  // outside a card. The visible up/down buttons provide a keyboard-accessible alternative.
  private startDrag(e: PointerEvent, index: number) {
    if (
      !e.isPrimary ||
      e.button !== 0 ||
      this.draft ||
      this.dragPointerId !== null
    ) {
      return;
    }
    // Pointer capture alone does not prevent the browser from selecting text.
    e.preventDefault();

    const handle = e.currentTarget as HTMLElement;
    handle.setPointerCapture(e.pointerId);
    this.dragHandle = handle;
    this.dragPointerId = e.pointerId;
    this.dragStartY = e.clientY;
    this.dragIndex = index;
    this.dropIndex = index;
    this.dragOffsetY = 0;
  }

  private moveDrag(e: PointerEvent) {
    const from = this.dragIndex;
    if (from === null || e.pointerId !== this.dragPointerId) return;
    e.preventDefault();
    if (!this.dragHandle?.getClientRects().length) {
      // The responsive layout may have changed during the drag.
      this.clearDrag();
      return;
    }

    // Measure the stationary rows, not the translated card. Otherwise its
    // changing position would feed back into the drop calculation.
    const rows = Array.from(
      this.renderRoot.querySelectorAll<HTMLElement>('#menu tbody > tr')
    );
    const rects = rows.map(row => row.getBoundingClientRect());
    const source = rects[from];
    if (!source || !rects.length) return;

    const offset = e.clientY - this.dragStartY;
    const center = (source.top + source.bottom) / 2 + offset;
    // Keep the lifted card within the list, even when the pointer leaves it.
    this.dragOffsetY = Math.max(
      rects[0].top - source.top,
      Math.min(offset, rects[rects.length - 1].bottom - source.bottom)
    );

    // Choose the nearest row, including when the pointer is in a gap or
    // beyond the first/last card. A drop must not be lost in those spaces.
    let closest = from;
    let distance = Infinity;
    rects.forEach((rect, index) => {
      const nextDistance = Math.abs(center - (rect.top + rect.bottom) / 2);
      if (nextDistance < distance) {
        closest = index;
        distance = nextDistance;
      }
    });
    this.dropIndex = closest;
  }

  private endDrag(e: PointerEvent) {
    if (this.dragIndex === null || e.pointerId !== this.dragPointerId) return;
    this.moveDrag(e);
    const from = this.dragIndex;
    const to = this.dropIndex;
    this.clearDrag();
    if (from === null || to === null || from === to) return;

    const items = [...this.menuItems];
    const [item] = items.splice(from, 1);
    items.splice(to, 0, item);
    this.menuItems = items;
  }

  private cancelDrag(e: PointerEvent) {
    if (e.pointerId === this.dragPointerId) this.clearDrag();
  }

  private clearDrag() {
    const handle = this.dragHandle;
    const pointerId = this.dragPointerId;
    // Clear first: releasing capture also dispatches lostpointercapture.
    this.dragPointerId = null;
    this.dragHandle = undefined;
    this.dragIndex = null;
    this.dropIndex = null;
    this.dragOffsetY = 0;
    if (pointerId !== null && handle?.hasPointerCapture(pointerId)) {
      handle.releasePointerCapture(pointerId);
    }
  }

  private swapItems(i: number, j: number) {
    this.clearDrag();
    if (this.draft) return;
    if (
      i < 0 ||
      j < 0 ||
      i >= this.menuItems.length ||
      j >= this.menuItems.length
    ) {
      return;
    }
    const updated = [...this.menuItems];
    [updated[i], updated[j]] = [updated[j], updated[i]];
    this.menuItems = updated;
  }

  private deleteItem(index: number) {
    this.clearDrag();
    if (this.draft) return;
    this.menuItems = this.menuItems.filter((_, i) => i !== index);
  }

  private handleInputKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      this.handleAddButton();
    }
  }

  private handleCheckboxChange(e: Event, index: number) {
    const checked = (e.target as HTMLInputElement).checked;
    this.menuItems = this.menuItems.map((item, i) => {
      if (i !== index) return item;
      if (checked) return {...item, target: '_blank'};
      const newItem = {...item};
      delete newItem.target;
      return newItem;
    });
  }

  // visible for testing
  handleAddButton() {
    this.clearDrag();
    if (this.draft || !this.newName.trim() || !this.newUrl.trim()) return;
    const item: TopMenuItemInfo = {name: this.newName, url: this.newUrl};
    if (this.newTarget) item.target = '_blank';
    this.menuItems = [...this.menuItems, item];
    this.newName = '';
    this.newUrl = '';
    this.newTarget = false;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gr-menu-editor': GrMenuEditor;
  }
}
