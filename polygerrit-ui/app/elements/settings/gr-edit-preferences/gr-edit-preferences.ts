/**
 * @license
 * Copyright 2018 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {EditPreferencesInfo} from '../../../types/common';
import {sharedStyles} from '../../../styles/shared-styles';
import {css, html, LitElement, nothing} from 'lit';
import {live} from 'lit/directives/live.js';
import '@material/web/button/filled-button';
import '@material/web/button/outlined-button';
import '../../shared/gr-icon/gr-icon';
import {customElement, property, query, state} from 'lit/decorators.js';
import {convertToString} from '../../../utils/string-util';
import {subscribe} from '../../lit/subscription-controller';
import {resolve} from '../../../models/dependency';
import {userModelToken} from '../../../models/user/user-model';
import {fire} from '../../../utils/event-util';
import {ValueChangedEvent} from '../../../types/events';
import '@material/web/textfield/outlined-text-field';
import {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import {materialStyles} from '../../../styles/gr-material-styles';
import '@material/web/switch/switch';
import {MdSwitch} from '@material/web/switch/switch';

@customElement('gr-edit-preferences')
export class GrEditPreferences extends LitElement {
  @query('#editTabWidth') private editTabWidth?: MdOutlinedTextField;

  @query('#editColumns') private editColumns?: MdOutlinedTextField;

  @query('#editIndentUnit') private editIndentUnit?: MdOutlinedTextField;

  @query('#editSyntaxHighlighting') private editSyntaxHighlighting?: MdSwitch;

  @query('#editShowTabs') private editShowTabs?: MdSwitch;

  @query('#editShowTrailingWhitespaceInput')
  private editShowTrailingWhitespaceInput?: MdSwitch;

  @query('#showMatchBrackets') private showMatchBrackets?: MdSwitch;

  @query('#editShowLineWrapping') private editShowLineWrapping?: MdSwitch;

  @query('#showIndentWithTabs') private showIndentWithTabs?: MdSwitch;

  @query('#showAutoCloseBrackets') private showAutoCloseBrackets?: MdSwitch;

  // The dialog supplies its own Save and Cancel buttons.
  @property({type: Boolean, reflect: true, attribute: 'settings-page'})
  settingsPage = false;

  @state() editPrefs?: EditPreferencesInfo;

  @state() private originalEditPrefs?: EditPreferencesInfo;

  readonly getUserModel = resolve(this, userModelToken);

  constructor() {
    super();
    subscribe(
      this,
      () => this.getUserModel().editPreferences$,
      preferences => {
        if (!preferences) return;
        this.originalEditPrefs = preferences;
        this.editPrefs = {...preferences};
        this.notifyChanged();
      }
    );
  }

  static override get styles() {
    return [
      materialStyles,
      sharedStyles,
      css`
        :host {
          display: block;
          min-width: 0;
          container-type: inline-size;
        }
        /* A native dialog is intrinsically sized. Without an explicit width,
           inline-size containment can collapse the preference editor. */
        :host(:not([settings-page])) {
          width: min(30rem, calc(100vw - 2rem));
          max-width: 100%;
          box-sizing: border-box;
        }
        #editPreferences {
          width: 100%;
          min-width: 0;
        }
        section {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(0, min(48%, 28rem));
          align-items: center;
          gap: var(--spacing-l);
          margin: 0;
          padding: 4px 0;
          min-height: 40px;
          box-sizing: border-box;
          border-bottom: 1px solid var(--border-color);
        }
        section:last-child {
          border-bottom: 0;
        }
        .title {
          color: var(--primary-text-color);
          font-weight: var(--font-weight-medium);
          line-height: 20px;
          min-width: 0;
          overflow-wrap: anywhere;
        }
        .preference-description {
          display: block;
          margin-top: 2px;
          color: var(--deemphasized-text-color);
          font-size: var(--font-size-small);
          font-weight: var(--font-weight-normal, 400);
          line-height: 16px;
        }
        .value {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: var(--spacing-s);
          min-width: 0;
        }
        md-outlined-text-field {
          width: 100%;
          max-width: 6rem;
          min-width: 0;
          --md-outlined-text-field-container-shape: 6px;
          --md-outlined-text-field-outline-color: var(
            --prominent-border-color,
            var(--border-color)
          );
          --md-outlined-text-field-container-height: 36px;
          --md-outlined-field-container-height: 36px;
        }
        .toggle-row .value {
          justify-content: flex-start;
        }
        md-switch {
          flex-shrink: 0;
          /* Reserve half the difference between the touch target and track. */
          padding-inline-end: max(
            0px,
            calc((48px - var(--md-switch-track-width, 52px)) / 2)
          );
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
          --md-filled-button-hover-container-elevation: 0;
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
          --md-outlined-button-outline-color: var(
            --prominent-border-color,
            var(--border-color)
          );
          --md-outlined-button-label-text-color: var(--link-color);
          --md-outlined-button-hover-label-text-color: var(--link-color);
          --md-outlined-button-focus-label-text-color: var(--link-color);
          --md-outlined-button-pressed-label-text-color: var(--link-color);
          --md-outlined-button-hover-state-layer-color: var(--link-color);
          --md-outlined-button-pressed-state-layer-color: var(--link-color);
          --md-sys-color-primary: var(--link-color);
          --md-sys-typescale-label-large-font: var(--font-family);
        }
        /* Dialogs are compact forms, not settings cards. Keep their original
           two-column alignment without the settings page's row dividers. */
        :host(:not([settings-page])) section {
          grid-template-columns: minmax(0, 1fr) minmax(0, 12rem);
          gap: var(--spacing-l);
          min-height: 36px;
          padding: 2px 0;
          border-bottom: 0;
        }
        :host(:not([settings-page])) .title {
          color: var(--deemphasized-text-color);
        }
        :host(:not([settings-page])) md-outlined-text-field {
          max-width: 12rem;
          --md-outlined-text-field-container-height: 32px;
          --md-outlined-field-container-height: 32px;
        }
        @container (max-width: 22rem) {
          :host(:not([settings-page])) section {
            grid-template-columns: minmax(0, 1fr) minmax(0, 6rem);
            gap: var(--spacing-s);
            min-height: 44px;
            padding: 4px 0;
          }
          :host(:not([settings-page])) .value {
            justify-content: flex-end;
          }
          :host(:not([settings-page])) md-outlined-text-field {
            max-width: 6rem;
            --md-outlined-text-field-container-height: 40px;
            --md-outlined-field-container-height: 40px;
          }
        }
        @container (max-width: 44rem) {
          :host([settings-page]) section {
            grid-template-columns: minmax(0, 1fr);
            gap: 8px;
            padding: 10px 0;
          }
          :host([settings-page]) .number-row {
            grid-template-columns: minmax(0, 1fr) minmax(0, 6rem);
            min-height: 48px;
            padding: 6px 0;
          }
          :host([settings-page]) .toggle-row {
            grid-template-columns: minmax(0, 1fr) auto;
            min-height: 48px;
            padding: 6px 0;
          }
          :host([settings-page]) .number-row .value,
          :host([settings-page]) .toggle-row .value {
            justify-content: flex-end;
          }
          :host([settings-page]) md-outlined-text-field {
            --md-outlined-text-field-container-height: 44px;
            --md-outlined-field-container-height: 44px;
          }
          :host([settings-page]) .actions md-filled-button,
          :host([settings-page]) .actions md-outlined-button {
            --md-filled-button-container-height: 44px;
            --md-outlined-button-container-height: 44px;
          }
        }

        :host([settings-page]) .value {
          justify-content: flex-end;
        }
        :host([settings-page]) section:has(md-switch) .value,
        :host([settings-page]) .toggle-row .value {
          justify-content: flex-end;
          padding-inline-end: 4px;
          box-sizing: border-box;
        }
        @container (max-width: 44rem) {
          :host([settings-page]) .value {
            justify-content: flex-start;
          }
          :host([settings-page]) section:has(md-switch) .value,
          :host([settings-page]) .toggle-row .value,
          :host([settings-page]) .number-row .value {
            justify-content: flex-end;
          }
        }
      `,
    ];
  }

  override render() {
    return html`
      <div id="editPreferences" class="gr-form-styles">
        <section class="number-row">
          <label for="editTabWidth" class="title">
            Tab width
            ${this.renderDescription('Number of spaces used to display a tab.')}
          </label>
          <span class="value">
            <md-outlined-text-field
              id="editTabWidth"
              aria-label="Tab width"
              class="showBlueFocusBorder"
              type="number"
              step="1"
              .value=${live(convertToString(this.editPrefs?.tab_size))}
              @input=${this.handleEditTabWidthInput}
              @beforeinput=${(e: InputEvent) => {
                const data = e.data;
                if (data && !/^[0-9]*$/.test(data)) e.preventDefault();
              }}
            ></md-outlined-text-field>
          </span>
        </section>
        <section class="number-row">
          <label for="editColumns" class="title">
            Columns
            ${this.renderDescription('Preferred line length in the editor.')}
          </label>
          <span class="value">
            <md-outlined-text-field
              id="editColumns"
              aria-label="Columns"
              class="showBlueFocusBorder"
              type="number"
              step="1"
              .value=${live(convertToString(this.editPrefs?.line_length))}
              @input=${this.handleEditLineLengthInput}
              @beforeinput=${(e: InputEvent) => {
                const data = e.data;
                if (data && !/^[0-9]*$/.test(data)) e.preventDefault();
              }}
            ></md-outlined-text-field>
          </span>
        </section>
        <section class="number-row">
          <label for="editIndentUnit" class="title">
            Indent unit
            ${this.renderDescription(
              'Number of spaces used for each indentation level.'
            )}
          </label>
          <span class="value">
            <md-outlined-text-field
              id="editIndentUnit"
              aria-label="Indent unit"
              class="showBlueFocusBorder"
              type="number"
              step="1"
              .value=${live(convertToString(this.editPrefs?.indent_unit))}
              @input=${this.handleEditIndentUnitInput}
              @beforeinput=${(e: InputEvent) => {
                const data = e.data;
                if (data && !/^[0-9]*$/.test(data)) e.preventDefault();
              }}
            ></md-outlined-text-field>
          </span>
        </section>
        <section class="toggle-row">
          <label for="editSyntaxHighlighting" class="title">
            Syntax highlighting
            ${this.renderDescription(
              'Use syntax colours for supported file types.'
            )}
          </label>
          <span class="value">
            <md-switch
              id="editSyntaxHighlighting"
              aria-label="Syntax highlighting"
              .selected=${live(!!this.editPrefs?.syntax_highlighting)}
              @change=${this.handleEditSyntaxHighlightingChanged}
            ></md-switch>
          </span>
        </section>
        <section class="toggle-row">
          <label for="editShowTabs" class="title">
            Show tabs
            ${this.renderDescription('Show tab characters in the editor.')}
          </label>
          <span class="value">
            <md-switch
              id="editShowTabs"
              aria-label="Show tabs"
              .selected=${live(!!this.editPrefs?.show_tabs)}
              @change=${this.handleEditShowTabsChanged}
            ></md-switch>
          </span>
        </section>
        <section class="toggle-row">
          <label for="editShowTrailingWhitespaceInput" class="title">
            Show trailing whitespace
            ${this.renderDescription('Highlight trailing whitespace.')}
          </label>
          <span class="value">
            <md-switch
              id="editShowTrailingWhitespaceInput"
              aria-label="Show trailing whitespace"
              .selected=${live(!!this.editPrefs?.show_whitespace_errors)}
              @change=${this.handleEditShowTrailingWhitespaceTap}
            ></md-switch>
          </span>
        </section>
        <section class="toggle-row">
          <label for="showMatchBrackets" class="title">
            Match brackets
            ${this.renderDescription(
              'Highlight matching brackets near the cursor.'
            )}
          </label>
          <span class="value">
            <md-switch
              id="showMatchBrackets"
              aria-label="Match brackets"
              .selected=${live(!!this.editPrefs?.match_brackets)}
              @change=${this.handleMatchBracketsChanged}
            ></md-switch>
          </span>
        </section>
        <section class="toggle-row">
          <label for="editShowLineWrapping" class="title">
            Line wrapping
            ${this.renderDescription('Wrap long lines to fit the editor.')}
          </label>
          <span class="value">
            <md-switch
              id="editShowLineWrapping"
              aria-label="Line wrapping"
              .selected=${live(!!this.editPrefs?.line_wrapping)}
              @change=${this.handleEditLineWrappingChanged}
            ></md-switch>
          </span>
        </section>
        <section class="toggle-row">
          <label for="showIndentWithTabs" class="title">
            Indent with tabs
            ${this.renderDescription(
              'Use tabs instead of spaces for indentation.'
            )}
          </label>
          <span class="value">
            <md-switch
              id="showIndentWithTabs"
              aria-label="Indent with tabs"
              .selected=${live(!!this.editPrefs?.indent_with_tabs)}
              @change=${this.handleIndentWithTabsChanged}
            ></md-switch>
          </span>
        </section>
        <section class="toggle-row">
          <label for="showAutoCloseBrackets" class="title">
            Auto close brackets
            ${this.renderDescription(
              'Insert matching closing brackets automatically.'
            )}
          </label>
          <span class="value">
            <md-switch
              id="showAutoCloseBrackets"
              aria-label="Auto close brackets"
              .selected=${live(!!this.editPrefs?.auto_close_brackets)}
              @change=${this.handleAutoCloseBracketsChanged}
            ></md-switch>
          </span>
        </section>
      </div>
      ${this.settingsPage ? this.renderActions() : nothing}
    `;
  }

  private renderDescription(description: string) {
    return this.settingsPage
      ? html`<span class="preference-description">${description}</span>`
      : nothing;
  }

  private renderActions() {
    return html`
      <div class="actions">
        <md-filled-button
          id="saveEditPrefs"
          ?disabled=${!this.hasUnsavedChanges()}
          @click=${() => this.save()}
        >
          <gr-icon icon="check" slot="icon" aria-hidden="true"></gr-icon>
          Save Changes
        </md-filled-button>
        <md-outlined-button
          id="resetEditPrefs"
          ?disabled=${!this.hasUnsavedChanges()}
          @click=${() => this.reset()}
        >
          <gr-icon icon="refresh" slot="icon" aria-hidden="true"></gr-icon>
          Reset
        </md-outlined-button>
      </div>
    `;
  }

  // private but used in test
  hasUnsavedChanges() {
    // We have to wrap boolean values in Boolean() to ensure undefined values
    // use false rather than undefined.
    return (
      this.originalEditPrefs?.tab_size !== this.editPrefs?.tab_size ||
      this.originalEditPrefs?.line_length !== this.editPrefs?.line_length ||
      this.originalEditPrefs?.indent_unit !== this.editPrefs?.indent_unit ||
      Boolean(this.originalEditPrefs?.syntax_highlighting) !==
        Boolean(this.editPrefs?.syntax_highlighting) ||
      Boolean(this.originalEditPrefs?.show_tabs) !==
        Boolean(this.editPrefs?.show_tabs) ||
      Boolean(this.originalEditPrefs?.show_whitespace_errors) !==
        Boolean(this.editPrefs?.show_whitespace_errors) ||
      Boolean(this.originalEditPrefs?.match_brackets) !==
        Boolean(this.editPrefs?.match_brackets) ||
      Boolean(this.originalEditPrefs?.line_wrapping) !==
        Boolean(this.editPrefs?.line_wrapping) ||
      Boolean(this.originalEditPrefs?.indent_with_tabs) !==
        Boolean(this.editPrefs?.indent_with_tabs) ||
      Boolean(this.originalEditPrefs?.auto_close_brackets) !==
        Boolean(this.editPrefs?.auto_close_brackets)
    );
  }

  reset() {
    if (!this.originalEditPrefs) return;
    this.editPrefs = {...this.originalEditPrefs};
    this.notifyChanged();
  }

  async save() {
    if (!this.editPrefs) return;
    await this.getUserModel().updateEditPreference(this.editPrefs);
    this.notifyChanged();
  }

  private notifyChanged() {
    this.requestUpdate();
    fire(this, 'has-unsaved-changes-changed', {
      value: this.hasUnsavedChanges(),
    });
  }

  private readonly handleEditTabWidthInput = () => {
    if (!this.editPrefs) return;
    this.editPrefs.tab_size = Number(this.editTabWidth!.value);
    this.notifyChanged();
  };

  private readonly handleEditLineLengthInput = () => {
    if (!this.editPrefs) return;
    this.editPrefs.line_length = Number(this.editColumns!.value);
    this.notifyChanged();
  };

  private readonly handleEditIndentUnitInput = () => {
    if (!this.editPrefs) return;
    this.editPrefs.indent_unit = Number(this.editIndentUnit!.value);
    this.notifyChanged();
  };

  private readonly handleEditSyntaxHighlightingChanged = () => {
    if (!this.editPrefs) return;
    this.editPrefs.syntax_highlighting = this.editSyntaxHighlighting!.selected;
    this.notifyChanged();
  };

  // private but used in test
  readonly handleEditShowTabsChanged = () => {
    if (!this.editPrefs) return;
    this.editPrefs.show_tabs = this.editShowTabs!.selected;
    this.notifyChanged();
  };

  private readonly handleEditShowTrailingWhitespaceTap = () => {
    if (!this.editPrefs) return;
    this.editPrefs.show_whitespace_errors =
      this.editShowTrailingWhitespaceInput!.selected;
    this.notifyChanged();
  };

  private readonly handleMatchBracketsChanged = () => {
    if (!this.editPrefs) return;
    this.editPrefs.match_brackets = this.showMatchBrackets!.selected;
    this.notifyChanged();
  };

  private readonly handleEditLineWrappingChanged = () => {
    if (!this.editPrefs) return;
    this.editPrefs.line_wrapping = this.editShowLineWrapping!.selected;
    this.notifyChanged();
  };

  private readonly handleIndentWithTabsChanged = () => {
    if (!this.editPrefs) return;
    this.editPrefs.indent_with_tabs = this.showIndentWithTabs!.selected;
    this.notifyChanged();
  };

  private readonly handleAutoCloseBracketsChanged = () => {
    if (!this.editPrefs) return;
    this.editPrefs.auto_close_brackets = this.showAutoCloseBrackets!.selected;
    this.notifyChanged();
  };
}

declare global {
  interface HTMLElementEventMap {
    'has-unsaved-changes-changed': ValueChangedEvent<boolean>;
  }
  interface HTMLElementTagNameMap {
    'gr-edit-preferences': GrEditPreferences;
  }
}
