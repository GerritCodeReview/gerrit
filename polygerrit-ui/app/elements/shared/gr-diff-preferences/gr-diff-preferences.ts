/**
 * @license
 * Copyright 2016 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {
  DiffPreferencesInfo,
  DiffResponsiveMode,
  IgnoreWhitespaceType,
} from '../../../types/diff';
import {when} from 'lit/directives/when.js';
import '@material/web/select/outlined-select';
import '@material/web/select/select-option';
import {MdOutlinedSelect} from '@material/web/select/outlined-select';
import '@material/web/checkbox/checkbox';
import {MdCheckbox} from '@material/web/checkbox/checkbox';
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

@customElement('gr-diff-preferences')
export class GrDiffPreferences extends LitElement {
  @query('#columnsInput') private columnsInput?: MdOutlinedTextField;

  @query('#tabSizeInput') private tabSizeInput?: MdOutlinedTextField;

  @query('#fontSizeInput') private fontSizeInput?: MdOutlinedTextField;

  @query('#showTabsInput') private showTabsInput?: MdSwitch;

  @query('#showTrailingWhitespaceInput')
  private showTrailingWhitespaceInput?: MdSwitch;

  @query('#syntaxHighlightInput') private syntaxHighlightInput?: MdSwitch;

  @query('#automaticReviewInput') private automaticReviewInput?: MdSwitch;

  @query('#lineWrappingInput') private lineWrappingInput?: MdCheckbox;

  // Used in gr-diff-preferences-dialog
  @query('#contextSelect') contextSelect?: MdOutlinedSelect;

  // The settings page owns its own actions; the dialog supplies Save and Cancel.
  @property({type: Boolean, reflect: true, attribute: 'settings-page'})
  settingsPage = false;

  @state() diffPrefs?: DiffPreferencesInfo;

  @state() private originalDiffPrefs?: DiffPreferencesInfo;

  readonly getUserModel = resolve(this, userModelToken);

  constructor() {
    super();
    subscribe(
      this,
      () => this.getUserModel().diffPreferences$,
      preferences => {
        if (!preferences) return;
        this.originalDiffPrefs = preferences;
        this.diffPrefs = {...preferences};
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
        #diffPreferences {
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
        md-outlined-select {
          width: 100%;
          max-width: 18rem;
          min-width: 0;
          --md-outlined-select-text-field-container-shape: 6px;
          --md-outlined-select-text-field-outline-color: var(
            --prominent-border-color,
            var(--border-color)
          );
          --md-outlined-select-text-field-container-height: 36px;
          --md-outlined-field-container-height: 36px;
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
        :host(:not([settings-page])) md-outlined-select {
          max-width: 12rem;
          --md-outlined-select-text-field-container-height: 32px;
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
          :host(:not([settings-page]))
            section:not(.number-row):not(.toggle-row) {
            grid-template-columns: minmax(0, 1fr);
          }
          :host(:not([settings-page])) md-outlined-select {
            max-width: 100%;
            --md-outlined-select-text-field-container-height: 40px;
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
          :host([settings-page]) md-outlined-select {
            max-width: 22rem;
            --md-outlined-select-text-field-container-height: 44px;
            --md-outlined-field-container-height: 44px;
          }
          :host([settings-page]) .actions md-filled-button,
          :host([settings-page]) .actions md-outlined-button {
            --md-filled-button-container-height: 44px;
            --md-outlined-button-container-height: 44px;
          }
        }
        /* Keep ordinary settings compact on phones. Paired controls and
           very narrow containers retain the stacked layout. */
        @container (min-width: 18rem) and (max-width: 44rem) {
          :host([settings-page]) section:has(md-outlined-select) {
            grid-template-columns: minmax(0, 1fr) minmax(0, 50%);
            gap: 12px;
            padding: 6px 0;
            min-height: 48px;
          }
          :host([settings-page]) section:has(md-outlined-select) .value {
            justify-content: flex-end;
          }
          :host([settings-page])
            section:has(md-outlined-select)
            md-outlined-select {
            max-width: 18rem;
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
      <div id="diffPreferences" class="gr-form-styles">
        <section>
          <label for="contextSelect" class="title">
            Context
            ${this.renderDescription(
              'Number of unchanged lines shown around each change.'
            )}
          </label>
          <span class="value">
            <md-outlined-select
              id="contextSelect"
              aria-label="Context"
              value=${convertToString(this.diffPrefs?.context)}
              @change=${(event: Event) => {
                if (!this.diffPrefs) return;
                const select = event.target as MdOutlinedSelect;
                this.diffPrefs.context = Number(select.value);
                this.requestUpdate();
                this.notifyChanged();
              }}
            >
              <md-select-option value="3">
                <div slot="headline">3 lines</div>
              </md-select-option>
              <md-select-option value="10">
                <div slot="headline">10 lines</div>
              </md-select-option>
              <md-select-option value="25">
                <div slot="headline">25 lines</div>
              </md-select-option>
              <md-select-option value="50">
                <div slot="headline">50 lines</div>
              </md-select-option>
              <md-select-option value="75">
                <div slot="headline">75 lines</div>
              </md-select-option>
              <md-select-option value="100">
                <div slot="headline">100 lines</div>
              </md-select-option>
              <md-select-option value="-1">
                <div slot="headline">Whole file</div>
              </md-select-option>
            </md-outlined-select>
          </span>
        </section>
        ${when(
          this.diffPrefs?.responsive_mode !== undefined,
          () => html` <section>
            <label for="lineWrappingSelect" class="title">
              Fit to screen
              ${this.renderDescription(
                'Adjust the diff width to fit the available screen.'
              )}
            </label>
            <span class="value">
              <md-outlined-select
                id="lineWrappingSelect"
                aria-label="Fit to screen"
                value=${this.getResponsiveModeValue()}
                @change=${this.handleResponsiveModeChange}
              >
                <md-select-option value="NONE">
                  <div slot="headline">None</div>
                </md-select-option>
                <md-select-option value="SHRINK_ONLY">
                  <div slot="headline">Shrink only</div>
                </md-select-option>
                <md-select-option value="FULL_RESPONSIVE">
                  <div slot="headline">Full responsive</div>
                </md-select-option>
              </md-outlined-select>
            </span>
          </section>`,
          () => html` <section class="toggle-row">
            <label for="lineWrappingInput" class="title">
              Fit to screen
              ${this.renderDescription(
                'Wrap long lines to fit the available screen.'
              )}
            </label>
            <span class="value">
              <md-checkbox
                id="lineWrappingInput"
                aria-label="Fit to screen"
                .checked=${live(!!this.diffPrefs?.line_wrapping)}
                @change=${this.handleLineWrappingTap}
              ></md-checkbox>
            </span>
          </section>`
        )}
        <section class="number-row">
          <label for="columnsInput" class="title">
            Diff width
            ${this.renderDescription(
              'Preferred number of characters per line in the diff.'
            )}
          </label>
          <span class="value">
            <md-outlined-text-field
              id="columnsInput"
              aria-label="Diff width"
              class="showBlueFocusBorder"
              type="number"
              step="1"
              .value=${live(convertToString(this.diffPrefs?.line_length))}
              @input=${this.handleDiffLineLengthInput}
              @beforeinput=${(e: InputEvent) => {
                const data = e.data;
                if (data && !/^[0-9]*$/.test(data)) e.preventDefault();
              }}
            ></md-outlined-text-field>
          </span>
        </section>
        <section class="number-row">
          <label for="tabSizeInput" class="title">
            Tab width
            ${this.renderDescription('Number of spaces used to display a tab.')}
          </label>
          <span class="value">
            <md-outlined-text-field
              id="tabSizeInput"
              aria-label="Tab width"
              class="showBlueFocusBorder"
              type="number"
              step="1"
              .value=${live(convertToString(this.diffPrefs?.tab_size))}
              @input=${this.handleDiffTabSizeInput}
              @beforeinput=${(e: InputEvent) => {
                const data = e.data;
                if (data && !/^[0-9]*$/.test(data)) e.preventDefault();
              }}
            ></md-outlined-text-field>
          </span>
        </section>
        <section class="number-row">
          <label for="fontSizeInput" class="title">
            Font size
            ${this.renderDescription('Text size in the diff, in pixels.')}
          </label>
          <span class="value">
            <md-outlined-text-field
              id="fontSizeInput"
              aria-label="Font size"
              class="showBlueFocusBorder"
              type="number"
              step="1"
              .value=${live(convertToString(this.diffPrefs?.font_size))}
              @input=${this.handleDiffFontSizeInput}
              @beforeinput=${(e: InputEvent) => {
                const data = e.data;
                if (data && !/^[0-9]*$/.test(data)) e.preventDefault();
              }}
            ></md-outlined-text-field>
          </span>
        </section>
        <section class="toggle-row">
          <label for="showTabsInput" class="title">
            Show tabs
            ${this.renderDescription('Show tab characters in the diff.')}
          </label>
          <span class="value">
            <md-switch
              id="showTabsInput"
              aria-label="Show tabs"
              .selected=${live(!!this.diffPrefs?.show_tabs)}
              @change=${this.handleShowTabsTap}
            ></md-switch>
          </span>
        </section>
        <section class="toggle-row">
          <label for="showTrailingWhitespaceInput" class="title">
            Show trailing whitespace
            ${this.renderDescription('Highlight trailing whitespace.')}
          </label>
          <span class="value">
            <md-switch
              id="showTrailingWhitespaceInput"
              aria-label="Show trailing whitespace"
              .selected=${live(!!this.diffPrefs?.show_whitespace_errors)}
              @change=${this.handleShowTrailingWhitespaceTap}
            ></md-switch>
          </span>
        </section>
        <section class="toggle-row">
          <label for="syntaxHighlightInput" class="title">
            Syntax highlighting
            ${this.renderDescription(
              'Use syntax colours for supported file types.'
            )}
          </label>
          <span class="value">
            <md-switch
              id="syntaxHighlightInput"
              aria-label="Syntax highlighting"
              .selected=${live(!!this.diffPrefs?.syntax_highlighting)}
              @change=${this.handleSyntaxHighlightTap}
            ></md-switch>
          </span>
        </section>
        <section class="toggle-row">
          <label for="automaticReviewInput" class="title">
            Automatically mark viewed files reviewed
            ${this.renderDescription(
              'Mark files as reviewed when you view them.'
            )}
          </label>
          <span class="value">
            <md-switch
              id="automaticReviewInput"
              aria-label="Automatically mark viewed files reviewed"
              .selected=${live(!this.diffPrefs?.manual_review)}
              @change=${this.handleAutomaticReviewTap}
            ></md-switch>
          </span>
        </section>
        <section>
          <label for="ignoreWhiteSpace" class="title">
            Ignore Whitespace
            ${this.renderDescription(
              'Choose which whitespace differences to ignore.'
            )}
          </label>
          <span class="value">
            <md-outlined-select
              id="ignoreWhiteSpace"
              aria-label="Ignore Whitespace"
              value=${convertToString(this.diffPrefs?.ignore_whitespace)}
              @change=${(event: Event) => {
                if (!this.diffPrefs) return;
                const select = event.target as MdOutlinedSelect;
                this.diffPrefs.ignore_whitespace =
                  select.value as IgnoreWhitespaceType;
                this.requestUpdate();
                this.notifyChanged();
              }}
            >
              <md-select-option value="IGNORE_NONE">
                <div slot="headline">None</div>
              </md-select-option>
              <md-select-option value="IGNORE_TRAILING">
                <div slot="headline">Trailing</div>
              </md-select-option>
              <md-select-option value="IGNORE_LEADING_AND_TRAILING">
                <div slot="headline">Leading &amp; trailing</div>
              </md-select-option>
              <md-select-option value="IGNORE_ALL">
                <div slot="headline">All</div>
              </md-select-option>
            </md-outlined-select>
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
          id="saveDiffPrefs"
          ?disabled=${!this.hasUnsavedChanges()}
          @click=${() => this.save()}
        >
          <gr-icon icon="check" slot="icon" aria-hidden="true"></gr-icon>
          Save Changes
        </md-filled-button>
        <md-outlined-button
          id="resetDiffPrefs"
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
      this.originalDiffPrefs?.line_length !== this.diffPrefs?.line_length ||
      this.originalDiffPrefs?.tab_size !== this.diffPrefs?.tab_size ||
      this.originalDiffPrefs?.font_size !== this.diffPrefs?.font_size ||
      Boolean(this.originalDiffPrefs?.show_tabs) !==
        Boolean(this.diffPrefs?.show_tabs) ||
      Boolean(this.originalDiffPrefs?.show_whitespace_errors) !==
        Boolean(this.diffPrefs?.show_whitespace_errors) ||
      Boolean(this.originalDiffPrefs?.syntax_highlighting) !==
        Boolean(this.diffPrefs?.syntax_highlighting) ||
      Boolean(this.originalDiffPrefs?.manual_review) !==
        Boolean(this.diffPrefs?.manual_review) ||
      Boolean(this.originalDiffPrefs?.line_wrapping) !==
        Boolean(this.diffPrefs?.line_wrapping) ||
      this.originalDiffPrefs?.context !== this.diffPrefs?.context ||
      this.originalDiffPrefs?.responsive_mode !==
        this.diffPrefs?.responsive_mode ||
      this.originalDiffPrefs?.ignore_whitespace !==
        this.diffPrefs?.ignore_whitespace
    );
  }

  reset() {
    if (!this.originalDiffPrefs) return;
    this.diffPrefs = {...this.originalDiffPrefs};
    this.notifyChanged();
  }

  async save() {
    if (!this.diffPrefs) return;
    await this.getUserModel().updateDiffPreference(this.diffPrefs);
    this.notifyChanged();
  }

  private notifyChanged() {
    this.requestUpdate();
    fire(this, 'has-unsaved-changes-changed', {
      value: this.hasUnsavedChanges(),
    });
  }

  private readonly handleDiffLineLengthInput = () => {
    if (!this.diffPrefs) return;
    this.diffPrefs.line_length = Number(this.columnsInput!.value);
    this.notifyChanged();
  };

  private readonly handleDiffTabSizeInput = () => {
    if (!this.diffPrefs) return;
    this.diffPrefs.tab_size = Number(this.tabSizeInput!.value);
    this.notifyChanged();
  };

  private readonly handleDiffFontSizeInput = () => {
    if (!this.diffPrefs) return;
    this.diffPrefs.font_size = Number(this.fontSizeInput!.value);
    this.notifyChanged();
  };

  private readonly handleShowTabsTap = () => {
    if (!this.diffPrefs) return;
    this.diffPrefs.show_tabs = this.showTabsInput!.selected;
    this.notifyChanged();
  };

  // private but used in test
  readonly handleShowTrailingWhitespaceTap = () => {
    if (!this.diffPrefs) return;
    this.diffPrefs.show_whitespace_errors =
      this.showTrailingWhitespaceInput!.selected;
    this.notifyChanged();
  };

  private readonly handleSyntaxHighlightTap = () => {
    if (!this.diffPrefs) return;
    this.diffPrefs.syntax_highlighting = this.syntaxHighlightInput!.selected;
    this.notifyChanged();
  };

  private readonly handleAutomaticReviewTap = () => {
    if (!this.diffPrefs) return;
    this.diffPrefs.manual_review = !this.automaticReviewInput!.selected;
    this.notifyChanged();
  };

  private readonly handleLineWrappingTap = () => {
    if (!this.diffPrefs) return;
    this.diffPrefs.line_wrapping = this.lineWrappingInput!.checked;
    this.notifyChanged();
  };

  private getResponsiveModeValue() {
    if (this.diffPrefs?.responsive_mode) return this.diffPrefs.responsive_mode;
    return this.diffPrefs?.line_wrapping ? 'FULL_RESPONSIVE' : 'NONE';
  }

  private readonly handleResponsiveModeChange = (e: Event) => {
    if (!this.diffPrefs) return;
    const select = e.target as MdOutlinedSelect;
    this.diffPrefs.responsive_mode = select.value as DiffResponsiveMode;
    // Keep line_wrapping in sync for backward compatibility.
    this.diffPrefs.line_wrapping = select.value === 'FULL_RESPONSIVE';
    this.requestUpdate();
    this.notifyChanged();
  };
}

declare global {
  interface HTMLElementEventMap {
    'has-unsaved-changes-changed': ValueChangedEvent<boolean>;
  }
  interface HTMLElementTagNameMap {
    'gr-diff-preferences': GrDiffPreferences;
  }
}
