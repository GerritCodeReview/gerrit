/**
 * @license
 * Copyright 2016 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../../test/common-test-setup';
import './gr-change-table-editor';
import {GrChangeTableEditor} from './gr-change-table-editor';
import {queryAndAssert, stubRestApi, waitUntil} from '../../../test/test-utils';
import {
  createPreferences,
  createServerInfo,
} from '../../../test/test-data-generators';
import {assert, fixture, html} from '@open-wc/testing';
import {ColumnNames} from '../../../constants/constants';
import {MdSwitch} from '@material/web/switch/switch';
import {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import {MdFilledButton} from '@material/web/button/filled-button';
import {MdOutlinedButton} from '@material/web/button/outlined-button';
import {PreferencesInfo} from '../../../types/common';
import {testResolver} from '../../../test/common-test-setup';
import {userModelToken} from '../../../models/user/user-model';

const COLUMN_DESCRIPTION =
  'Choose which columns and labels are shown in the change table.';

const SHOWN_LABELS_DESCRIPTION =
  'Enter comma-separated label names. Leave empty to see all labels.';

suite('gr-change-table-editor tests', () => {
  let element: GrChangeTableEditor;
  let preferences: PreferencesInfo;
  let columns: string[];

  setup(async () => {
    columns = Object.values(ColumnNames).filter(
      c => c !== ColumnNames.HASHTAGS
    );
    preferences = {
      ...createPreferences(),
      change_table: [...columns],
      legacycid_in_change_table: false,
      label_filter: '',
    };
    stubRestApi('getPreferences').resolves(preferences);
    element = await fixture<GrChangeTableEditor>(
      html`<gr-change-table-editor></gr-change-table-editor>`
    );
    element.serverConfig = createServerInfo();
    testResolver(userModelToken).setPreferences(preferences);
    await element.updateComplete;
  });

  function getSwitch(id: string) {
    return queryAndAssert<MdSwitch>(element, `#${id}`);
  }

  function getSaveButton() {
    return queryAndAssert<MdFilledButton>(element, '#saveChangeTable');
  }

  function getResetButton() {
    return queryAndAssert<MdOutlinedButton>(element, '#resetChangeTable');
  }

  async function setSwitch(id: string, selected: boolean) {
    const control = getSwitch(id);
    control.selected = selected;
    control.dispatchEvent(new Event('change', {bubbles: true}));
    await element.updateComplete;
  }

  async function setLabels(value: string) {
    const field = queryAndAssert<MdOutlinedTextField>(element, '#labelsFilter');
    field.value = value;
    field.dispatchEvent(new Event('input', {bubbles: true}));
    await element.updateComplete;
  }

  test('renders', () => {
    assert.shadowDom.equal(
      element,
      /* HTML */ `
        <div class="gr-form-styles">
          <h2 class="heading-2" id="ChangeTableColumns">
            Change Table Columns
          </h2>
          <fieldset
            aria-labelledby="ChangeTableColumns"
            id="changeTableColumns"
          >
            <p class="description">${COLUMN_DESCRIPTION}</p>
            <h3 id="visibleColumnsHeading">Visible columns</h3>
            <div
              aria-labelledby="visibleColumnsHeading"
              id="changeCols"
              role="group"
            >
              <div class="columnOption">
                <label class="columnLabel" for="numberSwitch">
                  <span class="columnIcon">
                    <gr-icon aria-hidden="true" icon="tag"></gr-icon>
                  </span>
                  <span class="columnName">Number</span>
                </label>
                <md-switch
                  aria-label="Number"
                  id="numberSwitch"
                  name="number"
                ></md-switch>
              </div>
              <div class="columnOption">
                <label class="columnLabel" for="Subject">
                  <span class="columnIcon">
                    <gr-icon aria-hidden="true" icon="subject"></gr-icon>
                  </span>
                  <span class="columnName">Subject</span>
                </label>
                <md-switch
                  aria-label="Subject"
                  id="Subject"
                  name="Subject"
                  selected=""
                ></md-switch>
              </div>
              <div class="columnOption">
                <label class="columnLabel" for="Owner">
                  <span class="columnIcon">
                    <gr-icon aria-hidden="true" icon="person"></gr-icon>
                  </span>
                  <span class="columnName">Owner</span>
                </label>
                <md-switch
                  aria-label="Owner"
                  id="Owner"
                  name="Owner"
                  selected=""
                ></md-switch>
              </div>
              <div class="columnOption">
                <label class="columnLabel" for="Reviewers">
                  <span class="columnIcon">
                    <gr-icon aria-hidden="true" icon="group"></gr-icon>
                  </span>
                  <span class="columnName">Reviewers</span>
                </label>
                <md-switch
                  aria-label="Reviewers"
                  id="Reviewers"
                  name="Reviewers"
                  selected=""
                ></md-switch>
              </div>
              <div class="columnOption">
                <label class="columnLabel" for="Repo">
                  <span class="columnIcon">
                    <gr-icon aria-hidden="true" icon="folder"></gr-icon>
                  </span>
                  <span class="columnName">Repo</span>
                </label>
                <md-switch
                  aria-label="Repo"
                  id="Repo"
                  name="Repo"
                  selected=""
                ></md-switch>
              </div>
              <div class="columnOption">
                <label class="columnLabel" for="Branch">
                  <span class="columnIcon">
                    <gr-icon aria-hidden="true" icon="account_tree"></gr-icon>
                  </span>
                  <span class="columnName">Branch</span>
                </label>
                <md-switch
                  aria-label="Branch"
                  id="Branch"
                  name="Branch"
                  selected=""
                ></md-switch>
              </div>
              <div class="columnOption">
                <label class="columnLabel" for="Hashtags">
                  <span class="columnIcon">
                    <gr-icon aria-hidden="true" icon="tag"></gr-icon>
                  </span>
                  <span class="columnName">Hashtags</span>
                </label>
                <md-switch
                  aria-label="Hashtags"
                  id="Hashtags"
                  name="Hashtags"
                ></md-switch>
              </div>
              <div class="columnOption">
                <label class="columnLabel" for="Updated">
                  <span class="columnIcon">
                    <gr-icon aria-hidden="true" icon="schedule"></gr-icon>
                  </span>
                  <span class="columnName">Updated</span>
                </label>
                <md-switch
                  aria-label="Updated"
                  id="Updated"
                  name="Updated"
                  selected=""
                ></md-switch>
              </div>
              <div class="columnOption">
                <label class="columnLabel" for="Size">
                  <span class="columnIcon">
                    <gr-icon aria-hidden="true" icon="straighten"></gr-icon>
                  </span>
                  <span class="columnName">Size</span>
                </label>
                <md-switch
                  aria-label="Size"
                  id="Size"
                  name="Size"
                  selected=""
                ></md-switch>
              </div>
              <div class="columnOption">
                <label class="columnLabel" for="Status">
                  <span class="columnIcon">
                    <gr-icon aria-hidden="true" icon="flag"></gr-icon>
                  </span>
                  <span class="columnName">Status</span>
                </label>
                <md-switch
                  aria-label="Status"
                  id="Status"
                  name="Status"
                  selected=""
                ></md-switch>
              </div>
            </div>
            <div class="labelsSection">
              <label class="labelsHeading" for="labelsFilter"
                >Shown Labels</label
              >
              <md-outlined-text-field
                aria-describedby="labelsHelp"
                aria-label="Shown Labels"
                autocomplete=""
                class="labelsFilterInput showBlueFocusBorder"
                id="labelsFilter"
                inputmode=""
                placeholder="CR,V"
                type="text"
              ></md-outlined-text-field>
              <p class="labelsHelp" id="labelsHelp">
                ${SHOWN_LABELS_DESCRIPTION}
              </p>
            </div>
            <div class="actions">
              <md-filled-button
                disabled=""
                id="saveChangeTable"
                value=""
                has-icon=""
              >
                <gr-icon aria-hidden="true" icon="check" slot="icon"></gr-icon>
                Save Changes
              </md-filled-button>
              <md-outlined-button
                disabled=""
                id="resetChangeTable"
                value=""
                has-icon=""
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
        </div>
      `
    );
  });

  test('renders all columns in their original order', () => {
    const grid = queryAndAssert(element, '#changeCols');
    const names = Array.from(grid.querySelectorAll('.columnName')).map(name =>
      name.textContent?.trim()
    );
    // Number is stored separately from the other columns.
    assert.deepEqual(names, ['Number', ...element.defaultColumns]);
    assert.lengthOf(
      grid.querySelectorAll('md-switch'),
      element.defaultColumns.length + 1
    );
  });

  test('hide item', async () => {
    const displayedLength = element.localChangeTableColumns.length;
    assert.isTrue(getSwitch(ColumnNames.SUBJECT).selected);
    await setSwitch(ColumnNames.SUBJECT, false);
    assert.lengthOf(element.localChangeTableColumns, displayedLength - 1);
    assert.notInclude(element.localChangeTableColumns, ColumnNames.SUBJECT);
  });

  test('show and hide item', async () => {
    element.localChangeTableColumns = [
      ColumnNames.STATUS,
      ColumnNames.OWNER,
      ColumnNames.REPO,
      ColumnNames.BRANCH,
      ColumnNames.UPDATED,
    ];
    await element.updateComplete;
    assert.isFalse(getSwitch(ColumnNames.SUBJECT).selected);
    assert.isTrue(getSwitch(ColumnNames.OWNER).selected);
    await setSwitch(ColumnNames.SUBJECT, true);
    assert.lengthOf(element.localChangeTableColumns, 6);
    await setSwitch(ColumnNames.OWNER, false);
    assert.lengthOf(element.localChangeTableColumns, 5);
    assert.isTrue(getSwitch(ColumnNames.SUBJECT).selected);
    assert.isFalse(getSwitch(ColumnNames.OWNER).selected);
    assert.deepEqual(element.localChangeTableColumns, [
      ColumnNames.SUBJECT,
      ColumnNames.REPO,
      ColumnNames.BRANCH,
      ColumnNames.UPDATED,
      ColumnNames.STATUS,
    ]);
  });

  test('number switch changes only the number preference', async () => {
    await setSwitch('numberSwitch', true);
    assert.isTrue(element.showNumber);
    assert.deepEqual(element.localChangeTableColumns, columns);
    await setSwitch('numberSwitch', false);
    assert.isFalse(element.showNumber);
  });

  test('a switch can be clicked', async () => {
    getSwitch(ColumnNames.SUBJECT).click();
    await element.updateComplete;
    assert.notInclude(element.localChangeTableColumns, ColumnNames.SUBJECT);
  });

  test('handleSaveChangeTable saves columns, number and trimmed labels', async () => {
    const saveStub = stubRestApi('savePreferences').callsFake(async prefs => {
      return {
        ...preferences,
        ...prefs,
      };
    });
    await setSwitch(ColumnNames.SUBJECT, false);
    await setSwitch('numberSwitch', true);
    await setLabels(' CR,V ');
    const expected = columns.filter(c => c !== ColumnNames.SUBJECT);
    assert.isFalse(getSaveButton().disabled);
    await element.handleSaveChangeTable();
    assert.deepEqual(saveStub.firstCall.args[0].change_table, expected);
    assert.isTrue(saveStub.firstCall.args[0].legacycid_in_change_table);
    assert.equal(saveStub.firstCall.args[0].label_filter, 'CR,V');
    await waitUntil(() => element.prefs.label_filter === 'CR,V');
    await element.updateComplete;
    assert.isTrue(getSaveButton().disabled);
    assert.isTrue(getResetButton().disabled);

    await setSwitch('numberSwitch', false);
    await element.handleSaveChangeTable();
    assert.isFalse(saveStub.secondCall.args[0].legacycid_in_change_table);
  });

  test('Reset restores saved settings without saving', async () => {
    const saveStub = stubRestApi('savePreferences').resolves(preferences);
    await setSwitch(ColumnNames.OWNER, false);
    await setSwitch('numberSwitch', true);
    await setLabels('CR,V');
    assert.isFalse(getSaveButton().disabled);
    assert.isFalse(getResetButton().disabled);
    getResetButton().click();
    await element.updateComplete;
    assert.deepEqual(element.localChangeTableColumns, columns);
    assert.isFalse(element.showNumber);
    assert.equal(element.labelFilterInput, '');
    assert.isTrue(getSwitch(ColumnNames.OWNER).selected);
    assert.isTrue(getSaveButton().disabled);
    assert.isTrue(getResetButton().disabled);
    assert.isFalse(saveStub.called);
  });

  test('restores the last saved labels, not factory defaults', async () => {
    testResolver(userModelToken).setPreferences({
      ...preferences,
      label_filter: 'V',
    });
    await element.updateComplete;
    await setLabels('CR');
    getResetButton().click();
    await element.updateComplete;
    assert.equal(element.labelFilterInput, 'V');
    assert.equal(
      queryAndAssert<MdOutlinedTextField>(element, '#labelsFilter').value,
      'V'
    );
  });

  test('supports additional columns without changing the fixed order', async () => {
    element.defaultColumns = [...element.defaultColumns, 'Additional'];
    await element.updateComplete;
    const option = getSwitch('Additional').closest('.columnOption')!;
    assert.equal(
      option.querySelector('gr-icon')?.getAttribute('icon'),
      'view_column'
    );
    await setSwitch('Additional', true);
    assert.deepEqual(element.localChangeTableColumns, [
      ...columns,
      'Additional',
    ]);
  });

  test('Save and Reset icons follow their actual disabled state', async () => {
    const save = getSaveButton();
    const reset = getResetButton();
    const saveIcon = save.querySelector('gr-icon')!;
    const resetIcon = reset.querySelector('gr-icon')!;
    const disabled = 'rgba(232, 234, 237, 0.38)';
    const onPrimary = 'rgb(0, 0, 0)';
    const link = 'rgb(138, 180, 248)';
    element.style.setProperty('--disabled-foreground', disabled);
    element.style.setProperty('--primary-button-text-color', onPrimary);
    element.style.setProperty('--link-color', link);
    await Promise.all([save.updateComplete, reset.updateComplete]);
    assert.isTrue(save.disabled);
    assert.isTrue(reset.disabled);
    assert.equal(getComputedStyle(saveIcon).color, disabled);
    assert.equal(getComputedStyle(resetIcon).color, disabled);

    await setSwitch('numberSwitch', true);
    await Promise.all([save.updateComplete, reset.updateComplete]);
    assert.isFalse(save.disabled);
    assert.isFalse(reset.disabled);
    assert.equal(getComputedStyle(saveIcon).color, onPrimary);
    assert.equal(getComputedStyle(resetIcon).color, link);

    reset.click();
    await element.updateComplete;
    await Promise.all([save.updateComplete, reset.updateComplete]);
    assert.isTrue(save.disabled);
    assert.isTrue(reset.disabled);
    assert.equal(getComputedStyle(saveIcon).color, disabled);
    assert.equal(getComputedStyle(resetIcon).color, disabled);
  });

  test('Number switch, other columns and labels update the visible unsaved marker', async () => {
    const heading = queryAndAssert<HTMLElement>(element, '#ChangeTableColumns');
    const assertMarker = (dirty: boolean) => {
      const marker = heading.querySelector<HTMLElement>('.unsaved-marker');
      assert.equal(!!marker, dirty);
      assert.equal(getSaveButton().disabled, !dirty);
      assert.equal(getResetButton().disabled, !dirty);
      if (marker) {
        assert.equal(marker.textContent?.trim(), '*');
        assert.isAbove(marker.getBoundingClientRect().width, 0);
      }
    };
    assertMarker(false);
    getSwitch('numberSwitch').click();
    await element.updateComplete;
    assertMarker(true);
    getSwitch('numberSwitch').click();
    await element.updateComplete;
    assertMarker(false);
    await setSwitch(ColumnNames.SUBJECT, false);
    assertMarker(true);
    getResetButton().click();
    await element.updateComplete;
    assertMarker(false);
    await setLabels('CR,V');
    assertMarker(true);
    getResetButton().click();
    await element.updateComplete;
    assertMarker(false);
  });
});
