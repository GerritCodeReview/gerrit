/**
 * @license
 * Copyright 2016 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../../test/common-test-setup';
import './gr-diff-preferences';
import {
  makePrefixedJSON,
  queryAndAssert,
  stubRestApi,
  waitUntil,
} from '../../../test/test-utils';
import {GrDiffPreferences} from './gr-diff-preferences';
import {DiffPreferencesInfo} from '../../../types/diff';
import {createDefaultDiffPrefs} from '../../../constants/constants';
import {assert, fixture, html} from '@open-wc/testing';
import {
  applyTheme as applyDarkTheme,
  removeTheme as removeDarkTheme,
} from '../../../styles/themes/dark-theme';
import {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import {MdFilledButton} from '@material/web/button/filled-button';
import {MdOutlinedButton} from '@material/web/button/outlined-button';
import {MdSwitch} from '@material/web/switch/switch';
import {MdOutlinedSelect} from '@material/web/select/outlined-select';
import {MdCheckbox} from '@material/web/checkbox/checkbox';

suite('gr-diff-preferences tests', () => {
  let element: GrDiffPreferences;
  let preferences: DiffPreferencesInfo;

  setup(async () => {
    preferences = createDefaultDiffPrefs();
    stubRestApi('getDiffPreferences').returns(Promise.resolve(preferences));
    element = await fixture(html`<gr-diff-preferences></gr-diff-preferences>`);
    await element.updateComplete;
  });

  test('renders', () => {
    assert.shadowDom.equal(
      element,
      /* HTML */ `<div class="gr-form-styles" id="diffPreferences">
        <section>
          <label class="title" for="contextSelect">Context</label>
          <span class="value">
            <md-outlined-select
              id="contextSelect"
              aria-label="Context"
              value="10"
            >
              <md-select-option md-menu-item="" tabindex="-1" value="3">
                <div slot="headline">3 lines</div>
              </md-select-option>
              <md-select-option
                md-menu-item=""
                tabindex="0"
                value="10"
                data-aria-selected="true"
              >
                <div slot="headline">10 lines</div>
              </md-select-option>
              <md-select-option md-menu-item="" tabindex="-1" value="25">
                <div slot="headline">25 lines</div>
              </md-select-option>
              <md-select-option md-menu-item="" tabindex="-1" value="50">
                <div slot="headline">50 lines</div>
              </md-select-option>
              <md-select-option md-menu-item="" tabindex="-1" value="75">
                <div slot="headline">75 lines</div>
              </md-select-option>
              <md-select-option md-menu-item="" tabindex="-1" value="100">
                <div slot="headline">100 lines</div>
              </md-select-option>
              <md-select-option md-menu-item="" tabindex="-1" value="-1">
                <div slot="headline">Whole file</div>
              </md-select-option>
            </md-outlined-select>
          </span>
        </section>
        <section>
          <label class="title" for="lineWrappingSelect">Fit to screen</label>
          <span class="value">
            <md-outlined-select
              id="lineWrappingSelect"
              aria-label="Fit to screen"
              value="NONE"
            >
              <md-select-option md-menu-item="" tabindex="0" value="NONE">
                <div slot="headline">None</div>
              </md-select-option>
              <md-select-option
                md-menu-item=""
                tabindex="-1"
                value="SHRINK_ONLY"
              >
                <div slot="headline">Shrink only</div>
              </md-select-option>
              <md-select-option
                md-menu-item=""
                tabindex="-1"
                value="FULL_RESPONSIVE"
              >
                <div slot="headline">Full responsive</div>
              </md-select-option>
            </md-outlined-select>
          </span>
        </section>
        <section class="number-row">
          <label class="title" for="columnsInput">Diff width</label>
          <span class="value">
            <md-outlined-text-field
              autocomplete=""
              class="showBlueFocusBorder"
              id="columnsInput"
              aria-label="Diff width"
              inputmode=""
              step="1"
              type="number"
            >
            </md-outlined-text-field>
          </span>
        </section>
        <section class="number-row">
          <label class="title" for="tabSizeInput">Tab width</label>
          <span class="value">
            <md-outlined-text-field
              autocomplete=""
              class="showBlueFocusBorder"
              id="tabSizeInput"
              aria-label="Tab width"
              inputmode=""
              step="1"
              type="number"
            >
            </md-outlined-text-field>
          </span>
        </section>
        <section class="number-row">
          <label class="title" for="fontSizeInput">Font size</label>
          <span class="value">
            <md-outlined-text-field
              autocomplete=""
              class="showBlueFocusBorder"
              id="fontSizeInput"
              aria-label="Font size"
              inputmode=""
              step="1"
              type="number"
            >
            </md-outlined-text-field>
          </span>
        </section>
        <section class="toggle-row">
          <label class="title" for="showTabsInput">Show tabs</label>
          <span class="value">
            <md-switch id="showTabsInput" aria-label="Show tabs"> </md-switch>
          </span>
        </section>
        <section class="toggle-row">
          <label class="title" for="showTrailingWhitespaceInput"
            >Show trailing whitespace</label
          >
          <span class="value">
            <md-switch
              id="showTrailingWhitespaceInput"
              aria-label="Show trailing whitespace"
            >
            </md-switch>
          </span>
        </section>
        <section class="toggle-row">
          <label class="title" for="syntaxHighlightInput"
            >Syntax highlighting</label
          >
          <span class="value">
            <md-switch
              id="syntaxHighlightInput"
              aria-label="Syntax highlighting"
            >
            </md-switch>
          </span>
        </section>
        <section class="toggle-row">
          <label class="title" for="automaticReviewInput"
            >Automatically mark viewed files reviewed</label
          >
          <span class="value">
            <md-switch
              id="automaticReviewInput"
              aria-label="Automatically mark viewed files reviewed"
            >
            </md-switch>
          </span>
        </section>
        <section>
          <label class="title" for="ignoreWhiteSpace">Ignore Whitespace</label>
          <span class="value">
            <md-outlined-select
              id="ignoreWhiteSpace"
              aria-label="Ignore Whitespace"
              value="IGNORE_NONE"
            >
              <md-select-option
                md-menu-item=""
                tabindex="0"
                value="IGNORE_NONE"
                data-aria-selected="true"
              >
                <div slot="headline">None</div>
              </md-select-option>
              <md-select-option
                md-menu-item=""
                tabindex="-1"
                value="IGNORE_TRAILING"
              >
                <div slot="headline">Trailing</div>
              </md-select-option>
              <md-select-option
                md-menu-item=""
                tabindex="-1"
                value="IGNORE_LEADING_AND_TRAILING"
              >
                <div slot="headline">Leading &amp; trailing</div>
              </md-select-option>
              <md-select-option
                md-menu-item=""
                tabindex="-1"
                value="IGNORE_ALL"
              >
                <div slot="headline">All</div>
              </md-select-option>
            </md-outlined-select>
          </span>
        </section>
      </div>`
    );
  });

  test('input values match preferences', () => {
    // Rendered with the expected preferences selected.
    assert.equal(
      queryAndAssert<MdOutlinedTextField>(element, '#columnsInput').value,
      String(preferences.line_length)
    );
    assert.equal(
      queryAndAssert<MdOutlinedTextField>(element, '#tabSizeInput').value,
      String(preferences.tab_size)
    );
    assert.equal(
      queryAndAssert<MdOutlinedTextField>(element, '#fontSizeInput').value,
      String(preferences.font_size)
    );
    assert.equal(
      queryAndAssert<MdSwitch>(element, '#showTabsInput').selected,
      !!preferences.show_tabs
    );
    assert.equal(
      queryAndAssert<MdSwitch>(element, '#showTrailingWhitespaceInput')
        .selected,
      !!preferences.show_whitespace_errors
    );
    assert.equal(
      queryAndAssert<MdSwitch>(element, '#syntaxHighlightInput').selected,
      !!preferences.syntax_highlighting
    );
    assert.equal(
      queryAndAssert<MdSwitch>(element, '#automaticReviewInput').selected,
      !preferences.manual_review
    );
    assert.equal(
      queryAndAssert<MdOutlinedSelect>(element, '#contextSelect').value,
      String(preferences.context)
    );
    assert.equal(
      queryAndAssert<MdOutlinedSelect>(element, '#lineWrappingSelect').value,
      String(preferences.responsive_mode)
    );
    assert.equal(
      queryAndAssert<MdOutlinedSelect>(element, '#ignoreWhiteSpace').value,
      String(preferences.ignore_whitespace)
    );
    assert.isFalse(element.hasUnsavedChanges());
  });

  test('native number controls follow the selected theme', async () => {
    const fields = ['#columnsInput', '#tabSizeInput', '#fontSizeInput'].map(
      id => queryAndAssert<MdOutlinedTextField>(element, id)
    );
    const wasDark = !!document.head.querySelector('#dark-theme');
    try {
      for (const scheme of ['light', 'dark', 'light']) {
        if (scheme === 'dark') {
          applyDarkTheme();
        } else {
          removeDarkTheme();
        }
        for (const field of fields) {
          await field.updateComplete;
          const input = queryAndAssert<HTMLInputElement>(field, 'input');
          assert.equal(input.type, 'number');
          assert.equal(getComputedStyle(field).colorScheme, scheme);
          assert.equal(getComputedStyle(input).colorScheme, scheme);
        }
      }
    } finally {
      if (wasDark) {
        applyDarkTheme();
      } else {
        removeDarkTheme();
      }
    }
  });

  test('save changes', async () => {
    assert.isTrue(element.diffPrefs?.show_whitespace_errors);
    const control = queryAndAssert<MdSwitch>(
      element,
      '#showTrailingWhitespaceInput'
    );
    control.selected = false;
    element.handleShowTrailingWhitespaceTap();
    assert.isTrue(element.hasUnsavedChanges());
    const savePrefStub = stubRestApi('saveDiffPreferences').resolves(
      new Response(makePrefixedJSON(element.diffPrefs))
    );
    await element.save();
    // Wait for model state update, since this is not awaited by element.save()
    await waitUntil(
      () =>
        !element.getUserModel().getState().diffPreferences
          ?.show_whitespace_errors
    );
    assert.isTrue(savePrefStub.called);
    assert.isFalse(element.diffPrefs?.show_whitespace_errors);
    assert.isFalse(element.hasUnsavedChanges());
  });

  test('reset restores saved values', async () => {
    const control = queryAndAssert<MdSwitch>(
      element,
      '#showTrailingWhitespaceInput'
    );
    control.selected = false;
    element.handleShowTrailingWhitespaceTap();
    assert.isTrue(element.hasUnsavedChanges());
    await element.updateComplete;
    element.reset();
    await element.updateComplete;
    assert.isFalse(element.hasUnsavedChanges());
    assert.isTrue(control.selected);
  });

  test('renders legacy checkbox', async () => {
    element.diffPrefs = {
      ...preferences,
      responsive_mode: undefined,
      line_wrapping: true,
    };
    await element.updateComplete;
    assert.isTrue(
      queryAndAssert<MdCheckbox>(element, '#lineWrappingInput').checked
    );
  });

  test('settings actions follow changes and reset', async () => {
    element.settingsPage = true;
    await element.updateComplete;
    const save = queryAndAssert<MdFilledButton>(element, '#saveDiffPrefs');
    const reset = queryAndAssert<MdOutlinedButton>(element, '#resetDiffPrefs');
    const control = queryAndAssert<MdSwitch>(
      element,
      '#showTrailingWhitespaceInput'
    );
    const original = control.selected;
    assert.isTrue(save.disabled);
    assert.isTrue(reset.disabled);
    control.selected = !original;
    element.handleShowTrailingWhitespaceTap();
    await element.updateComplete;
    assert.isFalse(save.disabled);
    assert.isFalse(reset.disabled);
    control.selected = original;
    element.handleShowTrailingWhitespaceTap();
    await element.updateComplete;
    assert.isTrue(save.disabled);
    control.selected = !original;
    element.handleShowTrailingWhitespaceTap();
    await element.updateComplete;
    reset.click();
    await element.updateComplete;
    assert.equal(control.selected, original);
    assert.isTrue(save.disabled);
    assert.isTrue(reset.disabled);
  });

  test('does not render settings actions in the diff dialog', () => {
    assert.isNull(element.shadowRoot!.querySelector('.actions'));
    assert.isNull(element.shadowRoot!.querySelector('.preference-description'));
  });

  test('dialog does not render settings-only controls', async () => {
    const dialog = await fixture<HTMLDialogElement>(html`
      <dialog style="padding: 0; border: 0; max-width: 100%;">
        <gr-diff-preferences
          style="display: flex; padding: 8px 16px;"
        ></gr-diff-preferences>
      </dialog>
    `);
    const editor = dialog.querySelector('gr-diff-preferences')!;
    await editor.updateComplete;
    dialog.showModal();
    try {
      assert.isFalse(editor.settingsPage);
      assert.isNull(editor.shadowRoot!.querySelector('.actions'));
      assert.isNull(
        editor.shadowRoot!.querySelector('.preference-description')
      );
    } finally {
      dialog.close();
    }
  });
});
