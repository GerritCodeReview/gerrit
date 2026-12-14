/**
 * @license
 * Copyright 2016 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../../test/common-test-setup';
import './gr-menu-editor';
import {GrMenuEditor} from './gr-menu-editor';
import {queryAndAssert, waitUntil} from '../../../test/test-utils';
import {MdOutlinedIconButton} from '@material/web/iconbutton/outlined-icon-button';
import {MdFilledButton} from '@material/web/button/filled-button';
import {MdOutlinedButton} from '@material/web/button/outlined-button';
import {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import {MdCheckbox} from '@material/web/checkbox/checkbox';
import {TopMenuItemInfo} from '../../../types/common';
import {assert, fixture, html} from '@open-wc/testing';
import {createDefaultPreferences} from '../../../constants/constants';

suite('gr-menu-editor tests', () => {
  let element: GrMenuEditor;
  let menu: TopMenuItemInfo[];

  function assertMenuNames(expected: string[]) {
    assert.deepEqual(
      element.menuItems.map(item => item.name),
      expected
    );
  }

  function rowButton(index: number, selector: string) {
    return queryAndAssert<MdOutlinedIconButton>(
      element,
      `tbody tr:nth-child(${index + 1}) ${selector}`
    );
  }

  function assertChanged(changed: boolean) {
    const heading = queryAndAssert<HTMLElement>(element, '#Menu');
    const save = queryAndAssert<MdFilledButton>(element, '#save');
    assert.equal(heading.classList.contains('edited'), changed);
    assert.equal(save.disabled, !changed);
    const reset = queryAndAssert<MdOutlinedButton>(element, '#reset');
    assert.equal(reset.disabled, !changed);
    const marker = heading.querySelector<HTMLElement>('.unsaved-marker')!;
    assert.equal(getComputedStyle(marker).position, 'absolute');
    const headingHeight = heading.getBoundingClientRect().height;
    marker.style.display = 'none';
    assert.closeTo(heading.getBoundingClientRect().height, headingHeight, 0.1);
    marker.style.removeProperty('display');
    assert.equal(
      getComputedStyle(marker).visibility,
      changed ? 'visible' : 'hidden'
    );
    assert.equal(marker.textContent?.trim(), '*');
    assert.isAbove(marker.getBoundingClientRect().width, 0);
  }

  async function editField(field: 'name' | 'url', value: string) {
    rowButton(0, '.desktopEditButton').click();
    await element.updateComplete;
    await changeMobileField(
      field === 'name' ? '.mobileEditName' : '.mobileEditUrl',
      value
    );
    queryAndAssert<MdFilledButton>(element, '.mobileDone').click();
    await element.updateComplete;
  }

  setup(async () => {
    element = await fixture<GrMenuEditor>(
      html`<gr-menu-editor></gr-menu-editor>`
    );
    element.style.width = '900px';
    menu = [
      {url: '/first/url', name: 'first name', target: '_blank'},
      {url: '/second/url', name: 'second name'},
      {url: '/third/url', name: 'third name', target: '_blank'},
    ];
    element.originalPrefs = {...createDefaultPreferences(), my: menu};
    element.menuItems = [...menu];
    await element.updateComplete;
  });

  test('renders', () => {
    // prettier-ignore
    assert.shadowDom.equal(
      element,
      /* HTML */ `
        <div class="gr-form-styles">
          <h2 class="heading-2" id="Menu">
            <gr-icon aria-hidden="true" icon="format_list_bulleted"></gr-icon>
            <span class="editable-heading-title">Menu<span
              class="unsaved-marker"
              role="img"
              aria-label="Unsaved changes"
            >*</span></span>
          </h2>
          <p class="description">Customize the links in your navigation menu.</p>
          <fieldset id="menu">
            <div class="table-container">
              <table aria-label="Menu links">
                <thead>
                  <tr>
                    <th scope="col">Title</th>
                    <th scope="col">URL</th>
                    <th class="newTabCell" scope="col">New tab</th>
                    <th class="actionsCell" scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  <tr class="">
                    <td class="nameCell">
                      <div class="desktopName">
                        <span aria-hidden="true" class="dragHandle">
                          <gr-icon icon="drag_indicator"></gr-icon>
                        </span>
                        <span class="text">first name</span>
                      </div>
                    </td>
                    <td class="urlCell">
                      <span class="text">/first/url</span>
                    </td>
                    <td class="newTabCell">
                      <md-checkbox
                        checked=""
                        data-aria-label="Open first name in a new tab"
                      ></md-checkbox>
                    </td>
                    <td class="actionsCell">
                      <div class="rowActions">
                        <md-outlined-icon-button
                          class="desktopEditButton"
                          data-aria-label="Edit first name"
                          title="Edit menu item"
                          value=""
                        >
                          <gr-icon aria-hidden="true" icon="edit"></gr-icon>
                        </md-outlined-icon-button>
                        <md-outlined-icon-button
                          class="moveUpButton"
                          data-aria-label="Move first name up"
                          disabled=""
                          title="Move up"
                          value=""
                        >
                          <gr-icon aria-hidden="true" icon="arrow_upward"></gr-icon>
                        </md-outlined-icon-button>
                        <md-outlined-icon-button
                          class="moveDownButton"
                          data-aria-label="Move first name down"
                          title="Move down"
                          value=""
                        >
                          <gr-icon aria-hidden="true" icon="arrow_downward"></gr-icon>
                        </md-outlined-icon-button>
                        <md-outlined-icon-button
                          class="remove-button"
                          data-aria-label="Delete first name"
                          title="Delete menu item"
                          value=""
                        >
                          <gr-icon aria-hidden="true" icon="delete"></gr-icon>
                        </md-outlined-icon-button>
                      </div>
                    </td>
                    <td class="mobileCell" colspan="4">
                      <div class="mobileCard" data-index="0">
                        <div class="mobileSummary">
                          <span aria-hidden="true" class="dragHandle">
                            <gr-icon icon="drag_indicator"></gr-icon>
                          </span>
                          <div class="mobileDetails">
                            <span class="mobileName">first name</span>
                            <span class="mobileUrl">/first/url</span>
                            <span class="mobileNewTab">Opens in new tab</span>
                          </div>
                          <div class="rowActions">
                            <md-outlined-icon-button
                              class="mobileEditButton"
                              data-aria-label="Edit first name"
                              title="Edit menu item"
                              value=""
                            >
                              <gr-icon aria-hidden="true" icon="edit"></gr-icon>
                            </md-outlined-icon-button>
                            <md-outlined-icon-button
                              class="moveUpButton"
                              data-aria-label="Move first name up"
                              disabled=""
                              title="Move up"
                              value=""
                            >
                              <gr-icon aria-hidden="true" icon="arrow_upward"></gr-icon>
                            </md-outlined-icon-button>
                            <md-outlined-icon-button
                              class="moveDownButton"
                              data-aria-label="Move first name down"
                              title="Move down"
                              value=""
                            >
                              <gr-icon aria-hidden="true" icon="arrow_downward"></gr-icon>
                            </md-outlined-icon-button>
                            <md-outlined-icon-button
                              class="remove-button"
                              data-aria-label="Delete first name"
                              title="Delete menu item"
                              value=""
                            >
                              <gr-icon aria-hidden="true" icon="delete"></gr-icon>
                            </md-outlined-icon-button>
                          </div>
                        </div>
                      </div>
                    </td>
                  </tr>
                  <tr class="">
                    <td class="nameCell">
                      <div class="desktopName">
                        <span aria-hidden="true" class="dragHandle">
                          <gr-icon icon="drag_indicator"></gr-icon>
                        </span>
                        <span class="text">second name</span>
                      </div>
                    </td>
                    <td class="urlCell">
                      <span class="text">/second/url</span>
                    </td>
                    <td class="newTabCell">
                      <md-checkbox data-aria-label="Open second name in a new tab"></md-checkbox>
                    </td>
                    <td class="actionsCell">
                      <div class="rowActions">
                        <md-outlined-icon-button
                          class="desktopEditButton"
                          data-aria-label="Edit second name"
                          title="Edit menu item"
                          value=""
                        >
                          <gr-icon aria-hidden="true" icon="edit"></gr-icon>
                        </md-outlined-icon-button>
                        <md-outlined-icon-button
                          class="moveUpButton"
                          data-aria-label="Move second name up"
                          title="Move up"
                          value=""
                        >
                          <gr-icon aria-hidden="true" icon="arrow_upward"></gr-icon>
                        </md-outlined-icon-button>
                        <md-outlined-icon-button
                          class="moveDownButton"
                          data-aria-label="Move second name down"
                          title="Move down"
                          value=""
                        >
                          <gr-icon aria-hidden="true" icon="arrow_downward"></gr-icon>
                        </md-outlined-icon-button>
                        <md-outlined-icon-button
                          class="remove-button"
                          data-aria-label="Delete second name"
                          title="Delete menu item"
                          value=""
                        >
                          <gr-icon aria-hidden="true" icon="delete"></gr-icon>
                        </md-outlined-icon-button>
                      </div>
                    </td>
                    <td class="mobileCell" colspan="4">
                      <div class="mobileCard" data-index="1">
                        <div class="mobileSummary">
                          <span aria-hidden="true" class="dragHandle">
                            <gr-icon icon="drag_indicator"></gr-icon>
                          </span>
                          <div class="mobileDetails">
                            <span class="mobileName">second name</span>
                            <span class="mobileUrl">/second/url</span>
                          </div>
                          <div class="rowActions">
                            <md-outlined-icon-button
                              class="mobileEditButton"
                              data-aria-label="Edit second name"
                              title="Edit menu item"
                              value=""
                            >
                              <gr-icon aria-hidden="true" icon="edit"></gr-icon>
                            </md-outlined-icon-button>
                            <md-outlined-icon-button
                              class="moveUpButton"
                              data-aria-label="Move second name up"
                              title="Move up"
                              value=""
                            >
                              <gr-icon aria-hidden="true" icon="arrow_upward"></gr-icon>
                            </md-outlined-icon-button>
                            <md-outlined-icon-button
                              class="moveDownButton"
                              data-aria-label="Move second name down"
                              title="Move down"
                              value=""
                            >
                              <gr-icon aria-hidden="true" icon="arrow_downward"></gr-icon>
                            </md-outlined-icon-button>
                            <md-outlined-icon-button
                              class="remove-button"
                              data-aria-label="Delete second name"
                              title="Delete menu item"
                              value=""
                            >
                              <gr-icon aria-hidden="true" icon="delete"></gr-icon>
                            </md-outlined-icon-button>
                          </div>
                        </div>
                      </div>
                    </td>
                  </tr>
                  <tr class="">
                    <td class="nameCell">
                      <div class="desktopName">
                        <span aria-hidden="true" class="dragHandle">
                          <gr-icon icon="drag_indicator"></gr-icon>
                        </span>
                        <span class="text">third name</span>
                      </div>
                    </td>
                    <td class="urlCell">
                      <span class="text">/third/url</span>
                    </td>
                    <td class="newTabCell">
                      <md-checkbox
                        checked=""
                        data-aria-label="Open third name in a new tab"
                      ></md-checkbox>
                    </td>
                    <td class="actionsCell">
                      <div class="rowActions">
                        <md-outlined-icon-button
                          class="desktopEditButton"
                          data-aria-label="Edit third name"
                          title="Edit menu item"
                          value=""
                        >
                          <gr-icon aria-hidden="true" icon="edit"></gr-icon>
                        </md-outlined-icon-button>
                        <md-outlined-icon-button
                          class="moveUpButton"
                          data-aria-label="Move third name up"
                          title="Move up"
                          value=""
                        >
                          <gr-icon aria-hidden="true" icon="arrow_upward"></gr-icon>
                        </md-outlined-icon-button>
                        <md-outlined-icon-button
                          class="moveDownButton"
                          data-aria-label="Move third name down"
                          disabled=""
                          title="Move down"
                          value=""
                        >
                          <gr-icon aria-hidden="true" icon="arrow_downward"></gr-icon>
                        </md-outlined-icon-button>
                        <md-outlined-icon-button
                          class="remove-button"
                          data-aria-label="Delete third name"
                          title="Delete menu item"
                          value=""
                        >
                          <gr-icon aria-hidden="true" icon="delete"></gr-icon>
                        </md-outlined-icon-button>
                      </div>
                    </td>
                    <td class="mobileCell" colspan="4">
                      <div class="mobileCard" data-index="2">
                        <div class="mobileSummary">
                          <span aria-hidden="true" class="dragHandle">
                            <gr-icon icon="drag_indicator"></gr-icon>
                          </span>
                          <div class="mobileDetails">
                            <span class="mobileName">third name</span>
                            <span class="mobileUrl">/third/url</span>
                            <span class="mobileNewTab">Opens in new tab</span>
                          </div>
                          <div class="rowActions">
                            <md-outlined-icon-button
                              class="mobileEditButton"
                              data-aria-label="Edit third name"
                              title="Edit menu item"
                              value=""
                            >
                              <gr-icon aria-hidden="true" icon="edit"></gr-icon>
                            </md-outlined-icon-button>
                            <md-outlined-icon-button
                              class="moveUpButton"
                              data-aria-label="Move third name up"
                              title="Move up"
                              value=""
                            >
                              <gr-icon aria-hidden="true" icon="arrow_upward"></gr-icon>
                            </md-outlined-icon-button>
                            <md-outlined-icon-button
                              class="moveDownButton"
                              data-aria-label="Move third name down"
                              disabled=""
                              title="Move down"
                              value=""
                            >
                              <gr-icon aria-hidden="true" icon="arrow_downward"></gr-icon>
                            </md-outlined-icon-button>
                            <md-outlined-icon-button
                              class="remove-button"
                              data-aria-label="Delete third name"
                              title="Delete menu item"
                              value=""
                            >
                              <gr-icon aria-hidden="true" icon="delete"></gr-icon>
                            </md-outlined-icon-button>
                          </div>
                        </div>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div class="addForm">
              <h3 class="addTitle">Add menu link</h3>
              <div class="addFields">
                <div class="addField">
                  <span class="addFieldLabel">New title</span>
                  <md-outlined-text-field
                    autocomplete=""
                    class="newNameInput showBlueFocusBorder"
                    data-aria-label="New title"
                    inputmode=""
                    placeholder="e.g. My Changes"
                    type="text"
                  ></md-outlined-text-field>
                </div>
                <div class="addField">
                  <span class="addFieldLabel">New URL</span>
                  <md-outlined-text-field
                    autocomplete=""
                    class="newUrlInput showBlueFocusBorder"
                    data-aria-label="New URL"
                    inputmode=""
                    placeholder="e.g. /q/owner:self"
                    type="text"
                  ></md-outlined-text-field>
                </div>
                <label class="newTabControl">
                  <md-checkbox data-aria-label="Open new menu link in a new tab"></md-checkbox>
                  <span>New tab</span>
                </label>
                <md-filled-button disabled="" id="add" value="" has-icon="">
                  <gr-icon aria-hidden="true" icon="add" slot="icon"></gr-icon>
                  Add
                </md-filled-button>
              </div>
            </div>
            <div class="menuActions">
              <md-filled-button disabled="" id="save" value="" has-icon="">
                <gr-icon aria-hidden="true" icon="check" slot="icon"></gr-icon>
                Save Changes
              </md-filled-button>
              <md-outlined-button disabled="" id="reset" value="" has-icon="">
                <gr-icon aria-hidden="true" icon="refresh" slot="icon"></gr-icon>
                Reset
              </md-outlined-button>
            </div>
          </fieldset>
        </div>
      `
    );
  });

  test('renders the add menu item fields with labels', () => {
    const field = queryAndAssert<MdOutlinedTextField>(element, '.newNameInput');
    const label = queryAndAssert<HTMLElement>(element, '.addFieldLabel');
    assert.equal(label.textContent?.trim(), 'New title');
    assert.equal(field.label, '');
    assert.equal(field.placeholder, 'e.g. My Changes');
    assert.lengthOf(element.renderRoot.querySelectorAll('.addFieldLabel'), 2);
  });

  test('desktop table leaves room for the watched changes URL', async () => {
    element.style.width = '740px';
    const watchedUrl = '/q/is:watched+is:open';
    element.menuItems = [
      {...menu[0], name: 'Watched Changes', url: watchedUrl},
    ];
    await element.updateComplete;
    const cell = queryAndAssert<HTMLElement>(element, '.urlCell');
    await waitUntil(() => getComputedStyle(cell).display === 'table-cell');
    const text = queryAndAssert<HTMLElement>(cell, '.text');
    assert.equal(text.textContent, watchedUrl);
    const range = document.createRange();
    range.selectNodeContents(text);
    assert.lengthOf(range.getClientRects(), 1);
    const cellBounds = cell.getBoundingClientRect();
    assert.isAtLeast(range.getBoundingClientRect().left, cellBounds.left);
    assert.isAtMost(range.getBoundingClientRect().right, cellBounds.right);
    const actions = queryAndAssert<HTMLElement>(element, 'tbody .actionsCell');
    const actionBounds = actions.getBoundingClientRect();
    for (const button of actions.querySelectorAll('md-outlined-icon-button')) {
      const rect = button.getBoundingClientRect();
      assert.isAtLeast(rect.left, actionBounds.left - 1);
      assert.isAtMost(rect.right, actionBounds.right + 1);
    }
  });

  test('mobile cards have one visible edit button', async () => {
    element.style.width = '300px';
    element.menuItems = [
      {
        ...menu[0],
        name: 'Watched Changes',
        url: '/q/' + 'long-query'.repeat(12),
      },
    ];
    await element.updateComplete;
    const mobile = queryAndAssert<HTMLElement>(element, '.mobileCell');
    await waitUntil(() => getComputedStyle(mobile).display === 'block');
    const desktop = queryAndAssert<HTMLElement>(element, 'tbody .nameCell');
    assert.equal(getComputedStyle(desktop).display, 'none');
    const card = queryAndAssert<HTMLElement>(element, '.mobileCard');
    assert.lengthOf(card.querySelectorAll('.mobileEditButton'), 1);
  });

  async function startMobileEdit(index = 0) {
    element.style.width = '300px';
    await element.updateComplete;
    rowButton(index, '.mobileEditButton').click();
    await element.updateComplete;
    return queryAndAssert<HTMLElement>(element, '.mobileEditForm');
  }

  async function changeMobileField(selector: string, value: string) {
    const field = queryAndAssert<MdOutlinedTextField>(element, selector);
    field.value = value;
    field.dispatchEvent(new Event('input'));
    await element.updateComplete;
  }

  test('Reset is enabled only for changed menu items or an edited draft', async () => {
    const reset = queryAndAssert<MdOutlinedButton>(element, '#reset');
    assertChanged(false);
    await startMobileEdit();
    assert.isTrue(reset.disabled);
    await changeMobileField('.mobileEditName', 'Unsaved title');
    assert.isFalse(reset.disabled);
    assert.isTrue(queryAndAssert<MdFilledButton>(element, '#save').disabled);
    await changeMobileField('.mobileEditName', menu[0].name);
    assert.isTrue(reset.disabled);
    await changeMobileField('.mobileEditUrl', '/unsaved/url');
    assert.isFalse(reset.disabled);
    reset.click();
    await element.updateComplete;
    assert.deepEqual(element.menuItems, menu);
    assert.isNull(element.renderRoot.querySelector('.mobileEditForm'));
    assertChanged(false);
  });

  test('disabled menu move icons use the disabled foreground', async () => {
    const disabled = 'rgba(232, 234, 237, 0.38)';
    element.style.setProperty('--disabled-foreground', disabled);
    element.style.setProperty('--primary-text-color', 'rgb(232, 234, 237)');
    const up = rowButton(0, '.moveUpButton');
    const down = rowButton(0, '.moveDownButton');
    await Promise.all([up.updateComplete, down.updateComplete]);
    assert.isTrue(up.disabled);
    assert.isFalse(down.disabled);
    const upIcon = up.querySelector('gr-icon')!;
    const downIcon = down.querySelector('gr-icon')!;
    assert.equal(getComputedStyle(upIcon).color, disabled);
    assert.equal(getComputedStyle(downIcon).color, 'rgb(232, 234, 237)');
  });

  test('mobile Apply applies all item fields locally, then Save persists', async () => {
    await startMobileEdit();
    assert.equal(
      queryAndAssert<MdOutlinedTextField>(element, '.mobileEditName').value,
      menu[0].name
    );
    assert.equal(
      queryAndAssert<MdOutlinedTextField>(element, '.mobileEditUrl').value,
      menu[0].url
    );
    await changeMobileField('.mobileEditName', 'My dashboard');
    await changeMobileField('.mobileEditUrl', '/dashboard/new');
    queryAndAssert<MdCheckbox>(element, '.mobileEditTarget').click();
    await element.updateComplete;
    assert.deepEqual(element.menuItems, menu);
    assert.isTrue(
      queryAndAssert<HTMLElement>(element, '#Menu').classList.contains('edited')
    );
    assert.isTrue(queryAndAssert<MdFilledButton>(element, '#save').disabled);
    queryAndAssert<MdFilledButton>(element, '.mobileDone').click();
    await element.updateComplete;
    assert.deepEqual(element.menuItems[0], {
      name: 'My dashboard',
      url: '/dashboard/new',
    });
    assertChanged(true);
    assert.equal(element.originalPrefs.my[0].name, menu[0].name);
    queryAndAssert<MdFilledButton>(element, '#save').click();
    await waitUntil(() => element.originalPrefs.my[0].name === 'My dashboard');
    await element.updateComplete;
    assertChanged(false);
  });

  test('mobile Cancel discards the whole draft and retains previous changes', async () => {
    element.menuItems = [{...menu[0], name: 'Pending name'}, ...menu.slice(1)];
    await startMobileEdit();
    await changeMobileField('.mobileEditName', 'Discard this');
    await changeMobileField('.mobileEditUrl', '/discard');
    queryAndAssert<MdCheckbox>(element, '.mobileEditTarget').click();
    await element.updateComplete;
    queryAndAssert<MdOutlinedButton>(element, '.mobileCancel').click();
    await element.updateComplete;
    assert.deepEqual(element.menuItems[0], {...menu[0], name: 'Pending name'});
    assertChanged(true);
  });

  test('mobile Apply refuses empty values and reverting clears the asterisk', async () => {
    await startMobileEdit();
    await changeMobileField('.mobileEditName', '   ');
    assert.isTrue(
      queryAndAssert<MdFilledButton>(element, '.mobileDone').disabled
    );
    await changeMobileField('.mobileEditName', 'Changed');
    queryAndAssert<MdFilledButton>(element, '.mobileDone').click();
    await element.updateComplete;
    assertChanged(true);
    await startMobileEdit();
    await changeMobileField('.mobileEditName', menu[0].name);
    queryAndAssert<MdFilledButton>(element, '.mobileDone').click();
    await element.updateComplete;
    assertChanged(false);
  });

  test('mobile edit stays visible when resized to desktop', async () => {
    await startMobileEdit();
    element.style.width = '900px';
    const cell = queryAndAssert<HTMLElement>(
      element,
      'tr.mobileEditing .mobileCell'
    );
    await waitUntil(() => getComputedStyle(cell).display === 'table-cell');
    assert.isAbove(cell.getBoundingClientRect().width, 0);
    queryAndAssert<MdOutlinedButton>(element, '.mobileCancel').click();
    await element.updateComplete;
    assertChanged(false);
  });

  test('mobile actions reorder and delete entries directly', async () => {
    element.style.width = '300px';
    await element.updateComplete;
    assert.isTrue(rowButton(0, '.mobileCell .moveUpButton').disabled);
    assert.isTrue(rowButton(2, '.mobileCell .moveDownButton').disabled);
    rowButton(0, '.mobileCell .moveDownButton').click();
    await element.updateComplete;
    assertMenuNames(['second name', 'first name', 'third name']);
    rowButton(1, '.mobileCell .remove-button').click();
    await element.updateComplete;
    assertMenuNames(['second name', 'third name']);
    assertChanged(true);
  });

  test('desktop uses one edit button and applies all fields together', async () => {
    const row = queryAndAssert<HTMLElement>(element, 'tbody tr');
    assert.lengthOf(row.querySelectorAll('.desktopEditButton'), 1);
    assert.lengthOf(
      row.querySelectorAll('.actionsCell md-outlined-icon-button'),
      4
    );
    rowButton(0, '.desktopEditButton').click();
    await element.updateComplete;
    await changeMobileField('.mobileEditName', 'Updated title');
    await changeMobileField('.mobileEditUrl', '/updated/url');
    assert.deepEqual(element.menuItems, menu);
    assert.isTrue(queryAndAssert<MdFilledButton>(element, '#save').disabled);
    queryAndAssert<MdFilledButton>(element, '.mobileDone').click();
    await element.updateComplete;
    assert.deepEqual(element.menuItems[0], {
      ...menu[0],
      name: 'Updated title',
      url: '/updated/url',
    });
    assertChanged(true);
  });

  async function dragSetup(mobile = true) {
    element.style.width = mobile ? '300px' : '900px';
    await element.updateComplete;
    const cell = queryAndAssert<HTMLElement>(element, '.mobileCell');
    await waitUntil(
      () => getComputedStyle(cell).display === (mobile ? 'block' : 'none')
    );
    const rows = Array.from(element.shadowRoot!.querySelectorAll('tbody tr'));
    const handles = rows.map(row =>
      queryAndAssert<HTMLElement>(
        row,
        mobile ? '.mobileCell .dragHandle' : '.nameCell .dragHandle'
      )
    );
    // Synthetic PointerEvents are not active browser pointers. Stub only the
    // capture API; exercise the real event listeners and layout calculations.
    handles.forEach(handle => {
      handle.setPointerCapture = () => {};
    });
    const send = (handle: HTMLElement, type: string, y: number, id = 1) => {
      const event = new PointerEvent(type, {
        pointerId: id,
        pointerType: 'mouse',
        isPrimary: true,
        button: 0,
        clientY: y,
        bubbles: true,
        cancelable: true,
      });
      handle.dispatchEvent(event);
      return event;
    };
    const center = (index: number) => {
      const rect = rows[index].getBoundingClientRect();
      return (rect.top + rect.bottom) / 2;
    };
    return {rows, handles, send, center};
  }

  test('drag prevents selection and moves a card even past the last row', async () => {
    const {rows, handles, send, center} = await dragSetup();
    const start = send(handles[0], 'pointerdown', center(0));
    assert.isTrue(start.defaultPrevented);
    const end = rows[2].getBoundingClientRect().bottom + 8;
    send(handles[0], 'pointermove', end);
    await element.updateComplete;
    const lifted = queryAndAssert<HTMLElement>(element, '.mobileCard.dragging');
    assert.notEqual(getComputedStyle(lifted).transform, 'none');
    assert.equal(getComputedStyle(lifted).userSelect, 'none');
    assert.equal(
      queryAndAssert<HTMLElement>(element, '.mobileCard.dropTarget').dataset
        .index,
      '2'
    );
    send(handles[0], 'pointerup', end);
    await element.updateComplete;
    assertMenuNames(['second name', 'third name', 'first name']);
    assertChanged(true);
    assert.isNull(element.shadowRoot!.querySelector('.mobileCard.dragging'));

    send(handles[2], 'pointerdown', center(2));
    send(handles[2], 'pointerup', center(0) - 8);
    await element.updateComplete;
    assertMenuNames(['first name', 'second name', 'third name']);
    assertChanged(false);
  });

  test('desktop drag reorders and restoring the order clears unsaved changes', async () => {
    const {handles, send, center} = await dragSetup(false);
    send(handles[0], 'pointerdown', center(0));
    send(handles[0], 'pointermove', center(2));
    await element.updateComplete;
    assert.isNotNull(element.shadowRoot!.querySelector('tr.desktopDragging'));
    send(handles[0], 'pointerup', center(2));
    await element.updateComplete;
    assertMenuNames(['second name', 'third name', 'first name']);
    assertChanged(true);
    send(handles[2], 'pointerdown', center(2));
    send(handles[2], 'pointerup', center(0));
    await element.updateComplete;
    assertMenuNames(['first name', 'second name', 'third name']);
    assertChanged(false);
  });

  test('dragging between cards does not cancel the drop', async () => {
    const {rows, handles, send, center} = await dragSetup();
    const gap =
      (rows[0].getBoundingClientRect().bottom +
        rows[1].getBoundingClientRect().top) /
      2;
    send(handles[2], 'pointerdown', center(2));
    send(handles[2], 'pointerup', gap);
    await element.updateComplete;
    assert.notEqual(element.menuItems[2].name, 'third name');
    assertChanged(true);
  });

  test('unrelated pointers and cancelled drags do not reorder items', async () => {
    const {handles, send, center} = await dragSetup();
    send(handles[0], 'pointerdown', center(0));
    send(handles[0], 'pointerup', center(2), 2);
    await element.updateComplete;
    assert.isNotNull(element.shadowRoot!.querySelector('.mobileCard.dragging'));
    send(handles[0], 'pointermove', center(2));
    send(handles[0], 'pointercancel', center(2));
    await element.updateComplete;
    assertMenuNames(['first name', 'second name', 'third name']);
    assertChanged(false);
    assert.isNull(element.shadowRoot!.querySelector('.mobileCard.dragging'));
    send(handles[0], 'pointerdown', center(0));
    send(handles[0], 'lostpointercapture', center(2));
    await element.updateComplete;
    assert.isNull(element.shadowRoot!.querySelector('.mobileCard.dragging'));
    assertChanged(false);
  });

  test('add button disabled until both fields are filled', async () => {
    const add = queryAndAssert<MdFilledButton>(element, '#add');
    assert.isTrue(add.disabled);
    element.newName = 'new name';
    await element.updateComplete;
    assert.isTrue(add.disabled);
    element.newUrl = '/new/url';
    await element.updateComplete;
    assert.isFalse(add.disabled);
  });

  test('add and remove item restores clean state', async () => {
    assertChanged(false);
    element.newName = 'new name';
    element.newUrl = '/new/url';
    await element.updateComplete;
    queryAndAssert<MdFilledButton>(element, '#add').click();
    await element.updateComplete;
    assert.deepEqual(element.menuItems[3], {name: 'new name', url: '/new/url'});
    assertChanged(true);
    rowButton(3, '.remove-button').click();
    await element.updateComplete;
    assert.deepEqual(element.menuItems, menu);
    assertChanged(false);
  });

  test('move items down and undo', async () => {
    rowButton(1, '.moveDownButton').click();
    await element.updateComplete;
    assertMenuNames(['first name', 'third name', 'second name']);
    assertChanged(true);
    assert.isTrue(rowButton(2, '.moveDownButton').disabled);
    rowButton(2, '.moveUpButton').click();
    await element.updateComplete;
    assertMenuNames(['first name', 'second name', 'third name']);
    assertChanged(false);
  });

  test('move items up', async () => {
    rowButton(2, '.moveUpButton').click();
    await element.updateComplete;
    rowButton(1, '.moveUpButton').click();
    await element.updateComplete;
    assertMenuNames(['third name', 'first name', 'second name']);
    assert.isTrue(rowButton(0, '.moveUpButton').disabled);
    assertChanged(true);
  });

  test('move item down and save', async () => {
    rowButton(1, '.moveDownButton').click();
    await element.updateComplete;
    assertChanged(true);
    queryAndAssert<MdFilledButton>(element, '#save').click();
    await waitUntil(() => element.originalPrefs.my[1].name === 'third name');
    await element.updateComplete;
    assertMenuNames(['first name', 'third name', 'second name']);
    assertChanged(false);
  });

  test('move item down and reset', async () => {
    rowButton(1, '.moveDownButton').click();
    await element.updateComplete;
    assertChanged(true);
    queryAndAssert<MdOutlinedButton>(element, '#reset').click();
    await element.updateComplete;
    assertMenuNames(['first name', 'second name', 'third name']);
    assertChanged(false);
  });

  test('remove all items and add to an empty menu', async () => {
    rowButton(1, '.remove-button').click();
    await element.updateComplete;
    assertMenuNames(['first name', 'third name']);
    for (let i = 0; i < 2; i++) {
      rowButton(0, '.remove-button').click();
      await element.updateComplete;
    }
    assertMenuNames([]);
    element.newName = 'new name';
    element.newUrl = 'new url';
    element.handleAddButton();
    assertMenuNames(['new name']);
  });

  test('editing and restoring name clears unsaved state', async () => {
    await editField('name', 'updated name');
    assert.equal(element.menuItems[0].name, 'updated name');
    assertChanged(true);
    await editField('name', menu[0].name);
    assertChanged(false);
  });

  test('editing and restoring URL clears unsaved state', async () => {
    await editField('url', '/updated/url');
    assert.equal(element.menuItems[0].url, '/updated/url');
    assertChanged(true);
    await editField('url', menu[0].url);
    assertChanged(false);
  });

  test('checkbox toggle does not leave dirty state after reverting', async () => {
    const checkbox = queryAndAssert<MdCheckbox>(
      element,
      'tbody tr:nth-child(2) md-checkbox'
    );
    checkbox.click();
    await element.updateComplete;
    assertChanged(true);
    checkbox.click();
    await element.updateComplete;
    assert.deepEqual(element.menuItems, menu);
    assertChanged(false);
  });

  test('desktop Cancel discards the draft without discarding pending changes', async () => {
    await editField('name', 'Pending name');
    rowButton(0, '.desktopEditButton').click();
    await element.updateComplete;
    await changeMobileField('.mobileEditName', 'Discard this');
    await changeMobileField('.mobileEditUrl', '/discard');
    queryAndAssert<MdCheckbox>(element, '.mobileEditTarget').click();
    await element.updateComplete;
    queryAndAssert<MdOutlinedButton>(element, '.mobileCancel').click();
    await element.updateComplete;
    assert.deepEqual(element.menuItems[0], {...menu[0], name: 'Pending name'});
    assertChanged(true);
  });
});
