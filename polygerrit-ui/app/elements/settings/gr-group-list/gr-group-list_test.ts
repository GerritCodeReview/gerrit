/**
 * @license
 * Copyright 2016 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../../test/common-test-setup';
import './gr-group-list';
import {GrGroupList} from './gr-group-list';
import {GroupId, GroupInfo, GroupName} from '../../../types/common';
import {stubRestApi, waitEventLoop} from '../../../test/test-utils';
import {assert, fixture, html} from '@open-wc/testing';
import {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import {MdOutlinedIconButton} from '@material/web/iconbutton/outlined-icon-button';

suite('gr-group-list tests', () => {
  let element: GrGroupList;
  let groups: GroupInfo[];

  function group(
    name: string,
    visible = false,
    description?: string
  ): GroupInfo {
    return {
      id: encodeURIComponent(name) as GroupId,
      name: name as GroupName,
      options: {visible_to_all: visible},
      description,
    };
  }

  setup(async () => {
    groups = [
      group('Group 1', false, 'Group 1 description'),
      group('Group 2', true),
      group('Group 3'),
    ];
    stubRestApi('getAccountGroups').callsFake(async () => groups);
    element = await fixture<GrGroupList>(html`<gr-group-list></gr-group-list>`);
    await element.loadData();
    await waitEventLoop();
  });

  function links() {
    return Array.from(
      element.shadowRoot!.querySelectorAll<HTMLAnchorElement>('.groupLink')
    );
  }

  function groupNames() {
    return links().map(link => link.querySelector('.groupLabel')?.textContent);
  }

  function previous() {
    return element.shadowRoot!.querySelector<MdOutlinedIconButton>(
      '#previous'
    )!;
  }

  function next() {
    return element.shadowRoot!.querySelector<MdOutlinedIconButton>('#next')!;
  }

  function range() {
    return element.shadowRoot!.querySelector('.range')?.textContent?.trim();
  }

  async function search(value: string) {
    const field =
      element.shadowRoot!.querySelector<MdOutlinedTextField>('#filter')!;
    field.value = value;
    field.dispatchEvent(new Event('input', {bubbles: true, composed: true}));
    await element.updateComplete;
  }

  test('renders', () => {
    // prettier-ignore
    assert.shadowDom.equal(
      element,
      /* HTML */ `
        <div class="toolbar">
          <md-outlined-text-field
            aria-label="Search groups"
            autocomplete="off"
            id="filter"
            inputmode=""
            placeholder="Search groups"
            type="text"
          >
            <gr-icon aria-hidden="true" icon="search" slot="leading-icon"></gr-icon>
          </md-outlined-text-field>
          <span class="pageSize">25 per page</span>
        </div>
        <div class="tableContainer">
          <table aria-label="Groups" id="groups" role="table">
            <thead role="rowgroup">
              <tr role="row">
                <th class="nameColumn" role="columnheader" scope="col">Group</th>
                <th role="columnheader" scope="col">Description</th>
                <th class="visibleCell" role="columnheader" scope="col">
                  Visible to all
                </th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              <tr role="row">
                <td class="nameColumn" role="cell">
                  <div class="groupName">
                    <a class="groupLink" href="/admin/groups/Group+1">
                      <span class="groupIcon">
                        <gr-icon aria-hidden="true" icon="group"></gr-icon>
                      </span>
                      <span class="groupLabel">Group 1</span>
                      <gr-icon aria-hidden="true" class="chevron" icon="chevron_right"></gr-icon>
                    </a>
                  </div>
                </td>
                <td class="descriptionCell" role="cell">Group 1 description</td>
                <td class="visibleCell" role="cell">
                  <span class="visibility">
                    <gr-icon aria-hidden="true" icon="visibility_off"></gr-icon>
                    <span class="desktopVisibility">No</span>
                    <span class="mobileVisibility">Not visible to all</span>
                  </span>
                </td>
              </tr>
              <tr role="row">
                <td class="nameColumn" role="cell">
                  <div class="groupName">
                    <a class="groupLink" href="/admin/groups/Group+2">
                      <span class="groupIcon">
                        <gr-icon aria-hidden="true" icon="group"></gr-icon>
                      </span>
                      <span class="groupLabel">Group 2</span>
                      <gr-icon aria-hidden="true" class="chevron" icon="chevron_right"></gr-icon>
                    </a>
                  </div>
                </td>
                <td class="descriptionCell" role="cell"></td>
                <td class="visibleCell" role="cell">
                  <span class="visibility visible">
                    <gr-icon aria-hidden="true" icon="visibility"></gr-icon>
                    <span class="desktopVisibility">Yes</span>
                    <span class="mobileVisibility">Visible to all</span>
                  </span>
                </td>
              </tr>
              <tr role="row">
                <td class="nameColumn" role="cell">
                  <div class="groupName">
                    <a class="groupLink" href="/admin/groups/Group+3">
                      <span class="groupIcon">
                        <gr-icon aria-hidden="true" icon="group"></gr-icon>
                      </span>
                      <span class="groupLabel">Group 3</span>
                      <gr-icon aria-hidden="true" class="chevron" icon="chevron_right"></gr-icon>
                    </a>
                  </div>
                </td>
                <td class="descriptionCell" role="cell"></td>
                <td class="visibleCell" role="cell">
                  <span class="visibility">
                    <gr-icon aria-hidden="true" icon="visibility_off"></gr-icon>
                    <span class="desktopVisibility">No</span>
                    <span class="mobileVisibility">Not visible to all</span>
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div aria-label="Group pagination" class="pagination" role="group">
          <span class="range" role="status">1–3 of 3 groups</span>
          <div class="pageActions">
            <md-outlined-icon-button
              aria-label="Previous page"
              disabled=""
              id="previous"
              title="Previous page"
              value=""
            >
              <gr-icon aria-hidden="true" icon="chevron_left"></gr-icon>
            </md-outlined-icon-button>
            <div class="pageNumbers">
              <button
                aria-current="page"
                aria-label="Page 1"
                class="pageNumber"
                type="button"
              >
                1
              </button>
            </div>
            <md-outlined-icon-button
              aria-label="Next page"
              disabled=""
              id="next"
              title="Next page"
              value=""
            >
              <gr-icon aria-hidden="true" icon="chevron_right"></gr-icon>
            </md-outlined-icon-button>
          </div>
        </div>
      `
    );
  });

  test('group icon and name share a single navigable link', () => {
    const rows = element.shadowRoot!.querySelectorAll('tbody tr');
    assert.lengthOf(rows, groups.length);
    rows.forEach((row, index) => {
      const link = row.querySelector<HTMLAnchorElement>('.groupLink')!;
      assert.lengthOf(row.querySelectorAll('a[href]'), 1);
      assert.equal(
        link.getAttribute('href'),
        element._computeGroupPath(groups[index])
      );
      assert.equal(row.querySelector('.groupIcon')?.closest('a'), link);
      assert.equal(row.querySelector('.groupLabel')?.closest('a'), link);
      assert.equal(row.querySelector('.chevron')?.closest('a'), link);
    });
  });

  test('shows Yes or No on desktop and full visibility labels on mobile', async () => {
    const root = element.shadowRoot!;
    const desktopLabels = Array.from(
      root.querySelectorAll<HTMLElement>('.desktopVisibility')
    );
    const mobileLabels = Array.from(
      root.querySelectorAll<HTMLElement>('.mobileVisibility')
    );

    assert.deepEqual(
      desktopLabels.map(label => label.textContent?.trim()),
      ['No', 'Yes', 'No']
    );
    assert.deepEqual(
      mobileLabels.map(label => label.textContent?.trim()),
      ['Not visible to all', 'Visible to all', 'Not visible to all']
    );

    element.style.width = '800px';
    await element.updateComplete;
    desktopLabels.forEach(label =>
      assert.notEqual(getComputedStyle(label).display, 'none')
    );
    mobileLabels.forEach(label =>
      assert.equal(getComputedStyle(label).display, 'none')
    );

    element.style.width = '320px';
    await element.updateComplete;
    desktopLabels.forEach(label =>
      assert.equal(getComputedStyle(label).display, 'none')
    );
    mobileLabels.forEach(label =>
      assert.notEqual(getComputedStyle(label).display, 'none')
    );
  });

  test('searches names and descriptions case-insensitively', async () => {
    await search('  DESCRIPTION  ');
    assert.deepEqual(groupNames(), ['Group 1']);
    await search('group 2');
    assert.deepEqual(groupNames(), ['Group 2']);
    await search('');
    assert.lengthOf(links(), 3);
  });

  test('shows 25 groups per page and disables unavailable directions', async () => {
    groups = Array.from({length: 52}, (_, i) =>
      group(`Group ${String(i + 1).padStart(2, '0')}`)
    );
    await element.loadData();
    await element.updateComplete;
    assert.lengthOf(links(), 25);
    assert.equal(range(), '1–25 of 52 groups');
    assert.isTrue(previous().disabled);
    assert.isFalse(next().disabled);
    next().click();
    await element.updateComplete;
    assert.equal(range(), '26–50 of 52 groups');
    assert.equal(groupNames()[0], 'Group 26');
    next().click();
    await element.updateComplete;
    assert.lengthOf(links(), 2);
    assert.equal(range(), '51–52 of 52 groups');
    assert.isTrue(next().disabled);
    previous().click();
    await element.updateComplete;
    assert.equal(range(), '26–50 of 52 groups');
  });

  test('numbered pagination and search reset', async () => {
    groups = Array.from({length: 75}, (_, i) =>
      group(`Group ${String(i + 1).padStart(2, '0')}`)
    );
    await element.loadData();
    await element.updateComplete;
    element
      .shadowRoot!.querySelector<HTMLButtonElement>('[aria-label="Page 3"]')!
      .click();
    await element.updateComplete;
    assert.equal(range(), '51–75 of 75 groups');
    await search('Group 01');
    assert.equal(range(), '1–1 of 1 group');
    assert.isTrue(previous().disabled);
    await search('');
    assert.equal(range(), '1–25 of 75 groups');
  });

  test('distinguishes no results from an empty group list', async () => {
    await search('missing');
    assert.equal(
      element.shadowRoot!.querySelector('.emptyState')?.textContent?.trim(),
      'No matching groups.'
    );
    await search('');
    groups = [];
    await element.loadData();
    await element.updateComplete;
    assert.equal(
      element.shadowRoot!.querySelector('.emptyState')?.textContent?.trim(),
      'You are not a member of any groups.'
    );
  });

  test('sorts without modifying the REST API array', async () => {
    groups = [group('Zulu'), group('Alpha')];
    await element.loadData();
    await element.updateComplete;
    assert.deepEqual(
      groups.map(group => group.name),
      ['Zulu' as GroupName, 'Alpha' as GroupName]
    );
    assert.deepEqual(groupNames(), ['Alpha', 'Zulu']);
  });

  test('decodes the group ID before routing', () => {
    const encoded = group('user/test');
    assert.equal(element._computeGroupPath(encoded), '/admin/groups/user/test');
    assert.isUndefined(element._computeGroupPath());
  });
});
