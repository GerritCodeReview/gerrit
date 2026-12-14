/**
 * @license
 * Copyright 2016 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../shared/gr-icon/gr-icon';
import '@material/web/button/filled-button';
import '@material/web/button/outlined-button';
import {PreferencesInput, ServerInfo} from '../../../types/common';
import {css, html, LitElement} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {sharedStyles} from '../../../styles/shared-styles';
import {grFormStyles} from '../../../styles/gr-form-styles';
import {ColumnNames} from '../../../constants/constants';
import {subscribe} from '../../lit/subscription-controller';
import {resolve} from '../../../models/dependency';
import {configModelToken} from '../../../models/config/config-model';
import '@material/web/checkbox/checkbox';
import '@material/web/textfield/outlined-text-field';
import {materialStyles} from '../../../styles/gr-material-styles';
import {MdCheckbox} from '@material/web/checkbox/checkbox';
import {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import {
  changeTablePrefs,
  userModelToken,
} from '../../../models/user/user-model';
import {fontStyles} from '../../../styles/gr-font-styles';
import {classMap} from 'lit/directives/class-map.js';

const CHANGE_TABLE_COLUMNS_TITLE = 'Change Table Columns';

const COLUMN_DESCRIPTION =
  'Choose which columns and labels are shown in the change table.';

const SHOWN_LABELS_DESCRIPTION =
  'Enter comma-separated label names. Leave empty to see all labels.';

// ColumnNames remains the source of truth for the options and their order.
// This map only supplies decorative icons for the existing columns.
const COLUMN_ICONS: Readonly<Partial<Record<string, string>>> = {
  [ColumnNames.SUBJECT]: 'subject',
  [ColumnNames.OWNER]: 'person',
  [ColumnNames.REVIEWERS]: 'group',
  [ColumnNames.REPO]: 'folder',
  [ColumnNames.BRANCH]: 'account_tree',
  [ColumnNames.HASHTAGS]: 'tag',
  [ColumnNames.UPDATED]: 'schedule',
  [ColumnNames.SIZE]: 'straighten',
  [ColumnNames.STATUS]: 'flag',
};

@customElement('gr-change-table-editor')
export class GrChangeTableEditor extends LitElement {
  @property({type: Array})
  defaultColumns: string[] = Object.values(ColumnNames);

  @state() serverConfig?: ServerInfo;

  @state() prefs: PreferencesInput = {};

  // private but used in test
  @state() localChangeTableColumns: string[] = [];

  // private but used in test
  @state() showNumber?: boolean;

  @state() labelFilterInput: string = ''; // comma-separated

  private readonly getConfigModel = resolve(this, configModelToken);

  private readonly getUserModel = resolve(this, userModelToken);

  constructor() {
    super();
    subscribe(
      this,
      () => this.getConfigModel().serverConfig$,
      config => {
        this.serverConfig = config;
      }
    );
    subscribe(
      this,
      () => this.getUserModel().preferences$,
      prefs => {
        if (!prefs) throw new Error('getPreferences returned undefined');
        this.prefs = prefs;
        this.reset();
      }
    );
  }

  static override get styles() {
    return [
      materialStyles,
      grFormStyles,
      sharedStyles,
      fontStyles,
      css`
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
        :host {
          display: block;
          min-width: 0;
          container: change-table-editor / inline-size;
        }
        #changeTableColumns {
          border: 0;
          margin: 0;
          padding: 0;
          min-width: 0;
          --md-sys-color-primary: var(--link-color);
          --md-sys-color-on-primary: var(--primary-button-text-color);
          --md-sys-color-on-surface: var(--primary-text-color);
          --md-sys-color-on-surface-variant: var(--deemphasized-text-color);
          --md-focus-ring-color: var(--link-color);
        }
        .description {
          margin: 0 0 var(--spacing-m);
          color: var(--deemphasized-text-color);
          overflow-wrap: anywhere;
        }
        #visibleColumnsHeading,
        .labelsHeading {
          display: block;
          font-size: var(--font-size-normal);
          font-weight: var(--font-weight-medium);
          margin: 0 0 var(--spacing-s);
          line-height: 1.5;
        }
        #changeCols {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: var(--spacing-s);
        }
        .columnOption {
          display: flex;
          align-items: center;
          gap: var(--spacing-m);
          box-sizing: border-box;
          min-width: 0;
          min-height: 48px;
          padding: 4px 12px;
          border: 1px solid var(--border-color);
          border-radius: 8px;
          background: var(--background-color-primary);
        }
        .columnLabel {
          display: flex;
          align-items: center;
          align-self: stretch;
          flex: 1;
          gap: var(--spacing-m);
          min-width: 0;
          font-weight: var(--font-weight-medium);
          cursor: pointer;
        }
        .columnName {
          min-width: 0;
          overflow-wrap: anywhere;
        }
        .columnIcon {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex: none;
          width: 32px;
          height: 32px;
          border-radius: 8px;
          background: var(--background-color-secondary);
          background: color-mix(
            in srgb,
            var(--link-color) 12%,
            var(--background-color-primary)
          );
        }
        .columnIcon gr-icon {
          color: var(--link-color);
        }
        md-checkbox {
          flex: none;
          --md-checkbox-touch-target-size: 48px;
        }
        .labelsSection {
          min-width: 0;
          margin-top: var(--spacing-m);
          padding-top: var(--spacing-m);
          border-top: 1px solid var(--border-color);
        }
        .labelsFilterInput {
          display: block;
          box-sizing: border-box;
          width: 100%;
          max-width: 40rem;
          min-width: 0;
          height: 40px;
          --md-outlined-text-field-container-shape: 8px;
          --md-outlined-field-top-space: 8px;
          --md-outlined-field-bottom-space: 8px;
          --md-outlined-field-leading-space: 12px;
          --md-outlined-field-trailing-space: 12px;
          --md-outlined-text-field-outline-color: var(--border-color);
          --md-outlined-text-field-focus-outline-color: var(--link-color);
        }
        .labelsHelp {
          margin: var(--spacing-s) 0 0;
          color: var(--deemphasized-text-color);
          font-size: var(--font-size-small);
          line-height: 1.5;
          overflow-wrap: anywhere;
        }
        .actions {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: var(--spacing-s);
          border-top: 1px solid var(--border-color);
          padding-top: var(--spacing-m);
          margin-top: var(--spacing-m);
        }
        .actions md-filled-button,
        .actions md-outlined-button {
          max-width: 100%;
          --md-filled-button-leading-space: 16px;
          --md-filled-button-trailing-space: 16px;
          --md-outlined-button-leading-space: 16px;
          --md-outlined-button-trailing-space: 16px;
          --md-filled-button-container-height: 40px;
          --md-outlined-button-container-height: 40px;
          --md-filled-button-container-shape: 8px;
          --md-outlined-button-container-shape: 8px;
          --md-filled-button-container-color: var(
            --primary-button-background-color
          );
          --md-filled-button-label-text-color: var(--primary-button-text-color);
          --md-outlined-button-outline-color: var(--border-color);
          --md-outlined-button-label-text-color: var(--link-color);
          --md-filled-button-hover-container-elevation: 0;
        }
        .actions gr-icon {
          color: inherit;
        }
        @container change-table-editor (max-width: 640px) {
          #changeCols {
            grid-template-columns: minmax(0, 1fr);
          }
          .columnOption {
            min-height: 48px;
            gap: var(--spacing-s);
          }
          .labelsFilterInput {
            height: 44px;
            --md-outlined-field-top-space: 10px;
            --md-outlined-field-bottom-space: 10px;
          }
          .actions md-filled-button,
          .actions md-outlined-button {
            flex: 1 1 auto;
            --md-filled-button-container-height: 44px;
            --md-outlined-button-container-height: 44px;
          }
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

        .gr-form-styles > h2 {
          margin-bottom: 0;
          padding: 14px var(--settings-card-padding, 0px) 4px;
        }
        .description {
          background: var(--settings-card-header-background, transparent);
          margin-inline: calc(-1 * var(--settings-card-padding, 0px));
          padding: 0 var(--settings-card-padding, 0px) 16px;
          padding-inline-start: calc(var(--settings-card-padding, 0px) + 30px);
          border-bottom: 1px solid var(--border-color);
        }
        #changeCols {
          gap: 0 var(--spacing-l);
        }
        .columnOption {
          border: 0;
          border-bottom: 1px solid var(--border-color);
          border-radius: 0;
          padding-inline: 0;
        }
        .columnIcon {
          background: transparent;
          width: 24px;
          height: 24px;
        }
        .columnOption md-checkbox {
          order: -1;
        }
      `,
    ];
  }

  override render() {
    const classes = {'heading-2': true, edited: this.hasUnsavedChanges()};
    return html`
      <div class="gr-form-styles">
        <h2 id="ChangeTableColumns" class=${classMap(classes)}>
          <gr-icon icon="table_chart" aria-hidden="true"></gr-icon>
          <span class="editable-heading-title">
            ${CHANGE_TABLE_COLUMNS_TITLE}<span
              class="unsaved-marker"
              role="img"
              aria-label="Unsaved changes"
              >*</span
            >
          </span>
        </h2>
        <fieldset id="changeTableColumns" aria-labelledby="ChangeTableColumns">
          <p class="description">${COLUMN_DESCRIPTION}</p>
          <h3 id="visibleColumnsHeading">Visible columns</h3>
          <div
            id="changeCols"
            role="group"
            aria-labelledby="visibleColumnsHeading"
          >
            ${this.renderColumnOption(
              'Number',
              'numberSwitch',
              'number',
              'tag',
              !!this.showNumber,
              this.handleNumberSwitchChange
            )}
            ${this.defaultColumns.map(col => this.renderRow(col))}
          </div>
          <div class="labelsSection">
            <label class="labelsHeading" for="labelsFilter">Shown Labels</label>
            <md-outlined-text-field
              id="labelsFilter"
              class="showBlueFocusBorder labelsFilterInput"
              aria-label="Shown Labels"
              aria-describedby="labelsHelp"
              placeholder="CR,V"
              .value=${this.labelFilterInput}
              @input=${this.handleLabelsFilterInput}
            ></md-outlined-text-field>
            <p id="labelsHelp" class="labelsHelp">
              ${SHOWN_LABELS_DESCRIPTION}
            </p>
          </div>
          <div class="actions">
            <md-filled-button
              id="saveChangeTable"
              @click=${this.handleSaveChangeTable}
              ?disabled=${!this.hasUnsavedChanges()}
            >
              <gr-icon icon="check" slot="icon" aria-hidden="true"></gr-icon>
              Save Changes
            </md-filled-button>
            <md-outlined-button
              id="resetChangeTable"
              @click=${this.reset}
              ?disabled=${!this.hasUnsavedChanges()}
            >
              <gr-icon icon="refresh" slot="icon" aria-hidden="true"></gr-icon>
              Reset
            </md-outlined-button>
          </div>
        </fieldset>
      </div>
    `;
  }

  renderRow(column: string) {
    return this.renderColumnOption(
      column,
      column,
      column,
      COLUMN_ICONS[column] ?? 'view_column',
      this.localChangeTableColumns.includes(column),
      this.handleTargetClick
    );
  }

  private renderColumnOption(
    column: string,
    id: string,
    name: string,
    icon: string,
    selected: boolean,
    onChange: (event: Event) => void
  ) {
    return html`
      <div class="columnOption">
        <label class="columnLabel" for=${id}>
          <span class="columnIcon">
            <gr-icon icon=${icon} aria-hidden="true"></gr-icon>
          </span>
          <span class="columnName">${column}</span>
        </label>
        <md-checkbox
          id=${id}
          name=${name}
          aria-label=${column}
          ?checked=${selected}
          @change=${onChange}
        ></md-checkbox>
      </div>
    `;
  }

  private hasUnsavedChanges(): boolean {
    const prefsColumns = changeTablePrefs(this.prefs);
    const columnsChanged =
      prefsColumns.length !== this.localChangeTableColumns.length ||
      prefsColumns.some(c => !this.localChangeTableColumns.includes(c));
    const numberChanged =
      !!this.prefs.legacycid_in_change_table !== !!this.showNumber;
    const savedFilter = this.prefs.label_filter ?? '';
    const labelsChanged = savedFilter !== this.labelFilterInput.trim();
    return columnsChanged || numberChanged || labelsChanged;
  }

  private reset() {
    this.showNumber = !!this.prefs.legacycid_in_change_table;
    this.localChangeTableColumns = [...changeTablePrefs(this.prefs)];
    this.labelFilterInput = this.prefs.label_filter ?? '';
  }

  // private but used in test
  async handleSaveChangeTable() {
    await this.getUserModel().updatePreferences({
      ...this.prefs,
      change_table: this.localChangeTableColumns,
      legacycid_in_change_table: this.showNumber,
      label_filter: this.labelFilterInput.trim(),
    });
  }

  /** Handle a change to the number switch and update the showNumber property. */
  private handleNumberSwitchChange(e: Event) {
    const control = e.currentTarget as MdCheckbox;
    this.showNumber = control.checked;
  }

  /** Handle input in the labels filter text field and update the labelFilterInput property accordingly. */
  private handleLabelsFilterInput(e: Event) {
    this.labelFilterInput = (e.currentTarget as MdOutlinedTextField).value;
  }

  /** Handle a change to a displayed column switch (excluding number) and update the localChangeTableColumns property accordingly. */
  private handleTargetClick(e: Event) {
    const control = e.currentTarget as MdCheckbox;
    const column = control.name;
    const selected = control.checked;
    const exists = this.localChangeTableColumns.includes(column);
    if (selected === exists) return;
    let updated: string[];
    if (selected) {
      updated = [...this.localChangeTableColumns, column];
    } else {
      updated = this.localChangeTableColumns.filter(c => c !== column);
    }
    // Normalize order based on defaultColumns
    this.localChangeTableColumns = this.defaultColumns.filter(c =>
      updated.includes(c)
    );
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gr-change-table-editor': GrChangeTableEditor;
  }
}
