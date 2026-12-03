/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import * as sinon from 'sinon';
import '../../../test/common-test-setup';
import './gr-list-view';
import {GrListView} from './gr-list-view';
import {GrButton} from '../gr-button/gr-button';
import {queryAndAssert, stubBaseUrl} from '../../../test/test-utils';
import {MdFilledButton} from '@material/web/button/filled-button';
import {MdIconButton} from '@material/web/iconbutton/icon-button';
import {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import {assert, fixture, html, waitUntil} from '@open-wc/testing';
import {testResolver} from '../../../test/common-test-setup';
import {navigationToken} from '../../core/gr-navigation/gr-navigation';

suite('gr-list-view tests', () => {
  let element: GrListView;

  suite('modern layout', () => {
    setup(async () => {
      element = await fixture(html`
        <gr-list-view modern-layout></gr-list-view>
      `);
      await element.updateComplete;
      await Promise.all([
        queryAndAssert<MdFilledButton>(element, '#createNew').updateComplete,
        queryAndAssert<MdOutlinedTextField>(element, '#filterInput')
          .updateComplete,
        queryAndAssert<MdIconButton>(element, '#prevArrow').updateComplete,
        queryAndAssert<MdIconButton>(element, '#nextArrow').updateComplete,
      ]);
    });

    function pageButton(id: '#prevArrow' | '#nextArrow') {
      return queryAndAssert<MdIconButton>(element, id);
    }

    test('provides compact spacing to slotted list content', async () => {
      const row = document.createElement('div');
      row.style.padding = 'var(--list-row-padding)';
      element.appendChild(row);
      await element.updateComplete;
      assert.equal(getComputedStyle(row).padding, '6px 12px');
      assert.equal(
        getComputedStyle(row).getPropertyValue('--list-action-gap').trim(),
        '6px'
      );
      row.remove();
    });

    test('provides a theme-aware header colour to slotted tables', async () => {
      const header = document.createElement('div');
      header.style.backgroundColor = 'var(--list-header-surface)';
      const reference = document.createElement('div');
      reference.style.backgroundColor =
        'color-mix(in srgb, var(--background-color-primary) 88%, ' +
        'var(--primary-text-color))';
      element.append(header, reference);
      await element.updateComplete;

      for (const [surface, text] of [
        ['#ffffff', '#202124'],
        ['#202124', '#e8eaed'],
      ]) {
        element.style.setProperty('--background-color-primary', surface);
        element.style.setProperty('--primary-text-color', text);
        assert.equal(
          getComputedStyle(header).backgroundColor,
          getComputedStyle(reference).backgroundColor
        );
        assert.notEqual(
          getComputedStyle(header).backgroundColor,
          'rgba(0, 0, 0, 0)'
        );
      }
      header.remove();
      reference.remove();
    });

    test('uses compact icon-only pagination controls', async () => {
      const previous = pageButton('#prevArrow');
      const next = pageButton('#nextArrow');
      const current = queryAndAssert<HTMLElement>(element, '.currentPage');
      assert.equal(previous.textContent?.trim(), '');
      assert.equal(next.textContent?.trim(), '');
      assert.exists(previous.querySelector('gr-icon[icon="chevron_left"]'));
      assert.exists(next.querySelector('gr-icon[icon="chevron_right"]'));
      assert.equal(previous.getAttribute('title'), 'Previous page');
      assert.equal(next.getAttribute('title'), 'Next page');
      assert.closeTo(
        previous.getBoundingClientRect().width,
        current.getBoundingClientRect().width,
        1
      );
      assert.closeTo(
        next.getBoundingClientRect().height,
        current.getBoundingClientRect().height,
        1
      );
    });

    test('exposes the current page as accessible text', async () => {
      const current = queryAndAssert<HTMLElement>(element, '.currentPage');
      const prefix = queryAndAssert<HTMLElement>(
        current,
        '.assistive-tech-only'
      );
      assert.isFalse(current.hasAttribute('aria-label'));
      assert.equal(current.getAttribute('aria-current'), 'page');
      assert.equal(current.textContent?.trim(), 'Page 1');
      assert.equal(getComputedStyle(prefix).position, 'absolute');
      assert.equal(getComputedStyle(prefix).width, '1px');
      assert.notEqual(getComputedStyle(prefix).display, 'none');

      element.offset = 50;
      await element.updateComplete;
      assert.equal(current.textContent?.trim(), 'Page 3');
    });

    test('uses theme colours for all pagination button states', async () => {
      element.localPagination = true;
      await element.updateComplete;
      const buttons = [
        pageButton('#prevArrow'),
        pageButton('#nextArrow'),
        queryAndAssert<MdIconButton>(element, '#firstArrow'),
        queryAndAssert<MdIconButton>(element, '#lastArrow'),
      ];

      for (const [primary, deemphasized] of [
        ['#202124', '#5f6368'],
        ['#e8eaed', '#bdc1c6'],
      ]) {
        element.style.setProperty('--primary-text-color', primary);
        element.style.setProperty('--deemphasized-text-color', deemphasized);

        for (const button of buttons) {
          const style = getComputedStyle(button);
          for (const token of [
            'icon-color',
            'hover-icon-color',
            'focus-icon-color',
            'pressed-icon-color',
            'hover-state-layer-color',
            'pressed-state-layer-color',
          ]) {
            assert.equal(
              style.getPropertyValue(`--md-icon-button-${token}`).trim(),
              primary
            );
          }
          assert.equal(
            style
              .getPropertyValue('--md-icon-button-disabled-icon-color')
              .trim(),
            deemphasized
          );
          assert.equal(
            style
              .getPropertyValue('--md-icon-button-disabled-icon-opacity')
              .trim(),
            '1'
          );
          assert.equal(style.opacity, '1');
        }
      }
    });

    test('render', async () => {
      // Wait for Material Web to reflect the create button icon.
      await waitUntil(() =>
        queryAndAssert(element, '#createNew').hasAttribute('has-icon')
      );

      // prettier-ignore
      assert.shadowDom.equal(
        element,
        /* HTML */ `
      <div id="topContainer">
        <div class="listHeading">
          <slot name="heading"></slot>
        </div>
        <div class="sharedListHeading">
          <slot name="mobile-heading"></slot>
        </div>
        <div id="createNewContainer">
          <slot name="createNewContainerTop"></slot>
          <md-filled-button has-icon="" hidden="" id="createNew" value="">
            <gr-icon aria-hidden="true" icon="add" slot="icon"></gr-icon>
            Create New
          </md-filled-button>
          <slot name="createNewContainerBottom"></slot>
        </div>
      </div>
      <div class="afterHeading">
        <slot name="after-heading"></slot>
      </div>
      <div class="filterContainer">
        <md-outlined-text-field
          autocomplete=""
          data-aria-label="Filter"
          has-leading-icon=""
          id="filterInput"
          inputmode=""
          placeholder="Filter"
          type="text"
        >
          <gr-icon aria-hidden="true" icon="search" slot="leading-icon"></gr-icon>
        </md-outlined-text-field>
        <slot name="filter-controls"></slot>
      </div>
      <div class="listSurface">
        <div class="listContent">
          <slot></slot>
        </div>
        <nav aria-label="Pagination" class="pagination">
          <md-icon-button
            class="paginationButton"
            data-aria-label="Previous page"
            disabled=""
            id="prevArrow"
            title="Previous page"
            touch-target="none"
            value=""
          >
            <gr-icon aria-hidden="true" icon="chevron_left"></gr-icon>
          </md-icon-button>
          <span aria-current="page" class="currentPage">
            <span class="assistive-tech-only">Page </span>1
          </span>
          <md-icon-button
            class="paginationButton"
            data-aria-label="Next page"
            disabled=""
            id="nextArrow"
            title="Next page"
            touch-target="none"
            value=""
          >
            <gr-icon aria-hidden="true" icon="chevron_right"></gr-icon>
          </md-icon-button>
        </nav>
      </div>
    `
      );
    });

    test('computeNavLink', () => {
      element.offset = 25;
      element.itemsPerPage = 25;
      element.filter = 'test';
      element.path = '/base/admin/projects';

      stubBaseUrl('/base');

      assert.equal(
        element.computeNavLink(1),
        '/base/admin/projects/q/filter:test,50'
      );

      assert.equal(
        element.computeNavLink(-1),
        '/base/admin/projects/q/filter:test'
      );

      element.filter = undefined;
      assert.equal(element.computeNavLink(1), '/base/admin/projects,50');

      assert.equal(element.computeNavLink(-1), '/base/admin/projects');

      element.filter = 'plugins/';
      assert.equal(
        element.computeNavLink(1),
        '/base/admin/projects/q/filter:plugins/,50'
      );
    });

    test('user input triggers debounced navigation', async () => {
      const setUrl = sinon.stub(testResolver(navigationToken), 'setUrl');
      element.path = '/admin/projects';
      await element.updateComplete;

      const input = queryAndAssert<MdOutlinedTextField>(
        element,
        '#filterInput'
      );
      input.value = 'test';
      input.dispatchEvent(new Event('input', {bubbles: true, composed: true}));

      assert.equal(element.filter, 'test');
      assert.isFalse(setUrl.called);
      await waitUntil(() => setUrl.called);
      assert.deepEqual(setUrl.args, [['/admin/projects/q/filter:test']]);
    });

    test('programmatic filter changes do not trigger navigation', async () => {
      const debounceReloadSpy = sinon.spy(element, 'debounceReload');
      const setUrl = sinon.stub(testResolver(navigationToken), 'setUrl');
      element.path = '/admin/projects';
      const input = queryAndAssert<MdOutlinedTextField>(
        element,
        '#filterInput'
      );

      element.filter = 'test';
      await element.updateComplete;
      await input.updateComplete;
      assert.equal(input.value, 'test');

      element.filter = undefined;
      await element.updateComplete;
      await input.updateComplete;
      assert.equal(input.value, '');

      element.filter = '';
      await element.updateComplete;
      await input.updateComplete;
      assert.equal(input.value, '');
      assert.isFalse(debounceReloadSpy.called);
      assert.isFalse(setUrl.called);
    });

    test('filter codec preserves extra URL filter information', async () => {
      const setUrl = sinon.stub(testResolver(navigationToken), 'setUrl');
      element.path = '/example/items';
      element.filterCodec = {
        decode: filter => filter.slice(filter.indexOf(':') + 1),
        encode: (text, filter) => `${filter.split(':')[0]}:${text}`,
      };
      element.filter = 'category:old';
      await element.updateComplete;
      const input = queryAndAssert<MdOutlinedTextField>(
        element,
        '#filterInput'
      );
      await input.updateComplete;
      assert.equal(input.value, 'old');
      input.value = 'new';
      input.dispatchEvent(new Event('input', {bubbles: true, composed: true}));
      assert.equal(element.filter, 'category:new');
      assert.isFalse(setUrl.called);
      element.applyFilter('other:new');
      await element.updateComplete;
      await input.updateComplete;
      assert.equal(input.value, 'new');
      assert.equal(element.filter, 'other:new');
      assert.isTrue(setUrl.calledOnce);
      const appliedUrl = setUrl.lastCall.args[0];
      assert.equal(element.computeNavLink(0), appliedUrl);
      queryAndAssert(element, '.clearFilterButton').dispatchEvent(
        new MouseEvent('click', {bubbles: true, composed: true})
      );
      await element.updateComplete;
      assert.equal(element.filter, 'other:');
      assert.equal(setUrl.callCount, 2);
      assert.equal(element.computeNavLink(0), setUrl.lastCall.args[0]);
    });

    test('clearing a filter uses an explicit empty-filter destination', async () => {
      const setUrl = sinon.stub(testResolver(navigationToken), 'setUrl');
      element.path = '/Documentation';
      element.emptyFilterUrl = '/Documentation/q/filter:';
      element.filter = 'test';
      await element.updateComplete;
      queryAndAssert(element, '.clearFilterButton').dispatchEvent(
        new MouseEvent('click', {bubbles: true, composed: true})
      );
      assert.isTrue(setUrl.calledOnceWithExactly('/Documentation/q/filter:'));
    });

    test('deleting filter text uses the explicit empty-filter URL', async () => {
      const setUrl = sinon.stub(testResolver(navigationToken), 'setUrl');
      element.path = '/base/Documentation';
      element.emptyFilterUrl = '/base/Documentation/q/filter:';
      element.filter = 'test';
      await element.updateComplete;
      const input = queryAndAssert<MdOutlinedTextField>(
        element,
        '#filterInput'
      );
      await input.updateComplete;
      input.value = '';
      input.dispatchEvent(new Event('input', {bubbles: true, composed: true}));
      assert.equal(element.filter, '');
      await waitUntil(() => setUrl.called);
      assert.deepEqual(setUrl.args, [['/base/Documentation/q/filter:']]);
    });

    test('deleting filter text without an override uses the list path', async () => {
      const setUrl = sinon.stub(testResolver(navigationToken), 'setUrl');
      element.path = '/admin/projects';
      element.filter = 'test';
      await element.updateComplete;
      const input = queryAndAssert<MdOutlinedTextField>(
        element,
        '#filterInput'
      );
      await input.updateComplete;
      input.value = '';
      input.dispatchEvent(new Event('input', {bubbles: true, composed: true}));
      await waitUntil(() => setUrl.called);
      assert.deepEqual(setUrl.args, [['/admin/projects']]);
    });

    test('supports slotted filter controls', async () => {
      const control = document.createElement('button');
      control.slot = 'filter-controls';
      element.appendChild(control);
      await element.updateComplete;
      const slot = queryAndAssert<HTMLSlotElement>(
        element,
        'slot[name="filter-controls"]'
      );
      assert.deepEqual(slot.assignedElements(), [control]);
    });

    test('next button', async () => {
      element.itemsPerPage = 25;
      element.items = Array.from({length: 26});
      element.loading = false;
      await element.updateComplete;
      assert.isFalse(element.hideNextArrow());
      assert.isFalse(pageButton('#nextArrow').disabled);

      element.loading = true;
      await element.updateComplete;
      assert.isTrue(element.hideNextArrow());
      assert.isTrue(pageButton('#nextArrow').disabled);

      element.loading = false;
      await element.updateComplete;
      assert.isFalse(element.hideNextArrow());
      assert.isFalse(pageButton('#nextArrow').disabled);

      element.items = [];
      await element.updateComplete;
      assert.isTrue(element.hideNextArrow());
      assert.isTrue(pageButton('#nextArrow').disabled);

      element.items = Array.from({length: 4});
      await element.updateComplete;
      assert.isTrue(element.hideNextArrow());
      assert.isTrue(pageButton('#nextArrow').disabled);

      element.items = Array.from({length: 25});
      await element.updateComplete;
      assert.isTrue(element.hideNextArrow());
      assert.isTrue(pageButton('#nextArrow').disabled);
    });

    test('prev button', async () => {
      element.loading = true;
      element.offset = 25;
      await element.updateComplete;
      assert.isTrue(pageButton('#prevArrow').disabled);

      element.loading = false;
      element.offset = 0;
      await element.updateComplete;
      assert.isTrue(pageButton('#prevArrow').disabled);

      element.offset = 25;
      await element.updateComplete;
      assert.isFalse(pageButton('#prevArrow').disabled);
    });

    test('first and last buttons require local pagination', async () => {
      assert.isNull(element.shadowRoot!.querySelector('#firstArrow'));
      assert.isNull(element.shadowRoot!.querySelector('#lastArrow'));
      element.localFilter = true;
      await element.updateComplete;
      assert.isNull(element.shadowRoot!.querySelector('nav.pagination'));
      element.localPagination = true;
      await element.updateComplete;
      assert.exists(element.shadowRoot!.querySelector('#firstArrow'));
      assert.exists(element.shadowRoot!.querySelector('#lastArrow'));
    });

    test('jumps to the first and last locally paginated offsets', async () => {
      const setUrl = sinon.stub(testResolver(navigationToken), 'setUrl');
      const changed = sinon.spy();
      element.addEventListener('local-page-changed', changed);
      element.localPagination = true;
      element.itemsPerPage = 30;
      element.items = Array.from({length: 63});
      element.offset = 30;
      await element.updateComplete;
      const first = queryAndAssert<MdIconButton>(element, '#firstArrow');
      const last = queryAndAssert<MdIconButton>(element, '#lastArrow');
      await Promise.all([first.updateComplete, last.updateComplete]);
      assert.isFalse(first.disabled);
      assert.isFalse(last.disabled);

      last.click();
      assert.equal(changed.lastCall.args[0].detail, 60);
      // The caller owns the offset and updates it in response to the event.
      element.offset = 60;
      await element.updateComplete;
      await last.updateComplete;
      assert.isTrue(last.disabled);
      last.click();
      assert.isTrue(changed.calledOnce);

      first.click();
      assert.equal(changed.lastCall.args[0].detail, 0);
      element.offset = 0;
      await element.updateComplete;
      await first.updateComplete;
      assert.isTrue(first.disabled);
      first.click();
      assert.equal(changed.callCount, 2);
      assert.isFalse(setUrl.called);
    });

    test('local jump buttons respect loading and filtered item count', async () => {
      element.localPagination = true;
      element.itemsPerPage = 30;
      element.items = Array.from({length: 60});
      await element.updateComplete;
      const first = queryAndAssert<MdIconButton>(element, '#firstArrow');
      const last = queryAndAssert<MdIconButton>(element, '#lastArrow');
      const changed = sinon.spy();
      element.addEventListener('local-page-changed', changed);
      await last.updateComplete;
      last.click();
      assert.equal(changed.lastCall.args[0].detail, 30);
      element.offset = 30;
      element.loading = true;
      await element.updateComplete;
      await Promise.all([first.updateComplete, last.updateComplete]);
      assert.isTrue(first.disabled);
      assert.isTrue(last.disabled);
      first.click();
      assert.isTrue(changed.calledOnce);

      element.loading = false;
      element.offset = 0;
      for (const length of [0, 1, 30]) {
        element.items = Array.from({length});
        await element.updateComplete;
        assert.isTrue(first.disabled);
        assert.isTrue(last.disabled);
      }
    });

    test('createNew button appears correctly', async () => {
      const button = queryAndAssert<MdFilledButton>(element, '#createNew');
      assert.isTrue(button.hidden);
      element.createNew = true;
      await element.updateComplete;
      assert.isFalse(button.hidden);
    });

    test('fires create clicked event when button tapped', async () => {
      const clickHandler = sinon.stub();
      element.addEventListener('create-clicked', clickHandler);
      element.createNew = true;
      await element.updateComplete;
      const button = queryAndAssert<MdFilledButton>(element, '#createNew');
      await button.updateComplete;
      button.click();
      assert.isTrue(clickHandler.calledOnce);
    });

    test('next/prev links change when path changes', async () => {
      const BRANCHES_PATH = '/path/to/branches';
      const TAGS_PATH = '/path/to/tags';
      element.offset = 25;
      element.itemsPerPage = 25;
      element.items = Array.from({length: 26});
      element.filter = '';
      element.loading = false;
      element.path = BRANCHES_PATH;
      await element.updateComplete;

      const previous = pageButton('#prevArrow');
      const next = pageButton('#nextArrow');
      await Promise.all([previous.updateComplete, next.updateComplete]);
      assert.isFalse(previous.disabled);
      assert.isFalse(next.disabled);
      assert.equal(previous.href, BRANCHES_PATH);
      assert.equal(next.href, `${BRANCHES_PATH},50`);

      element.path = TAGS_PATH;
      await element.updateComplete;
      await Promise.all([previous.updateComplete, next.updateComplete]);
      assert.equal(previous.href, TAGS_PATH);
      assert.equal(next.href, `${TAGS_PATH},50`);

      element.offset = 0;
      await element.updateComplete;
      await Promise.all([previous.updateComplete, next.updateComplete]);
      assert.isTrue(previous.disabled);
      assert.equal(previous.href, '');
      assert.isFalse(next.disabled);
      assert.equal(next.href, `${TAGS_PATH},25`);
    });

    test('computePage', () => {
      element.offset = 0;
      element.itemsPerPage = 25;
      assert.equal(element.computePage(), 1);
      element.offset = 50;
      element.itemsPerPage = 25;
      assert.equal(element.computePage(), 3);
    });
  });

  suite('legacy layout', () => {
    setup(async () => {
      element = await fixture(html`<gr-list-view></gr-list-view>`);
    });

    test('explicit empty-filter URL also works in the legacy layout', async () => {
      const setUrl = sinon.stub(testResolver(navigationToken), 'setUrl');
      element.path = '/Documentation';
      element.emptyFilterUrl = '/Documentation/q/filter:';
      element.filter = 'test';
      await element.updateComplete;
      await waitUntil(() => setUrl.called);
      setUrl.resetHistory();
      element.filter = '';
      await element.updateComplete;
      await waitUntil(() => setUrl.called);
      assert.deepEqual(setUrl.args, [['/Documentation/q/filter:']]);
    });

    test('render', () => {
      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <div id="topContainer">
            <div class="filterContainer">
              <label> Filter: </label>
              <md-outlined-text-field autocomplete="" inputmode="" type="text">
              </md-outlined-text-field>
            </div>
            <div id="createNewContainer">
              <slot name="createNewContainerTop"> </slot>
              <gr-button
                aria-disabled="false"
                hidden=""
                id="createNew"
                link=""
                primary=""
                role="button"
                tabindex="0"
              >
                Create New
              </gr-button>
              <slot name="createNewContainerBottom"> </slot>
            </div>
          </div>
          <slot> </slot>
          <nav>
            Page 1
            <a hidden="" href="" id="prevArrow">
              <gr-icon icon="chevron_left"> </gr-icon>
            </a>
            <a hidden="" href=",25" id="nextArrow">
              <gr-icon icon="chevron_right"> </gr-icon>
            </a>
          </nav>
        `
      );
    });

    test('computeNavLink', () => {
      element.offset = 25;
      element.itemsPerPage = 25;
      element.filter = 'test';
      element.path = '/base/admin/projects';

      stubBaseUrl('/base');

      assert.equal(
        element.computeNavLink(1),
        '/base/admin/projects/q/filter:test,50'
      );

      assert.equal(
        element.computeNavLink(-1),
        '/base/admin/projects/q/filter:test'
      );

      element.filter = undefined;
      assert.equal(element.computeNavLink(1), '/base/admin/projects,50');

      assert.equal(element.computeNavLink(-1), '/base/admin/projects');

      element.filter = 'plugins/';
      assert.equal(
        element.computeNavLink(1),
        '/base/admin/projects/q/filter:plugins/,50'
      );
    });

    test('_onValueChange', async () => {
      let resolve: (url: string) => void;
      const promise = new Promise(r => (resolve = r));
      element.path = '/admin/projects';
      sinon
        .stub(testResolver(navigationToken), 'setUrl')
        .callsFake(r => resolve(r));

      element.filter = 'test';
      await element.updateComplete;

      const url = await promise;
      assert.equal(url, '/admin/projects/q/filter:test');
    });

    test('_filterChanged not reload when swap between falsy values', () => {
      const debounceReloadStub = sinon.stub(element, 'debounceReload');
      element.filter = undefined;
      element.filter = '';
      assert.isFalse(debounceReloadStub.called);
    });

    test('next button', async () => {
      element.itemsPerPage = 25;
      element.items = Array.from({length: 26});
      element.loading = false;
      await element.updateComplete;

      assert.isFalse(element.hideNextArrow());
      element.loading = true;
      assert.isTrue(element.hideNextArrow());
      element.loading = false;
      assert.isFalse(element.hideNextArrow());
      element.items = [];
      assert.isTrue(element.hideNextArrow());
      element.items = Array.from({length: 4});
      assert.isTrue(element.hideNextArrow());
    });

    test('prev button', async () => {
      element.loading = true;
      element.offset = 0;
      await element.updateComplete;
      assert.isTrue(
        queryAndAssert<HTMLAnchorElement>(element, '#prevArrow').hasAttribute(
          'hidden'
        )
      );

      element.loading = false;
      element.offset = 0;
      await element.updateComplete;
      assert.isTrue(
        queryAndAssert<HTMLAnchorElement>(element, '#prevArrow').hasAttribute(
          'hidden'
        )
      );

      element.loading = false;
      element.offset = 5;
      await element.updateComplete;
      assert.isFalse(
        queryAndAssert<HTMLAnchorElement>(element, '#prevArrow').hasAttribute(
          'hidden'
        )
      );
    });

    test('createNew link appears correctly', async () => {
      assert.isTrue(
        queryAndAssert<HTMLDivElement>(element, '#createNew').hidden
      );
      element.createNew = true;
      await element.updateComplete;
      assert.isFalse(
        queryAndAssert<HTMLDivElement>(element, '#createNew').hidden
      );
    });

    test('fires create clicked event when button tapped', async () => {
      const clickHandler = sinon.stub();
      element.addEventListener('create-clicked', clickHandler);
      element.createNew = true;
      await element.updateComplete;
      queryAndAssert<GrButton>(element, '#createNew').click();
      assert.isTrue(clickHandler.called);
    });

    test('next/prev links change when path changes', async () => {
      const BRANCHES_PATH = '/path/to/branches';
      const TAGS_PATH = '/path/to/tags';
      element.offset = 0;
      element.itemsPerPage = 25;
      element.filter = '';
      element.path = BRANCHES_PATH;
      await element.updateComplete;

      assert.dom.equal(
        queryAndAssert(element, 'nav a'),
        /* HTML */ `
          <a hidden="" href="${BRANCHES_PATH}" id="prevArrow">
            <gr-icon icon="chevron_left"> </gr-icon>
          </a>
        `
      );

      element.path = TAGS_PATH;
      await element.updateComplete;

      assert.dom.equal(
        queryAndAssert(element, 'nav a'),
        /* HTML */ `
          <a hidden="" href="${TAGS_PATH}" id="prevArrow">
            <gr-icon icon="chevron_left"> </gr-icon>
          </a>
        `
      );
    });

    test('computePage', () => {
      element.offset = 0;
      element.itemsPerPage = 25;
      assert.equal(element.computePage(), 1);
      element.offset = 50;
      element.itemsPerPage = 25;
      assert.equal(element.computePage(), 3);
    });
    test('legacy layout stays the default', async () => {
      await element.updateComplete;
      assert.isFalse(element.hasAttribute('modern-layout'));
      assert.isFalse(element.hasAttribute('desktop-layout'));
      assert.isNull(element.shadowRoot!.querySelector('.listSurface'));
      assert.equal(
        queryAndAssert(element, '#createNew').localName,
        'gr-button'
      );
    });

    test('unmigrated callers keep the legacy list markup', async () => {
      const legacy = await fixture<GrListView>(
        html`<gr-list-view></gr-list-view>`
      );
      assert.isFalse(legacy.hasAttribute('modern-layout'));
      assert.isNull(legacy.shadowRoot!.querySelector('.listSurface'));
      assert.equal(queryAndAssert(legacy, '#createNew').localName, 'gr-button');
    });
  });
});
