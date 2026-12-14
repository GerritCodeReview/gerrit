/**
 * @license
 * Copyright 2024 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../../test/common-test-setup';
import './gr-preferences';
import {
  query,
  queryAndAssert,
  stubFlags,
  stubRestApi,
  waitUntil,
} from '../../../test/test-utils';
import {KnownExperimentId} from '../../../services/flags/flags';
import {ResponseCode} from '../../../api/suggestions';
import {testResolver} from '../../../test/common-test-setup';
import {pluginLoaderToken} from '../../shared/gr-js-api-interface/gr-plugin-loader';
import {GrPreferences} from './gr-preferences';
import {PreferencesInfo, TopMenuItemInfo} from '../../../types/common';
import {
  AppTheme,
  createDefaultPreferences,
  DateFormat,
  DefaultBase,
  DiffViewMode,
  EmailFormat,
  EmailStrategy,
  TimeFormat,
} from '../../../constants/constants';
import {assert, fixture, html} from '@open-wc/testing';
import {
  createAccountDetailWithId,
  createPreferences,
} from '../../../test/test-data-generators';
import {MdOutlinedSelect} from '@material/web/select/outlined-select';
import {MdSwitch} from '@material/web/switch/switch';

suite('gr-preferences tests', () => {
  let element: GrPreferences;
  let preferences: PreferencesInfo;

  setup(async () => {
    preferences = {
      ...createPreferences(),
      changes_per_page: 25,
      theme: AppTheme.LIGHT,
      date_format: DateFormat.UK,
      time_format: TimeFormat.HHMM_12,
      diff_view: DiffViewMode.UNIFIED,
      email_strategy: EmailStrategy.ENABLED,
      email_format: EmailFormat.HTML_PLAINTEXT,
      default_base_for_merges: DefaultBase.FIRST_PARENT,
      relative_date_in_change_table: false,
      size_bar_in_change_table: true,
      my: [
        {url: '/first/url', name: 'first name', target: '_blank'},
        {url: '/second/url', name: 'second name', target: '_blank'},
      ] as TopMenuItemInfo[],
      change_table: [],
    };
    stubRestApi('getPreferences').returns(Promise.resolve(preferences));
    element = await fixture(html`<gr-preferences></gr-preferences>`);
    await element.updateComplete;
  });

  test('renders', () => {
    // prettier-ignore
    assert.shadowDom.equal(
      element,
      /* HTML */ `
        <h2 id="Preferences">
          <gr-icon aria-hidden="true" icon="tune"></gr-icon>
          <span class="editable-heading-title">Preferences<span
            class="unsaved-marker"
            role="img"
            aria-label="Unsaved changes"
          >*</span></span>
        </h2>
        <p>General preferences for your code review experience.</p>
        <fieldset id="preferences">
          <div class="gr-form-styles">
            <section>
              <label
                class="title"
                for="themeSelect"
              >
                Theme
                <span class="preference-description">
                  Color theme of the user interface.
                </span>
              </label>
              <span class="value">
                <md-outlined-select
                  aria-label="Theme"
                  id="themeSelect"
                  value="LIGHT"
                >
                  <md-select-option
                    md-menu-item=""
                    tabindex="0"
                    value="AUTO"
                  >
                    <div slot="headline">Auto (based on OS prefs)</div>
                  </md-select-option>
                  <md-select-option
                    data-aria-selected="true"
                    md-menu-item=""
                    tabindex="0"
                    value="LIGHT"
                  >
                    <div slot="headline">Light</div>
                  </md-select-option>
                  <md-select-option
                    md-menu-item=""
                    tabindex="-1"
                    value="DARK"
                  >
                    <div slot="headline">Dark</div>
                  </md-select-option>
                </md-outlined-select>
              </span>
            </section>
            <section>
              <label
                class="title"
                for="changesPerPageSelect"
              >
                Changes per page
                <span class="preference-description">
                  Number of changes to display on a single page.
                </span>
              </label>
              <span class="value">
                <md-outlined-select
                  aria-label="Changes per page"
                  id="changesPerPageSelect"
                  value="25"
                >
                  <md-select-option
                    md-menu-item=""
                    tabindex="0"
                    value="10"
                  >
                    <div slot="headline">10 rows per page</div>
                  </md-select-option>
                  <md-select-option
                    data-aria-selected="true"
                    md-menu-item=""
                    tabindex="0"
                    value="25"
                  >
                    <div slot="headline">25 rows per page</div>
                  </md-select-option>
                  <md-select-option
                    md-menu-item=""
                    tabindex="-1"
                    value="50"
                  >
                    <div slot="headline">50 rows per page</div>
                  </md-select-option>
                  <md-select-option
                    md-menu-item=""
                    tabindex="-1"
                    value="100"
                  >
                    <div slot="headline">100 rows per page</div>
                  </md-select-option>
                </md-outlined-select>
              </span>
            </section>
            <section>
              <label
                class="title"
                for="dateTimeFormatSelect"
              >
                Date/time format
                <span class="preference-description">
                  Format for displaying dates and times.
                </span>
              </label>
              <span class="value">
                <md-outlined-select
                  aria-label="Date/time format"
                  id="dateTimeFormatSelect"
                  value="UK"
                >
                  <md-select-option
                    md-menu-item=""
                    tabindex="0"
                    value="STD"
                  >
                    <div slot="headline">Jun 3 ; Jun 3, 2016 (STD)</div>
                  </md-select-option>
                  <md-select-option
                    md-menu-item=""
                    tabindex="-1"
                    value="US"
                  >
                    <div slot="headline">06/03 ; 06/03/16 (US)</div>
                  </md-select-option>
                  <md-select-option
                    md-menu-item=""
                    tabindex="-1"
                    value="ISO"
                  >
                    <div slot="headline">06-03 ; 2016-06-03 (ISO)</div>
                  </md-select-option>
                  <md-select-option
                    md-menu-item=""
                    tabindex="-1"
                    value="EURO"
                  >
                    <div slot="headline">3. Jun ; 03.06.2016 (EURO)</div>
                  </md-select-option>
                  <md-select-option
                    data-aria-selected="true"
                    md-menu-item=""
                    tabindex="0"
                    value="UK"
                  >
                    <div slot="headline">03/06 ; 03/06/2016 (UK)</div>
                  </md-select-option>
                </md-outlined-select>
                <md-outlined-select
                  aria-label="Time format"
                  id="timeFormatSelect"
                  value="HHMM_12"
                >
                  <md-select-option
                    data-aria-selected="true"
                    md-menu-item=""
                    tabindex="0"
                    value="HHMM_12"
                  >
                    <div slot="headline">4:10 PM</div>
                  </md-select-option>
                  <md-select-option
                    md-menu-item=""
                    tabindex="-1"
                    value="HHMM_24"
                  >
                    <div slot="headline">16:10</div>
                  </md-select-option>
                </md-outlined-select>
              </span>
            </section>
            <section>
              <label
                class="title"
                for="emailNotificationsSelect"
              >
                Email notifications
                <span class="preference-description">
                  When to send email notifications about updates to changes.
                </span>
              </label>
              <span class="value">
                <md-outlined-select
                  aria-label="Email notifications"
                  id="emailNotificationsSelect"
                  value="ENABLED"
                >
                  <md-select-option
                    md-menu-item=""
                    tabindex="0"
                    value="CC_ON_OWN_COMMENTS"
                  >
                    <div slot="headline">Every comment</div>
                  </md-select-option>
                  <md-select-option
                    data-aria-selected="true"
                    md-menu-item=""
                    tabindex="0"
                    value="ENABLED"
                  >
                    <div slot="headline">Only comments left by others</div>
                  </md-select-option>
                  <md-select-option
                    md-menu-item=""
                    tabindex="-1"
                    value="ATTENTION_SET_ONLY"
                  >
                    <div slot="headline">Only when I am in the attention set</div>
                  </md-select-option>
                </md-outlined-select>
              </span>
            </section>
            <section>
              <label
                class="title"
                for="emailFormatSelect"
              >
                Email format
                <span class="preference-description">
                  Format for the notification emails.
                </span>
              </label>
              <span class="value">
                <md-outlined-select
                  aria-label="Email format"
                  id="emailFormatSelect"
                  value="HTML_PLAINTEXT"
                >
                  <md-select-option
                    data-aria-selected="true"
                    md-menu-item=""
                    tabindex="0"
                    value="HTML_PLAINTEXT"
                  >
                    <div slot="headline">HTML and plaintext</div>
                  </md-select-option>
                  <md-select-option
                    md-menu-item=""
                    tabindex="-1"
                    value="PLAINTEXT"
                  >
                    <div slot="headline">Plaintext only</div>
                  </md-select-option>
                </md-outlined-select>
              </span>
            </section>
            <section id="allowBrowserNotificationsSection">
              <div class="title">
                <label for="allowBrowserNotifications">
                  Allow browser notifications
                </label>
                <a
                  href="/Documentation/user-attention-set.html#_browser_notifications"
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  <gr-icon
                    icon="help"
                    title="read documentation"
                  ></gr-icon>
                </a>
                <span class="preference-description">
                  Show notifications in this browser for new attention changes.
                </span>
              </div>
              <span class="value">
                <md-switch
                  aria-label="Allow browser notifications"
                  id="allowBrowserNotifications"
                  selected=""
                ></md-switch>
              </span>
            </section>
            <section>
              <label
                class="title"
                for="defaultBaseSelect"
              >
                Default Base For Merges
                <span class="preference-description">
                  Choose the default base for merge diffs.
                </span>
              </label>
              <span class="value">
                <md-outlined-select
                  aria-label="Default Base For Merges"
                  id="defaultBaseSelect"
                  value="FIRST_PARENT"
                >
                  <md-select-option
                    md-menu-item=""
                    tabindex="0"
                    value="AUTO_MERGE"
                  >
                    <div slot="headline">Auto Merge</div>
                  </md-select-option>
                  <md-select-option
                    data-aria-selected="true"
                    md-menu-item=""
                    tabindex="0"
                    value="FIRST_PARENT"
                  >
                    <div slot="headline">First Parent</div>
                  </md-select-option>
                </md-outlined-select>
              </span>
            </section>
            <section class="toggle-row">
              <label
                class="title"
                for="relativeDateInChangeTable"
              >
                Show Relative Dates In Changes Table
                <span class="preference-description">
                  Display relative dates instead of absolute dates.
                </span>
              </label>
              <span class="value">
                <md-switch
                  aria-label="Show Relative Dates In Changes Table"
                  id="relativeDateInChangeTable"
                ></md-switch>
              </span>
            </section>
            <section>
              <label
                class="title"
                for="diffViewSelect"
              >
                Diff view
                <span class="preference-description">
                  Choose how diffs are displayed.
                </span>
              </label>
              <span class="value">
                <md-outlined-select
                  aria-label="Diff view"
                  id="diffViewSelect"
                  value="UNIFIED_DIFF"
                >
                  <md-select-option
                    md-menu-item=""
                    tabindex="0"
                    value="SIDE_BY_SIDE"
                  >
                    <div slot="headline">Side by side</div>
                  </md-select-option>
                  <md-select-option
                    data-aria-selected="true"
                    md-menu-item=""
                    tabindex="0"
                    value="UNIFIED_DIFF"
                  >
                    <div slot="headline">Unified diff</div>
                  </md-select-option>
                </md-outlined-select>
              </span>
            </section>
            <section class="toggle-row">
              <label
                class="title"
                for="showSizeBarsInFileList"
              >
                Show size bars in file list
              </label>
              <span class="value">
                <md-switch
                  aria-label="Show size bars in file list"
                  id="showSizeBarsInFileList"
                  selected=""
                ></md-switch>
              </span>
            </section>
            <section class="toggle-row">
              <label
                class="title"
                for="publishCommentsOnPush"
              >
                Publish comments on push
              </label>
              <span class="value">
                <md-switch
                  aria-label="Publish comments on push"
                  id="publishCommentsOnPush"
                ></md-switch>
              </span>
            </section>
            <section class="toggle-row">
              <label
                class="title"
                for="workInProgressByDefault"
              >
                Set new changes to "work in progress" by default
              </label>
              <span class="value">
                <md-switch
                  aria-label="Set new changes to &quot;work in progress&quot; by default"
                  id="workInProgressByDefault"
                ></md-switch>
              </span>
            </section>
            <section class="toggle-row">
              <label
                class="title"
                for="disableKeyboardShortcuts"
              >
                Disable all keyboard shortcuts
              </label>
              <span class="value">
                <md-switch
                  aria-label="Disable all keyboard shortcuts"
                  id="disableKeyboardShortcuts"
                ></md-switch>
              </span>
            </section>
            <section class="toggle-row">
              <label
                class="title"
                for="disableTokenHighlighting"
              >
                Disable token highlighting on hover
              </label>
              <span class="value">
                <md-switch
                  aria-label="Disable token highlighting on hover"
                  id="disableTokenHighlighting"
                ></md-switch>
              </span>
            </section>
            <section class="toggle-row">
              <label
                class="title"
                for="insertSignedOff"
              >
                Insert Signed-off-by Footer For Inline Edit Changes
              </label>
              <span class="value">
                <md-switch
                  aria-label="Insert Signed-off-by Footer For Inline Edit Changes"
                  id="insertSignedOff"
                ></md-switch>
              </span>
            </section>
          </div>
          <div class="actions">
            <md-filled-button
              disabled=""
              has-icon=""
              id="savePrefs"
              value=""
            >
              <gr-icon
                aria-hidden="true"
                icon="check"
                slot="icon"
              ></gr-icon>
              Save Changes
            </md-filled-button>
            <md-outlined-button
              disabled=""
              has-icon=""
              id="resetPrefs"
              value=""
            >
              <gr-icon
                aria-hidden="true"
                icon="refresh"
                slot="icon"
              ></gr-icon>
              Reset
            </md-outlined-button>
          </div>
        </fieldset>
      `
    );
  });

  test('allow browser notifications', async () => {
    stubFlags('isEnabled').returns(true);
    element.account = createAccountDetailWithId();
    await element.updateComplete;
    // prettier-ignore
    assert.dom.equal(
      queryAndAssert(element, '#allowBrowserNotificationsSection'),
      /* HTML */ `
        <section id="allowBrowserNotificationsSection">
          <div class="title">
            <label for="allowBrowserNotifications">Allow browser notifications</label>
            <a
              href="/Documentation/user-attention-set.html#_browser_notifications"
              rel="noopener noreferrer"
              target="_blank"
            >
              <gr-icon
                icon="help"
                title="read documentation"
              ></gr-icon>
            </a>
            <span class="preference-description">
              Show notifications in this browser for new attention changes.
            </span>
          </div>
          <span class="value">
            <md-switch
              aria-label="Allow browser notifications"
              id="allowBrowserNotifications"
              selected=""
            ></md-switch>
          </span>
        </section>
      `
    );
  });

  test('input values match preferences', () => {
    // Rendered with the expected preferences selected.
    assert.equal(
      queryAndAssert<MdOutlinedSelect>(element, '#themeSelect').value,
      String(preferences.theme)
    );
    assert.equal(
      queryAndAssert<MdOutlinedSelect>(element, '#changesPerPageSelect').value,
      String(preferences.changes_per_page)
    );
    assert.equal(
      queryAndAssert<MdOutlinedSelect>(element, '#dateTimeFormatSelect').value,
      String(preferences.date_format)
    );
    assert.equal(
      queryAndAssert<MdOutlinedSelect>(element, '#timeFormatSelect').value,
      String(preferences.time_format)
    );
    assert.equal(
      queryAndAssert<MdOutlinedSelect>(element, '#emailNotificationsSelect')
        .value,
      String(preferences.email_strategy)
    );
    assert.equal(
      queryAndAssert<MdOutlinedSelect>(element, '#emailFormatSelect').value,
      String(preferences.email_format)
    );
    assert.equal(
      queryAndAssert<MdOutlinedSelect>(element, '#defaultBaseSelect').value,
      String(preferences.default_base_for_merges)
    );
    assert.equal(
      queryAndAssert<MdOutlinedSelect>(element, '#diffViewSelect').value,
      String(preferences.diff_view)
    );
    assert.equal(
      queryAndAssert<MdSwitch>(element, '#relativeDateInChangeTable').selected,
      !!preferences.relative_date_in_change_table
    );
    assert.equal(
      queryAndAssert<MdSwitch>(element, '#showSizeBarsInFileList').selected,
      !!preferences.size_bar_in_change_table
    );
    assert.equal(
      queryAndAssert<MdSwitch>(element, '#publishCommentsOnPush').selected,
      !!preferences.publish_comments_on_push
    );
    assert.equal(
      queryAndAssert<MdSwitch>(element, '#workInProgressByDefault').selected,
      !!preferences.work_in_progress_by_default
    );
    assert.equal(
      queryAndAssert<MdSwitch>(element, '#disableKeyboardShortcuts').selected,
      !!preferences.disable_keyboard_shortcuts
    );
    assert.equal(
      queryAndAssert<MdSwitch>(element, '#disableTokenHighlighting').selected,
      !!preferences.disable_token_highlighting
    );
    assert.equal(
      queryAndAssert<MdSwitch>(element, '#insertSignedOff').selected,
      !!preferences.signed_off_by
    );
    assert.isFalse(element.hasUnsavedChanges());
  });

  test('save changes', async () => {
    assert.equal(element.prefs?.theme, AppTheme.LIGHT);
    const themeSelect = queryAndAssert<MdOutlinedSelect>(
      element,
      '#themeSelect'
    );
    themeSelect.value = AppTheme.DARK;
    themeSelect.dispatchEvent(
      new CustomEvent('change', {composed: true, bubbles: true})
    );
    const publishOnPush = queryAndAssert<MdSwitch>(
      element,
      '#publishCommentsOnPush'
    );
    publishOnPush.selected = true;
    publishOnPush.dispatchEvent(new Event('change', {bubbles: true}));
    assert.isTrue(element.hasUnsavedChanges());
    const savePrefStub = stubRestApi('savePreferences').resolves(
      element.prefs as PreferencesInfo
    );
    await element.save();
    // Wait for model state update, since this is not awaited by element.save()
    await waitUntil(
      () =>
        element.getUserModel().getState().preferences?.theme === AppTheme.DARK
    );
    await waitUntil(
      () => element.getUserModel().getState().preferences?.my === preferences.my
    );
    await waitUntil(
      () =>
        element.getUserModel().getState().preferences
          ?.publish_comments_on_push === true
    );
    assert.isTrue(savePrefStub.called);
    assert.isFalse(element.hasUnsavedChanges());
  });

  test('publish comments on push', async () => {
    assert.isFalse(element.hasUnsavedChanges());
    const control = queryAndAssert<MdSwitch>(element, '#publishCommentsOnPush');
    control.selected = true;
    control.dispatchEvent(new Event('change', {bubbles: true}));
    assert.isTrue(element.hasUnsavedChanges());
    stubRestApi('savePreferences').callsFake(
      (prefs: Partial<PreferencesInfo>) => {
        assert.equal(prefs.publish_comments_on_push, true);
        return Promise.resolve(createDefaultPreferences());
      }
    );
    // Save the change.
    await element.save();
    assert.isFalse(element.hasUnsavedChanges());
  });

  test('set new changes work-in-progress', async () => {
    assert.isFalse(element.hasUnsavedChanges());
    const control = queryAndAssert<MdSwitch>(
      element,
      '#workInProgressByDefault'
    );
    control.selected = true;
    control.dispatchEvent(new Event('change', {bubbles: true}));
    assert.isTrue(element.hasUnsavedChanges());
    stubRestApi('savePreferences').callsFake(
      (prefs: Partial<PreferencesInfo>) => {
        assert.equal(prefs.work_in_progress_by_default, true);
        return Promise.resolve(createDefaultPreferences());
      }
    );
    // Save the change.
    await element.save();
    assert.isFalse(element.hasUnsavedChanges());
  });

  test('reset restores saved preferences without saving', async () => {
    const control = queryAndAssert<MdSwitch>(element, '#publishCommentsOnPush');
    control.selected = true;
    control.dispatchEvent(new Event('change', {bubbles: true}));
    await element.updateComplete;
    assert.isTrue(element.hasUnsavedChanges());
    queryAndAssert<HTMLElement>(element, '#resetPrefs').click();
    await element.updateComplete;
    assert.isFalse(element.hasUnsavedChanges());
    assert.isFalse(control.selected);
  });

  test('shows suggest-while-commenting preference only when provider implements suggestFix', async () => {
    stubFlags('isEnabled').callsFake(
      flag => flag === KnownExperimentId.ML_SUGGESTED_EDIT_V2
    );
    const pluginsModel = testResolver(pluginLoaderToken).pluginsModel;
    pluginsModel.updateState({
      suggestionsPlugins: [
        {
          pluginName: 'chat-only-plugin',
          provider: {
            requestAiFix: async () => {
              return {
                responseCode: ResponseCode.OK,
                fix_suggestions: [],
              };
            },
          },
        },
      ],
    });
    await element.updateComplete;
    assert.isNotOk(query(element, '#allowSuggestCodeWhileCommentingSection'));
    pluginsModel.updateState({
      suggestionsPlugins: [
        {
          pluginName: 'inline-fix-plugin',
          provider: {
            suggestFix: async () => {
              return {
                responseCode: ResponseCode.OK,
                fix_suggestions: [],
              };
            },
          },
        },
      ],
    });
    await element.updateComplete;
    queryAndAssert(element, '#allowSuggestCodeWhileCommentingSection');
  });

  test('shows comment-autocompletion preference only when provider implements autocompleteComment', async () => {
    const pluginsModel = testResolver(pluginLoaderToken).pluginsModel;
    pluginsModel.updateState({
      suggestionsPlugins: [
        {
          pluginName: 'chat-only-plugin',
          provider: {
            requestAiFix: async () => {
              return {
                responseCode: ResponseCode.OK,
                fix_suggestions: [],
              };
            },
          },
        },
      ],
    });
    await element.updateComplete;
    assert.isNotOk(query(element, '#allowAiCommentAutocompletionSection'));
    pluginsModel.updateState({
      suggestionsPlugins: [
        {
          pluginName: 'autocomplete-plugin',
          provider: {
            autocompleteComment: async () => {
              return {responseCode: ResponseCode.OK};
            },
          },
        },
      ],
    });
    await element.updateComplete;
    queryAndAssert(element, '#allowAiCommentAutocompletionSection');
  });

  test('shows the unsaved marker until preferences are reset', async () => {
    const heading = queryAndAssert<HTMLElement>(element, '#Preferences');
    const marker = heading.querySelector<HTMLElement>('.unsaved-marker')!;
    assert.equal(getComputedStyle(marker).position, 'absolute');
    const headingHeight = heading.getBoundingClientRect().height;
    marker.style.display = 'none';
    assert.closeTo(heading.getBoundingClientRect().height, headingHeight, 0.1);
    marker.style.removeProperty('display');
    assert.equal(getComputedStyle(marker).visibility, 'hidden');
    const control = queryAndAssert<MdSwitch>(element, '#publishCommentsOnPush');
    control.selected = !control.selected;
    control.dispatchEvent(new Event('change', {bubbles: true}));
    await element.updateComplete;
    assert.equal(getComputedStyle(marker).visibility, 'visible');
    assert.equal(marker.textContent?.trim(), '*');
    assert.isAbove(marker.getBoundingClientRect().width, 0);
    queryAndAssert<HTMLElement>(element, '#resetPrefs').click();
    await element.updateComplete;
    assert.equal(getComputedStyle(marker).visibility, 'hidden');
  });

  test('uses theme-aware elevation for select menus', async () => {
    const select = queryAndAssert<MdOutlinedSelect>(element, '#themeSelect');
    await select.updateComplete;
    const menu = queryAndAssert<HTMLElement>(select, 'md-menu[part="menu"]');
    const property = '--deemphasized-text-color';
    const original = element.style.getPropertyValue(property);
    const priority = element.style.getPropertyPriority(property);
    try {
      for (const color of ['rgb(95, 99, 104)', 'rgb(189, 193, 198)']) {
        element.style.setProperty(property, color);
        const style = getComputedStyle(menu);
        assert.equal(
          style.getPropertyValue('--md-menu-container-elevation').trim(),
          '3'
        );
        assert.equal(
          style.getPropertyValue('--md-menu-container-shadow-color').trim(),
          color
        );
      }
    } finally {
      if (original) {
        element.style.setProperty(property, original, priority);
      } else {
        element.style.removeProperty(property);
      }
    }
  });

  test('uses readable button colours in both themes', async () => {
    const save = queryAndAssert<HTMLElement>(element, '#savePrefs');
    const reset = queryAndAssert<HTMLElement>(element, '#resetPrefs');
    const control = queryAndAssert<MdSwitch>(element, '#publishCommentsOnPush');
    const palettes = [
      {
        background: 'rgb(255, 255, 255)',
        primary: 'rgb(26, 115, 232)',
        onPrimary: 'rgb(255, 255, 255)',
        disabledBackground: 'rgb(227, 227, 227)',
        disabledForeground: 'rgba(32, 33, 36, 0.38)',
        border: 'rgb(218, 220, 224)',
      },
      {
        background: 'rgb(32, 33, 36)',
        primary: 'rgb(138, 180, 248)',
        onPrimary: 'rgb(0, 0, 0)',
        disabledBackground: 'rgb(72, 74, 77)',
        disabledForeground: 'rgba(232, 234, 237, 0.38)',
        border: 'rgb(95, 99, 104)',
      },
    ];
    for (const palette of palettes) {
      element.style.setProperty(
        '--background-color-primary',
        palette.background
      );
      element.style.setProperty(
        '--primary-button-background-color',
        palette.primary
      );
      element.style.setProperty(
        '--primary-button-text-color',
        palette.onPrimary
      );
      element.style.setProperty('--link-color', palette.primary);
      element.style.setProperty(
        '--disabled-button-background-color',
        palette.disabledBackground
      );
      element.style.setProperty(
        '--disabled-foreground',
        palette.disabledForeground
      );
      element.style.setProperty('--border-color', palette.border);

      assert.isTrue(save.hasAttribute('disabled'));
      assert.isTrue(reset.hasAttribute('disabled'));
      for (const button of [save, reset]) {
        const icon = button.querySelector('gr-icon')!;
        assert.equal(getComputedStyle(icon).color, palette.disabledForeground);
      }
      const saveStyle = getComputedStyle(save);
      assert.equal(
        saveStyle
          .getPropertyValue('--md-filled-button-disabled-container-color')
          .trim(),
        palette.disabledBackground
      );
      assert.equal(
        saveStyle
          .getPropertyValue('--md-filled-button-disabled-container-opacity')
          .trim(),
        '1'
      );
      for (const [button, prefix] of [
        [save, 'filled'],
        [reset, 'outlined'],
      ] as const) {
        const style = getComputedStyle(button);
        assert.equal(
          style
            .getPropertyValue(`--md-${prefix}-button-disabled-label-text-color`)
            .trim(),
          palette.disabledForeground
        );
        assert.equal(
          style
            .getPropertyValue(`--md-${prefix}-button-disabled-icon-color`)
            .trim(),
          palette.disabledForeground
        );
        assert.equal(
          style
            .getPropertyValue(
              `--md-${prefix}-button-disabled-label-text-opacity`
            )
            .trim(),
          '1'
        );
        assert.equal(
          style
            .getPropertyValue(`--md-${prefix}-button-disabled-icon-opacity`)
            .trim(),
          '1'
        );
      }
      assert.equal(
        getComputedStyle(reset)
          .getPropertyValue('--md-outlined-button-disabled-outline-color')
          .trim(),
        palette.border
      );

      control.selected = !control.selected;
      control.dispatchEvent(new Event('change', {bubbles: true}));
      await element.updateComplete;
      assert.isFalse(save.hasAttribute('disabled'));
      assert.isFalse(reset.hasAttribute('disabled'));
      for (const [button, prefix, expected] of [
        [save, 'filled', palette.onPrimary],
        [reset, 'outlined', palette.primary],
      ] as const) {
        const icon = button.querySelector('gr-icon')!;
        assert.equal(getComputedStyle(icon).color, expected);
        const style = getComputedStyle(button);
        for (const state of ['', 'hover-', 'focus-', 'pressed-']) {
          assert.equal(
            style
              .getPropertyValue(`--md-${prefix}-button-${state}icon-color`)
              .trim(),
            expected
          );
          assert.equal(
            style
              .getPropertyValue(
                `--md-${prefix}-button-${state}label-text-color`
              )
              .trim(),
            expected
          );
        }
      }
      reset.click();
      await element.updateComplete;
      assert.isTrue(save.hasAttribute('disabled'));
      assert.isTrue(reset.hasAttribute('disabled'));
      for (const button of [save, reset]) {
        const icon = button.querySelector('gr-icon')!;
        assert.equal(getComputedStyle(icon).color, palette.disabledForeground);
      }
    }
  });
});
