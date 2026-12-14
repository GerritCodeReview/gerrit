/**
 * @license
 * Copyright 2018 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../../test/common-test-setup';
import './gr-edit-preferences';
import {
  makePrefixedJSON,
  queryAndAssert,
  stubRestApi,
  waitUntil,
} from '../../../test/test-utils';
import {GrEditPreferences} from './gr-edit-preferences';
import {EditPreferencesInfo} from '../../../types/common';
import {createDefaultEditPrefs} from '../../../constants/constants';
import {assert, fixture, html} from '@open-wc/testing';
import {
  applyTheme as applyDarkTheme,
  removeTheme as removeDarkTheme,
} from '../../../styles/themes/dark-theme';
import {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import {MdFilledButton} from '@material/web/button/filled-button';
import {MdOutlinedButton} from '@material/web/button/outlined-button';
import {MdSwitch} from '@material/web/switch/switch';

suite('gr-edit-preferences tests', () => {
  let element: GrEditPreferences;
  let preferences: EditPreferencesInfo;

  setup(async () => {
    preferences = createDefaultEditPrefs();
    stubRestApi('getEditPreferences').returns(Promise.resolve(preferences));
    element = await fixture(
      html`<gr-edit-preferences settings-page></gr-edit-preferences>`
    );
    await element.updateComplete;
  });

  test('renders', () => {
    assert.shadowDom.equal(
      element,
      /* HTML */ `<div class="gr-form-styles" id="editPreferences">
          <section class="number-row">
            <label class="title" for="editTabWidth"
              >Tab width<span class="preference-description"
                >Number of spaces used to display a tab.</span
              ></label
            >
            <span class="value">
              <md-outlined-text-field
                autocomplete=""
                class="showBlueFocusBorder"
                id="editTabWidth"
                aria-label="Tab width"
                inputmode=""
                step="1"
                type="number"
              >
              </md-outlined-text-field>
            </span>
          </section>
          <section class="number-row">
            <label class="title" for="editColumns"
              >Columns<span class="preference-description"
                >Preferred line length in the editor.</span
              ></label
            >
            <span class="value">
              <md-outlined-text-field
                autocomplete=""
                class="showBlueFocusBorder"
                id="editColumns"
                aria-label="Columns"
                inputmode=""
                step="1"
                type="number"
              >
              </md-outlined-text-field>
            </span>
          </section>
          <section class="number-row">
            <label class="title" for="editIndentUnit"
              >Indent unit<span class="preference-description"
                >Number of spaces used for each indentation level.</span
              ></label
            >
            <span class="value">
              <md-outlined-text-field
                autocomplete=""
                class="showBlueFocusBorder"
                id="editIndentUnit"
                aria-label="Indent unit"
                inputmode=""
                step="1"
                type="number"
              >
              </md-outlined-text-field>
            </span>
          </section>
          <section class="toggle-row">
            <label class="title" for="editSyntaxHighlighting"
              >Syntax highlighting<span class="preference-description"
                >Use syntax colours for supported file types.</span
              ></label
            >
            <span class="value">
              <md-switch
                id="editSyntaxHighlighting"
                aria-label="Syntax highlighting"
              >
              </md-switch>
            </span>
          </section>
          <section class="toggle-row">
            <label class="title" for="editShowTabs"
              >Show tabs<span class="preference-description"
                >Show tab characters in the editor.</span
              ></label
            >
            <span class="value">
              <md-switch id="editShowTabs" aria-label="Show tabs"> </md-switch>
            </span>
          </section>
          <section class="toggle-row">
            <label class="title" for="editShowTrailingWhitespaceInput"
              >Show trailing whitespace<span class="preference-description"
                >Highlight trailing whitespace.</span
              ></label
            >
            <span class="value">
              <md-switch
                id="editShowTrailingWhitespaceInput"
                aria-label="Show trailing whitespace"
              >
              </md-switch>
            </span>
          </section>
          <section class="toggle-row">
            <label class="title" for="showMatchBrackets"
              >Match brackets<span class="preference-description"
                >Highlight matching brackets near the cursor.</span
              ></label
            >
            <span class="value">
              <md-switch id="showMatchBrackets" aria-label="Match brackets">
              </md-switch>
            </span>
          </section>
          <section class="toggle-row">
            <label class="title" for="editShowLineWrapping"
              >Line wrapping<span class="preference-description"
                >Wrap long lines to fit the editor.</span
              ></label
            >
            <span class="value">
              <md-switch id="editShowLineWrapping" aria-label="Line wrapping">
              </md-switch>
            </span>
          </section>
          <section class="toggle-row">
            <label class="title" for="showIndentWithTabs"
              >Indent with tabs<span class="preference-description"
                >Use tabs instead of spaces for indentation.</span
              ></label
            >
            <span class="value">
              <md-switch id="showIndentWithTabs" aria-label="Indent with tabs">
              </md-switch>
            </span>
          </section>
          <section class="toggle-row">
            <label class="title" for="showAutoCloseBrackets"
              >Auto close brackets<span class="preference-description"
                >Insert matching closing brackets automatically.</span
              ></label
            >
            <span class="value">
              <md-switch
                id="showAutoCloseBrackets"
                aria-label="Auto close brackets"
              >
              </md-switch>
            </span>
          </section>
        </div>
        <div class="actions">
          <md-filled-button id="saveEditPrefs" disabled="" value="" has-icon="">
            <gr-icon icon="check" slot="icon" aria-hidden="true"></gr-icon>
            Save Changes
          </md-filled-button>
          <md-outlined-button
            id="resetEditPrefs"
            disabled=""
            value=""
            has-icon=""
          >
            <gr-icon icon="refresh" slot="icon" aria-hidden="true"></gr-icon>
            Reset
          </md-outlined-button>
        </div> `
    );
  });

  test('input values match preferences', () => {
    // Rendered with the expected preferences selected.
    assert.equal(
      queryAndAssert<MdOutlinedTextField>(element, '#editTabWidth').value,
      String(preferences.tab_size)
    );
    assert.equal(
      queryAndAssert<MdOutlinedTextField>(element, '#editColumns').value,
      String(preferences.line_length)
    );
    assert.equal(
      queryAndAssert<MdOutlinedTextField>(element, '#editIndentUnit').value,
      String(preferences.indent_unit)
    );
    assert.equal(
      queryAndAssert<MdSwitch>(element, '#editSyntaxHighlighting').selected,
      !!preferences.syntax_highlighting
    );
    assert.equal(
      queryAndAssert<MdSwitch>(element, '#editShowTabs').selected,
      !!preferences.show_tabs
    );
    assert.equal(
      queryAndAssert<MdSwitch>(element, '#editShowTrailingWhitespaceInput')
        .selected,
      !!preferences.show_whitespace_errors
    );
    assert.equal(
      queryAndAssert<MdSwitch>(element, '#showMatchBrackets').selected,
      !!preferences.match_brackets
    );
    assert.equal(
      queryAndAssert<MdSwitch>(element, '#editShowLineWrapping').selected,
      !!preferences.line_wrapping
    );
    assert.equal(
      queryAndAssert<MdSwitch>(element, '#showIndentWithTabs').selected,
      !!preferences.indent_with_tabs
    );
    assert.equal(
      queryAndAssert<MdSwitch>(element, '#showAutoCloseBrackets').selected,
      !!preferences.auto_close_brackets
    );

    assert.isFalse(element.hasUnsavedChanges());
  });

  test('native number controls follow the selected theme', async () => {
    const fields = ['#editTabWidth', '#editColumns', '#editIndentUnit'].map(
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
    assert.isTrue(element.editPrefs?.show_tabs);
    const control = queryAndAssert<MdSwitch>(element, '#editShowTabs');
    control.selected = false;
    element.handleEditShowTabsChanged();
    assert.isTrue(element.hasUnsavedChanges());
    const savePrefStub = stubRestApi('saveEditPreferences').resolves(
      new Response(makePrefixedJSON(element.editPrefs))
    );
    await element.save();
    // Wait for model state update, since this is not awaited by element.save()
    await waitUntil(
      () => !element.getUserModel().getState().editPreferences?.show_tabs
    );
    assert.isTrue(savePrefStub.called);
    assert.isFalse(element.editPrefs?.show_tabs);
    assert.isFalse(element.hasUnsavedChanges());
  });

  test('reset restores saved values', async () => {
    const control = queryAndAssert<MdSwitch>(element, '#editShowTabs');
    control.selected = false;
    element.handleEditShowTabsChanged();
    assert.isTrue(element.hasUnsavedChanges());
    await element.updateComplete;
    element.reset();
    await element.updateComplete;
    assert.isFalse(element.hasUnsavedChanges());
    assert.isTrue(control.selected);
  });

  test('settings actions follow changes and reset', async () => {
    await element.updateComplete;
    const save = queryAndAssert<MdFilledButton>(element, '#saveEditPrefs');
    const reset = queryAndAssert<MdOutlinedButton>(element, '#resetEditPrefs');
    const control = queryAndAssert<MdSwitch>(element, '#editShowTabs');
    const original = control.selected;
    assert.isTrue(save.disabled);
    assert.isTrue(reset.disabled);
    control.selected = !original;
    element.handleEditShowTabsChanged();
    await element.updateComplete;
    assert.isFalse(save.disabled);
    assert.isFalse(reset.disabled);
    control.selected = original;
    element.handleEditShowTabsChanged();
    await element.updateComplete;
    assert.isTrue(save.disabled);
    control.selected = !original;
    element.handleEditShowTabsChanged();
    await element.updateComplete;
    reset.click();
    await element.updateComplete;
    assert.equal(control.selected, original);
    assert.isTrue(save.disabled);
    assert.isTrue(reset.disabled);
  });

  test('dialog does not render settings-only controls', async () => {
    const dialog = await fixture<HTMLDialogElement>(html`
      <dialog style="padding: 0; border: 0; max-width: 100%;">
        <gr-edit-preferences
          style="display: flex; padding: 8px 16px;"
        ></gr-edit-preferences>
      </dialog>
    `);
    const editor = dialog.querySelector('gr-edit-preferences')!;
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
