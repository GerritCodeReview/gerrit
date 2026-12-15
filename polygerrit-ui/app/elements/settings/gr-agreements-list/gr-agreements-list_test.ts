/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../../test/common-test-setup';
import './gr-agreements-list';
import {
  queryAndAssert,
  stubRestApi,
  waitEventLoop,
} from '../../../test/test-utils';
import {GrAgreementsList} from './gr-agreements-list';
import {ContributorAgreementInfo} from '../../../types/common';
import {assert, fixture, html} from '@open-wc/testing';

suite('gr-agreements-list tests', () => {
  let element: GrAgreementsList;
  let agreements: ContributorAgreementInfo[] | undefined;

  setup(async () => {
    agreements = [
      {
        url: 'some url',
        description: 'Agreements 1 description',
        name: 'Agreements 1',
      },
    ];
    stubRestApi('getAccountAgreements').callsFake(async () => agreements);
    element = await fixture<GrAgreementsList>(
      html`<gr-agreements-list></gr-agreements-list>`
    );
    await element.loadData();
    await waitEventLoop();
  });

  test('renders', () => {
    // prettier-ignore
    assert.shadowDom.equal(
      element,
      /* HTML */ `
        <div class="desktop-agreements">
          <div class="table-container">
            <table id="agreements" aria-label="Contributor agreements">
              <thead>
                <tr>
                  <th class="nameColumn" scope="col">Name</th>
                  <th class="descriptionColumn" scope="col">Description</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td class="nameColumn">
                    <a class="agreement-link" href="/some url" rel="external">
                      <gr-icon aria-hidden="true" icon="description"></gr-icon>
                      <span>Agreements 1</span>
                    </a>
                  </td>
                  <td class="descriptionColumn">Agreements 1 description</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="actions">
            <md-filled-button has-icon="" href="/settings/new-agreement" value="">
              <gr-icon aria-hidden="true" icon="add" slot="icon"></gr-icon>
              New Contributor Agreement
            </md-filled-button>
          </div>
        </div>
        <div class="mobile-agreements">
          <a class="agreement-card" href="/some url" rel="external">
            <span class="card-icon">
              <gr-icon aria-hidden="true" icon="description"></gr-icon>
            </span>
            <span class="card-content">
              <span class="card-name">Agreements 1</span>
              <span class="card-description">Agreements 1 description</span>
            </span>
            <gr-icon aria-hidden="true" class="card-chevron" icon="chevron_right"></gr-icon>
          </a>
          <a class="agreement-card new-agreement" href="/settings/new-agreement">
            <span class="card-icon">
              <gr-icon aria-hidden="true" icon="add"></gr-icon>
            </span>
            <span class="card-content">
              <span class="card-name">New Contributor Agreement</span>
            </span>
            <gr-icon aria-hidden="true" class="card-chevron" icon="chevron_right"></gr-icon>
          </a>
        </div>
      `
    );
  });

  test('keeps the new agreement link when there are no agreements', async () => {
    for (const value of [[], undefined]) {
      agreements = value;
      await element.loadData();
      await element.updateComplete;
      const root = element.shadowRoot!;
      assert.lengthOf(root.querySelectorAll('tbody tr'), 0);
      assert.lengthOf(root.querySelectorAll('.agreement-card'), 1);
      assert.equal(
        queryAndAssert(element, 'md-filled-button').getAttribute('href'),
        '/settings/new-agreement'
      );
      assert.equal(
        queryAndAssert(element, '.new-agreement').getAttribute('href'),
        '/settings/new-agreement'
      );
    }
  });

  test('renders long agreement names and descriptions', async () => {
    const name = 'LongAgreementName'.repeat(12);
    const description = 'LongAgreementDescription'.repeat(16);
    agreements = [{name, description, url: 'agreement'}];
    await element.loadData();
    await element.updateComplete;
    assert.equal(
      queryAndAssert(element, 'tbody .nameColumn span').textContent?.trim(),
      name
    );
    assert.equal(
      queryAndAssert(element, 'tbody .descriptionColumn').textContent?.trim(),
      description
    );
    const card = queryAndAssert(element, '.agreement-card:not(.new-agreement)');
    assert.equal(card.querySelector('.card-name')?.textContent?.trim(), name);
    assert.equal(
      card.querySelector('.card-description')?.textContent?.trim(),
      description
    );
  });

  test('renders every agreement in the table and mobile cards', async () => {
    agreements = [
      {name: 'Agreement 1', description: 'First', url: 'first'},
      {name: 'Agreement 2', description: 'Second', url: 'second'},
    ];
    await element.loadData();
    await element.updateComplete;
    const root = element.shadowRoot!;
    const links = Array.from(root.querySelectorAll('.agreement-link'));
    const cards = Array.from(
      root.querySelectorAll('.agreement-card:not(.new-agreement)')
    );
    assert.lengthOf(links, 2);
    assert.lengthOf(cards, 2);
    for (const [index, agreement] of agreements.entries()) {
      assert.equal(links[index].textContent?.trim(), agreement.name);
      assert.equal(links[index].getAttribute('href'), `/${agreement.url}`);
      assert.equal(
        cards[index].querySelector('.card-name')?.textContent?.trim(),
        agreement.name
      );
      assert.equal(
        cards[index].querySelector('.card-description')?.textContent?.trim(),
        agreement.description
      );
      assert.equal(cards[index].getAttribute('href'), `/${agreement.url}`);
    }
    assert.lengthOf(root.querySelectorAll('.actions md-filled-button'), 1);
    assert.lengthOf(root.querySelectorAll('.new-agreement'), 1);
    assert.isTrue(
      queryAndAssert(
        element,
        '.mobile-agreements'
      ).lastElementChild!.classList.contains('new-agreement')
    );
  });
});
