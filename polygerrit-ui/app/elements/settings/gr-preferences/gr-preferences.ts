/**
 * @license
 * Copyright 2024 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '@material/web/button/filled-button';
import '@material/web/button/outlined-button';
import '../../shared/gr-icon/gr-icon';
import {AccountDetailInfo, PreferencesInput} from '../../../types/common';
import {sharedStyles} from '../../../styles/shared-styles';
import {css, html, LitElement, nothing} from 'lit';
import {customElement, query, state} from 'lit/decorators.js';
import {convertToString} from '../../../utils/string-util';
import {subscribe} from '../../lit/subscription-controller';
import {resolve} from '../../../models/dependency';
import {userModelToken} from '../../../models/user/user-model';
import {
  AppTheme,
  DateFormat,
  DefaultBase,
  DiffViewMode,
  EmailFormat,
  EmailStrategy,
  TimeFormat,
} from '../../../constants/constants';
import {getAppContext} from '../../../services/app-context';
import {KnownExperimentId} from '../../../services/flags/flags';
import {areNotificationsEnabled} from '../../../utils/worker-util';
import {getDocUrl} from '../../../utils/url-util';
import {configModelToken} from '../../../models/config/config-model';
import {SuggestionsProvider} from '../../../api/suggestions';
import {pluginLoaderToken} from '../../shared/gr-js-api-interface/gr-plugin-loader';
import '@material/web/switch/switch';
import {MdSwitch} from '@material/web/switch/switch';
import {materialStyles} from '../../../styles/gr-material-styles';
import '@material/web/select/outlined-select';
import {MdOutlinedSelect} from '@material/web/select/outlined-select';
import '@material/web/select/select-option';

const EMAIL_NOTIFICATIONS_DESCRIPTION =
  'When to send email notifications about updates to changes.';
const BROWSER_NOTIFICATIONS_DESCRIPTION =
  'Show notifications in this browser for new attention changes.';

/**
 * This provides an interface to show settings for a user profile
 * as defined in PreferencesInfo.
 */
@customElement('gr-preferences')
export class GrPreferences extends LitElement {
  @query('#allowBrowserNotifications')
  allowBrowserNotifications?: MdSwitch;

  @query('#allowSuggestCodeWhileCommenting')
  allowSuggestCodeWhileCommenting?: MdSwitch;

  @query('#allowAiCommentAutocompletion')
  allowAiCommentAutocompletion?: MdSwitch;

  @query('#relativeDateInChangeTable')
  relativeDateInChangeTable!: MdSwitch;

  @query('#showSizeBarsInFileList')
  showSizeBarsInFileList!: MdSwitch;

  @query('#publishCommentsOnPush')
  publishCommentsOnPush!: MdSwitch;

  @query('#workInProgressByDefault')
  workInProgressByDefault!: MdSwitch;

  @query('#disableKeyboardShortcuts')
  disableKeyboardShortcuts!: MdSwitch;

  @query('#disableTokenHighlighting')
  disableTokenHighlighting!: MdSwitch;

  @query('#insertSignedOff')
  insertSignedOff!: MdSwitch;

  @state() prefs?: PreferencesInput;

  @state() private originalPrefs?: PreferencesInput;

  @state() account?: AccountDetailInfo;

  @state() private docsBaseUrl = '';

  @state() suggestionsProvider?: SuggestionsProvider;

  readonly getUserModel = resolve(this, userModelToken);

  private readonly getConfigModel = resolve(this, configModelToken);

  private readonly getPluginLoader = resolve(this, pluginLoaderToken);

  // private but used in test
  readonly flagsService = getAppContext().flagsService;

  constructor() {
    super();
    subscribe(
      this,
      () => this.getUserModel().preferences$,
      prefs => {
        this.originalPrefs = prefs;
        this.prefs = {...prefs};
      }
    );
    subscribe(
      this,
      () => this.getUserModel().account$,
      acc => {
        this.account = acc;
      }
    );
    subscribe(
      this,
      () => this.getConfigModel().docsBaseUrl$,
      docsBaseUrl => (this.docsBaseUrl = docsBaseUrl)
    );
    subscribe(
      this,
      () => this.getPluginLoader().pluginsModel.suggestionsPlugins$,
      // We currently support results from only 1 provider.
      suggestionsPlugins =>
        (this.suggestionsProvider = suggestionsPlugins?.[0]?.provider)
    );
  }

  static override get styles() {
    return [
      sharedStyles,
      materialStyles,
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
        p {
          color: var(--deemphasized-text-color);
          margin-bottom: var(--spacing-l);
        }
        fieldset {
          border: 0;
          margin: 0;
          padding: 0;
          min-width: 0;
        }
        :host {
          display: block;
          min-width: 0;
          container-type: inline-size;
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
        /* Long selected values need room for the text and trailing icon. */
        #themeSelect,
        #emailNotificationsSelect {
          max-width: 22rem;
        }
        #dateTimeFormatSelect {
          flex: 1 1 17rem;
          max-width: 19rem;
        }
        #timeFormatSelect {
          flex: 0 0 auto;
          width: 9rem;
          max-width: 100%;
        }
        .toggle-row .value,
        section:has(md-switch) .value {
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
        @container (max-width: 44rem) {
          section {
            grid-template-columns: minmax(0, 1fr);
            gap: 8px;
            padding: 10px 0;
          }
          section:has(md-switch) {
            grid-template-columns: minmax(0, 1fr) auto;
            min-height: 48px;
            padding: 6px 0;
          }
          section:has(md-switch) .value {
            justify-content: flex-end;
          }
          md-outlined-select {
            max-width: 22rem;
            --md-outlined-select-text-field-container-height: 44px;
            --md-outlined-field-container-height: 44px;
          }
          /* Date and time are independent controls. Wrap the whole control,
             not its selected value, when the pair cannot fit. */
          section:has(#dateTimeFormatSelect) .value {
            max-width: 28rem;
            gap: 8px;
          }
          #dateTimeFormatSelect {
            flex: 1 1 17rem;
            max-width: 100%;
          }
          #timeFormatSelect {
            width: 9rem;
          }
          .actions md-filled-button,
          .actions md-outlined-button {
            --md-filled-button-container-height: 44px;
            --md-outlined-button-container-height: 44px;
          }
        }
        /* Keep ordinary settings compact on phones. Paired controls and
           very narrow containers retain the stacked layout. */
        @container (min-width: 18rem) and (max-width: 44rem) {
          section:has(md-outlined-select):not(
              :has(#dateTimeFormatSelect, #emailNotificationsSelect)
            ) {
            grid-template-columns: minmax(0, 1fr) minmax(0, 50%);
            gap: 12px;
            padding: 6px 0;
            min-height: 48px;
          }
          section:has(md-outlined-select):not(
              :has(#dateTimeFormatSelect, #emailNotificationsSelect)
            )
            .value {
            justify-content: flex-end;
          }
          section:has(md-outlined-select):not(
              :has(#dateTimeFormatSelect, #emailNotificationsSelect)
            )
            md-outlined-select {
            max-width: 18rem;
          }
        }

        h2 {
          display: flex;
          align-items: center;
          gap: 8px;
          font-family: var(--header-font-family);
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

        .value {
          justify-content: flex-end;
        }
        section:has(md-switch) .value,
        .toggle-row .value {
          justify-content: flex-end;
          padding-inline-end: 4px;
          box-sizing: border-box;
        }
        @container (max-width: 44rem) {
          .value {
            justify-content: flex-start;
          }
          section:has(md-switch) .value,
          .toggle-row .value,
          .number-row .value {
            justify-content: flex-end;
          }
        }

        h2 {
          margin-bottom: 0;
          padding: 14px var(--settings-card-padding, 0px) 4px;
        }
        h2 + p {
          background: var(--settings-card-header-background, transparent);
          margin-inline: calc(-1 * var(--settings-card-padding, 0px));
          padding: 0 var(--settings-card-padding, 0px) 16px;
          padding-inline-start: calc(var(--settings-card-padding, 0px) + 30px);
          border-bottom: 1px solid var(--border-color);
        }
      `,
    ];
  }

  override render() {
    return html`
      <h2 id="Preferences" class=${this.hasUnsavedChanges() ? 'edited' : ''}>
        <gr-icon icon="tune" aria-hidden="true"></gr-icon>
        <span class="editable-heading-title">
          Preferences<span
            class="unsaved-marker"
            role="img"
            aria-label="Unsaved changes"
            >*</span
          >
        </span>
      </h2>
      <p>General preferences for your code review experience.</p>
      <fieldset id="preferences">
        <div class="gr-form-styles">
          <section>
            <label class="title" for="themeSelect">
              Theme
              <span class="preference-description"
                >Color theme of the user interface.</span
              >
            </label>
            <span class="value">
              <md-outlined-select
                id="themeSelect"
                aria-label="Theme"
                value=${this.prefs?.theme ?? AppTheme.AUTO}
                @change=${(event: Event) => {
                  const select = event.target as MdOutlinedSelect;
                  if (!this.prefs) return;
                  this.prefs.theme = select.value as AppTheme;
                  this.requestUpdate();
                }}
              >
                <md-select-option value="AUTO">
                  <div slot="headline">Auto (based on OS prefs)</div>
                </md-select-option>
                <md-select-option value="LIGHT">
                  <div slot="headline">Light</div>
                </md-select-option>
                <md-select-option value="DARK">
                  <div slot="headline">Dark</div>
                </md-select-option>
              </md-outlined-select>
            </span>
          </section>
          <section>
            <label class="title" for="changesPerPageSelect">
              Changes per page
              <span class="preference-description"
                >Number of changes to display on a single page.</span
              >
            </label>
            <span class="value">
              <md-outlined-select
                id="changesPerPageSelect"
                aria-label="Changes per page"
                value=${convertToString(this.prefs?.changes_per_page)}
                @change=${(event: Event) => {
                  const select = event.target as MdOutlinedSelect;
                  if (!this.prefs) return;
                  this.prefs.changes_per_page = Number(select.value) as
                    | 10
                    | 25
                    | 50
                    | 100;
                  this.requestUpdate();
                }}
              >
                <md-select-option value="10">
                  <div slot="headline">10 rows per page</div>
                </md-select-option>
                <md-select-option value="25">
                  <div slot="headline">25 rows per page</div>
                </md-select-option>
                <md-select-option value="50">
                  <div slot="headline">50 rows per page</div>
                </md-select-option>
                <md-select-option value="100">
                  <div slot="headline">100 rows per page</div>
                </md-select-option>
              </md-outlined-select>
            </span>
          </section>
          <section>
            <label class="title" for="dateTimeFormatSelect">
              Date/time format
              <span class="preference-description"
                >Format for displaying dates and times.</span
              >
            </label>
            <span class="value">
              <md-outlined-select
                id="dateTimeFormatSelect"
                aria-label="Date/time format"
                value=${convertToString(this.prefs?.date_format)}
                @change=${(event: Event) => {
                  const select = event.target as MdOutlinedSelect;
                  if (!this.prefs) return;
                  this.prefs.date_format = select.value as DateFormat;
                  this.requestUpdate();
                }}
              >
                <md-select-option value="STD">
                  <div slot="headline">Jun 3 ; Jun 3, 2016 (STD)</div>
                </md-select-option>
                <md-select-option value="US">
                  <div slot="headline">06/03 ; 06/03/16 (US)</div>
                </md-select-option>
                <md-select-option value="ISO">
                  <div slot="headline">06-03 ; 2016-06-03 (ISO)</div>
                </md-select-option>
                <md-select-option value="EURO">
                  <div slot="headline">3. Jun ; 03.06.2016 (EURO)</div>
                </md-select-option>
                <md-select-option value="UK">
                  <div slot="headline">03/06 ; 03/06/2016 (UK)</div>
                </md-select-option>
              </md-outlined-select>
              <md-outlined-select
                id="timeFormatSelect"
                aria-label="Time format"
                value=${convertToString(this.prefs?.time_format)}
                @change=${(event: Event) => {
                  const select = event.target as MdOutlinedSelect;
                  if (!this.prefs) return;
                  this.prefs.time_format = select.value as TimeFormat;
                  this.requestUpdate();
                }}
              >
                <md-select-option value="HHMM_12">
                  <div slot="headline">4:10 PM</div>
                </md-select-option>
                <md-select-option value="HHMM_24">
                  <div slot="headline">16:10</div>
                </md-select-option>
              </md-outlined-select>
            </span>
          </section>
          <section>
            <label class="title" for="emailNotificationsSelect">
              Email notifications
              <span class="preference-description">
                ${EMAIL_NOTIFICATIONS_DESCRIPTION}
              </span>
            </label>
            <span class="value">
              <md-outlined-select
                id="emailNotificationsSelect"
                aria-label="Email notifications"
                value=${convertToString(this.prefs?.email_strategy)}
                @change=${(event: Event) => {
                  const select = event.target as MdOutlinedSelect;
                  if (!this.prefs) return;
                  this.prefs.email_strategy = select.value as EmailStrategy;
                  this.requestUpdate();
                }}
              >
                <md-select-option value="CC_ON_OWN_COMMENTS">
                  <div slot="headline">Every comment</div>
                </md-select-option>
                <md-select-option value="ENABLED">
                  <div slot="headline">Only comments left by others</div>
                </md-select-option>
                <md-select-option value="ATTENTION_SET_ONLY">
                  <div slot="headline">Only when I am in the attention set</div>
                </md-select-option>
              </md-outlined-select>
            </span>
          </section>
          <section>
            <label class="title" for="emailFormatSelect">
              Email format
              <span class="preference-description"
                >Format for the notification emails.</span
              >
            </label>
            <span class="value">
              <md-outlined-select
                id="emailFormatSelect"
                aria-label="Email format"
                value=${convertToString(this.prefs?.email_format)}
                @change=${(event: Event) => {
                  const select = event.target as MdOutlinedSelect;
                  if (!this.prefs) return;
                  this.prefs.email_format = select.value as EmailFormat;
                  this.requestUpdate();
                }}
              >
                <md-select-option value="HTML_PLAINTEXT">
                  <div slot="headline">HTML and plaintext</div>
                </md-select-option>
                <md-select-option value="PLAINTEXT">
                  <div slot="headline">Plaintext only</div>
                </md-select-option>
              </md-outlined-select>
            </span>
          </section>
          ${this.renderBrowserNotifications()}
          ${this.renderGenerateSuggestionWhenCommenting()}
          ${this.renderAiCommentAutocompletion()}
          <section>
            <label class="title" for="defaultBaseSelect">
              Default Base For Merges
              <span class="preference-description"
                >Choose the default base for merge diffs.</span
              >
            </label>
            <span class="value">
              <md-outlined-select
                id="defaultBaseSelect"
                aria-label="Default Base For Merges"
                value=${convertToString(this.prefs?.default_base_for_merges)}
                @change=${(event: Event) => {
                  const select = event.target as MdOutlinedSelect;
                  if (!this.prefs) return;
                  this.prefs.default_base_for_merges =
                    select.value as DefaultBase;
                  this.requestUpdate();
                }}
              >
                <md-select-option value="AUTO_MERGE">
                  <div slot="headline">Auto Merge</div>
                </md-select-option>
                <md-select-option value="FIRST_PARENT">
                  <div slot="headline">First Parent</div>
                </md-select-option>
              </md-outlined-select>
            </span>
          </section>
          <section class="toggle-row">
            <label class="title" for="relativeDateInChangeTable">
              Show Relative Dates In Changes Table
              <span class="preference-description"
                >Display relative dates instead of absolute dates.</span
              >
            </label>
            <span class="value">
              <md-switch
                id="relativeDateInChangeTable"
                aria-label="Show Relative Dates In Changes Table"
                ?selected=${!!this.prefs?.relative_date_in_change_table}
                @change=${() => {
                  if (!this.prefs) return;
                  this.prefs.relative_date_in_change_table =
                    this.relativeDateInChangeTable.selected;
                  this.requestUpdate();
                }}
              ></md-switch>
            </span>
          </section>
          <section>
            <label class="title" for="diffViewSelect">
              Diff view
              <span class="preference-description"
                >Choose how diffs are displayed.</span
              >
            </label>
            <span class="value">
              <md-outlined-select
                id="diffViewSelect"
                aria-label="Diff view"
                value=${convertToString(this.prefs?.diff_view)}
                @change=${(event: Event) => {
                  const select = event.target as MdOutlinedSelect;
                  if (!this.prefs) return;
                  this.prefs.diff_view = select.value as DiffViewMode;
                  this.requestUpdate();
                }}
              >
                <md-select-option value="SIDE_BY_SIDE">
                  <div slot="headline">Side by side</div>
                </md-select-option>
                <md-select-option value="UNIFIED_DIFF">
                  <div slot="headline">Unified diff</div>
                </md-select-option>
              </md-outlined-select>
            </span>
          </section>
          <section class="toggle-row">
            <label class="title" for="showSizeBarsInFileList"
              >Show size bars in file list</label
            >
            <span class="value">
              <md-switch
                id="showSizeBarsInFileList"
                aria-label="Show size bars in file list"
                ?selected=${!!this.prefs?.size_bar_in_change_table}
                @change=${() => {
                  if (!this.prefs) return;
                  this.prefs.size_bar_in_change_table =
                    this.showSizeBarsInFileList.selected;
                  this.requestUpdate();
                }}
              ></md-switch>
            </span>
          </section>
          <section class="toggle-row">
            <label class="title" for="publishCommentsOnPush"
              >Publish comments on push</label
            >
            <span class="value">
              <md-switch
                id="publishCommentsOnPush"
                aria-label="Publish comments on push"
                ?selected=${!!this.prefs?.publish_comments_on_push}
                @change=${() => {
                  if (!this.prefs) return;
                  this.prefs.publish_comments_on_push =
                    this.publishCommentsOnPush.selected;
                  this.requestUpdate();
                }}
              ></md-switch>
            </span>
          </section>
          <section class="toggle-row">
            <label class="title" for="workInProgressByDefault"
              >Set new changes to "work in progress" by default</label
            >
            <span class="value">
              <md-switch
                id="workInProgressByDefault"
                aria-label='Set new changes to "work in progress" by default'
                ?selected=${!!this.prefs?.work_in_progress_by_default}
                @change=${() => {
                  if (!this.prefs) return;
                  this.prefs.work_in_progress_by_default =
                    this.workInProgressByDefault.selected;
                  this.requestUpdate();
                }}
              ></md-switch>
            </span>
          </section>
          <section class="toggle-row">
            <label class="title" for="disableKeyboardShortcuts"
              >Disable all keyboard shortcuts</label
            >
            <span class="value">
              <md-switch
                id="disableKeyboardShortcuts"
                aria-label="Disable all keyboard shortcuts"
                ?selected=${!!this.prefs?.disable_keyboard_shortcuts}
                @change=${() => {
                  if (!this.prefs) return;
                  this.prefs.disable_keyboard_shortcuts =
                    this.disableKeyboardShortcuts.selected;
                  this.requestUpdate();
                }}
              ></md-switch>
            </span>
          </section>
          <section class="toggle-row">
            <label class="title" for="disableTokenHighlighting"
              >Disable token highlighting on hover</label
            >
            <span class="value">
              <md-switch
                id="disableTokenHighlighting"
                aria-label="Disable token highlighting on hover"
                ?selected=${!!this.prefs?.disable_token_highlighting}
                @change=${() => {
                  if (!this.prefs) return;
                  this.prefs.disable_token_highlighting =
                    this.disableTokenHighlighting.selected;
                  this.requestUpdate();
                }}
              ></md-switch>
            </span>
          </section>
          <section class="toggle-row">
            <label class="title" for="insertSignedOff"
              >Insert Signed-off-by Footer For Inline Edit Changes</label
            >
            <span class="value">
              <md-switch
                id="insertSignedOff"
                aria-label="Insert Signed-off-by Footer For Inline Edit Changes"
                ?selected=${!!this.prefs?.signed_off_by}
                @change=${() => {
                  if (!this.prefs) return;
                  this.prefs.signed_off_by = this.insertSignedOff.selected;
                  this.requestUpdate();
                }}
              ></md-switch>
            </span>
          </section>
        </div>
        <div class="actions">
          <md-filled-button
            id="savePrefs"
            @click=${() => this.save()}
            ?disabled=${!this.hasUnsavedChanges()}
          >
            <gr-icon icon="check" slot="icon" aria-hidden="true"></gr-icon>
            Save Changes
          </md-filled-button>
          <md-outlined-button
            id="resetPrefs"
            @click=${this.reset}
            ?disabled=${!this.hasUnsavedChanges()}
          >
            <gr-icon icon="refresh" slot="icon" aria-hidden="true"></gr-icon>
            Reset
          </md-outlined-button>
        </div>
      </fieldset>
    `;
  }

  // When the experiment is over, move this back to render(),
  // removing this function.
  private renderBrowserNotifications() {
    if (
      !this.flagsService.isEnabled(
        KnownExperimentId.PUSH_NOTIFICATIONS_DEVELOPER
      ) &&
      !areNotificationsEnabled(this.account)
    ) {
      return nothing;
    }
    return html`
      <section id="allowBrowserNotificationsSection">
        <div class="title">
          <label for="allowBrowserNotifications">
            Allow browser notifications
          </label>
          <a
            href=${getDocUrl(
              this.docsBaseUrl,
              'user-attention-set.html#_browser_notifications'
            )}
            target="_blank"
            rel="noopener noreferrer"
          >
            <gr-icon icon="help" title="read documentation"></gr-icon>
          </a>
          <span class="preference-description">
            ${BROWSER_NOTIFICATIONS_DESCRIPTION}
          </span>
        </div>
        <span class="value">
          <md-switch
            id="allowBrowserNotifications"
            aria-label="Allow browser notifications"
            ?selected=${!!this.prefs?.allow_browser_notifications}
            @change=${() => {
              if (!this.prefs) return;
              this.prefs.allow_browser_notifications =
                this.allowBrowserNotifications!.selected;
              this.requestUpdate();
            }}
          ></md-switch>
        </span>
      </section>
    `;
  }

  // When the experiment is over, move this back to render(),
  // removing this function.
  private renderGenerateSuggestionWhenCommenting() {
    if (
      !this.flagsService.isEnabled(KnownExperimentId.ML_SUGGESTED_EDIT_V2) ||
      this.flagsService.isEnabled(
        KnownExperimentId.ML_SUGGESTED_EDIT_UNCHECK_BY_DEFAULT
      ) ||
      !this.suggestionsProvider?.suggestFix
    )
      return nothing;
    return html`
      <section id="allowSuggestCodeWhileCommentingSection">
        <div class="title">
          <label for="allowSuggestCodeWhileCommenting"
            >AI suggested fixes while commenting</label
          >
          <a
            href=${this.suggestionsProvider.getDocumentationLink?.() ||
            getDocUrl(
              this.docsBaseUrl,
              'user-suggest-edits.html#_generate_suggestion'
            )}
            target="_blank"
            rel="noopener noreferrer"
            ><gr-icon icon="help" title="read documentation"></gr-icon
          ></a>
        </div>
        <span class="value">
          <md-switch
            id="allowSuggestCodeWhileCommenting"
            aria-label="AI suggested fixes while commenting"
            ?selected=${!!this.prefs?.allow_suggest_code_while_commenting}
            @change=${() => {
              if (!this.prefs) return;
              this.prefs.allow_suggest_code_while_commenting =
                this.allowSuggestCodeWhileCommenting!.selected;
              this.requestUpdate();
            }}
          ></md-switch>
        </span>
      </section>
    `;
  }

  // When the experiment is over, move this back to render(),
  // removing this function.
  private renderAiCommentAutocompletion() {
    if (!this.suggestionsProvider?.autocompleteComment) return nothing;
    return html`
      <section id="allowAiCommentAutocompletionSection">
        <div class="title">
          <label for="allowAiCommentAutocompletion"
            >AI suggested text completions while commenting</label
          >
        </div>
        <span class="value">
          <md-switch
            id="allowAiCommentAutocompletion"
            aria-label="AI suggested text completions while commenting"
            ?selected=${!!this.prefs?.allow_autocompleting_comments}
            @change=${() => {
              if (!this.prefs) return;
              this.prefs.allow_autocompleting_comments =
                this.allowAiCommentAutocompletion!.selected;
              this.requestUpdate();
            }}
          ></md-switch>
        </span>
      </section>
    `;
  }

  // private but used in test
  hasUnsavedChanges() {
    // We have to wrap boolean values in Boolean() to ensure undefined values
    // use false rather than undefined.
    return (
      this.originalPrefs?.theme !== this.prefs?.theme ||
      this.originalPrefs?.changes_per_page !== this.prefs?.changes_per_page ||
      this.originalPrefs?.date_format !== this.prefs?.date_format ||
      this.originalPrefs?.time_format !== this.prefs?.time_format ||
      this.originalPrefs?.email_strategy !== this.prefs?.email_strategy ||
      this.originalPrefs?.email_format !== this.prefs?.email_format ||
      this.originalPrefs?.default_base_for_merges !==
        this.prefs?.default_base_for_merges ||
      this.originalPrefs?.diff_view !== this.prefs?.diff_view ||
      Boolean(this.originalPrefs?.allow_browser_notifications) !==
        Boolean(this.prefs?.allow_browser_notifications) ||
      Boolean(this.originalPrefs?.allow_suggest_code_while_commenting) !==
        Boolean(this.prefs?.allow_suggest_code_while_commenting) ||
      Boolean(this.originalPrefs?.allow_autocompleting_comments) !==
        Boolean(this.prefs?.allow_autocompleting_comments) ||
      Boolean(this.originalPrefs?.relative_date_in_change_table) !==
        Boolean(this.prefs?.relative_date_in_change_table) ||
      Boolean(this.originalPrefs?.size_bar_in_change_table) !==
        Boolean(this.prefs?.size_bar_in_change_table) ||
      Boolean(this.originalPrefs?.publish_comments_on_push) !==
        Boolean(this.prefs?.publish_comments_on_push) ||
      Boolean(this.originalPrefs?.work_in_progress_by_default) !==
        Boolean(this.prefs?.work_in_progress_by_default) ||
      Boolean(this.originalPrefs?.disable_keyboard_shortcuts) !==
        Boolean(this.prefs?.disable_keyboard_shortcuts) ||
      Boolean(this.originalPrefs?.disable_token_highlighting) !==
        Boolean(this.prefs?.disable_token_highlighting) ||
      Boolean(this.originalPrefs?.signed_off_by) !==
        Boolean(this.prefs?.signed_off_by)
    );
  }

  private reset() {
    if (this.originalPrefs) this.prefs = {...this.originalPrefs};
  }

  async save() {
    if (!this.prefs) return;
    await this.getUserModel().updatePreferences(this.prefs);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gr-preferences': GrPreferences;
  }
}
