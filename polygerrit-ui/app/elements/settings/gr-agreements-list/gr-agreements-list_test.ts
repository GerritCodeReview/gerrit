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

  test('renders the desktop table, mobile cards, and shared action', () => {
    const root = element.shadowRoot!;
    assert.lengthOf(root.querySelectorAll('tbody tr'), 1);
    assert.deepEqual(
      Array.from(root.querySelectorAll('thead th'), cell =>
        cell.textContent?.trim()
      ),
      ['Name', 'Description']
    );
    const link = queryAndAssert(element, '.agreement-link');
    assert.equal(link.getAttribute('href'), '/some url');
    assert.equal(link.textContent?.trim(), 'Agreements 1');
    const card = queryAndAssert(element, '.agreement-card');
    assert.equal(card.getAttribute('href'), '/some url');
    assert.equal(
      card.querySelector('.card-name')?.textContent?.trim(),
      'Agreements 1'
    );
    assert.equal(
      card.querySelector('.card-description')?.textContent?.trim(),
      'Agreements 1 description'
    );
    const button = queryAndAssert(element, '.actions md-outlined-button');
    assert.equal(button.getAttribute('href'), '/settings/new-agreement');
    assert.equal(button.textContent?.trim(), 'New contributor agreement');
  });

  test('keeps the new agreement link when there are no agreements', async () => {
    for (const value of [[], undefined]) {
      agreements = value;
      await element.loadData();
      await element.updateComplete;
      const root = element.shadowRoot!;
      assert.lengthOf(root.querySelectorAll('tbody tr'), 0);
      assert.lengthOf(root.querySelectorAll('.agreement-card'), 0);
      assert.include(
        queryAndAssert(element, '.emptyState').textContent ?? '',
        'No contributor agreements.'
      );
      assert.equal(
        queryAndAssert(element, 'md-outlined-button').getAttribute('href'),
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
    assert.lengthOf(root.querySelectorAll('.actions md-outlined-button'), 1);
    assert.equal(
      queryAndAssert(element, '.actions md-outlined-button').getAttribute(
        'href'
      ),
      '/settings/new-agreement'
    );
  });
});
