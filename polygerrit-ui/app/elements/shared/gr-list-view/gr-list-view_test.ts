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
import {MdOutlinedButton} from '@material/web/button/outlined-button';
import {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import {assert, fixture, html, waitUntil} from '@open-wc/testing';
import {sendMouse, setViewport} from '@web/test-runner-commands';
import {testResolver} from '../../../test/common-test-setup';
import {navigationToken} from '../../core/gr-navigation/gr-navigation';

suite('gr-list-view tests', () => {
  let element: GrListView;

  suite('modern layout', () => {
    setup(async () => {
      element = await fixture(
        html`<gr-list-view modern-layout></gr-list-view>`
      );
      await element.updateComplete;
      await Promise.all([
        queryAndAssert<MdFilledButton>(element, '#createNew').updateComplete,
        queryAndAssert<MdOutlinedTextField>(element, '#filterInput')
          .updateComplete,
        queryAndAssert<MdOutlinedButton>(element, '#prevArrow').updateComplete,
        queryAndAssert<MdOutlinedButton>(element, '#nextArrow').updateComplete,
      ]);
    });

    function pageButton(id: '#prevArrow' | '#nextArrow') {
      return queryAndAssert<MdOutlinedButton>(element, id);
    }

    test('keeps mobile filter spacing and typography consistent', async () => {
      element.removeAttribute('desktop-layout');
      element.removeAttribute('compact-desktop-layout');
      element.createNew = true;
      const title = document.createElement('div');
      title.slot = 'heading';
      title.textContent = 'Groups';
      element.appendChild(title);
      await element.updateComplete;

      const header = queryAndAssert<HTMLElement>(element, '#topContainer');
      const filter = queryAndAssert<MdOutlinedTextField>(
        element,
        '#filterInput'
      );
      const container = queryAndAssert<HTMLElement>(
        element,
        '.filterContainer'
      );
      const style = getComputedStyle(filter);
      assert.equal(getComputedStyle(container).marginBlockStart, '12px');
      assert.equal(getComputedStyle(container).marginBlockEnd, '12px');
      assert.closeTo(
        container.getBoundingClientRect().top -
          header.getBoundingClientRect().bottom,
        12,
        0.5
      );
      assert.equal(style.height, '38px');
      assert.equal(
        style
          .getPropertyValue('--md-outlined-text-field-input-text-size')
          .trim(),
        '12px'
      );

      element.createNew = false;
      await element.updateComplete;
      assert.closeTo(
        container.getBoundingClientRect().top -
          header.getBoundingClientRect().bottom,
        12,
        0.5
      );
    });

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
      reference.style.backgroundColor = 'var(--admin-design-header)';
      element.append(header, reference);
      await element.updateComplete;

      const colours = ['#ffffff', '#202124'].map(surface => {
        element.style.setProperty('--background-color-primary', surface);
        const colour = getComputedStyle(header).backgroundColor;
        assert.equal(colour, getComputedStyle(reference).backgroundColor);
        assert.notEqual(colour, 'rgba(0, 0, 0, 0)');
        return colour;
      });
      assert.notEqual(colours[0], colours[1]);

      header.remove();
      reference.remove();
    });

    test('lets tall list content scroll with the page', async () => {
      element.setAttribute('desktop-layout', '');
      element.removeAttribute('compact-desktop-layout');
      const content = queryAndAssert<HTMLElement>(element, '.listContent');
      const surface = queryAndAssert<HTMLElement>(element, '.listSurface');
      const row = document.createElement('div');
      row.style.height = '150vh';
      element.appendChild(row);
      await element.updateComplete;

      assert.equal(getComputedStyle(surface).overflowY, 'clip');
      assert.equal(getComputedStyle(content).overflowY, 'visible');
      assert.isAtLeast(content.clientHeight, row.offsetHeight);
      content.scrollTop = 100;
      surface.scrollTop = 100;
      assert.equal(content.scrollTop, 0);
      assert.equal(surface.scrollTop, 0);
    });

    test('does not clip wide tables on compact desktop', () => {
      element.setAttribute('desktop-layout', '');
      element.setAttribute('compact-desktop-layout', '');
      const surface = queryAndAssert<HTMLElement>(element, '.listSurface');
      const content = queryAndAssert<HTMLElement>(element, '.listContent');

      assert.equal(getComputedStyle(surface).overflowX, 'visible');
      assert.equal(getComputedStyle(content).overflowX, 'visible');
    });

    test('keeps mobile list content in the page flow', () => {
      element.removeAttribute('desktop-layout');
      element.removeAttribute('compact-desktop-layout');
      const surface = queryAndAssert<HTMLElement>(element, '.listSurface');
      const content = queryAndAssert<HTMLElement>(element, '.listContent');

      assert.equal(getComputedStyle(surface).overflowY, 'visible');
      assert.equal(getComputedStyle(content).overflowY, 'visible');
    });

    test('uses labelled pagination controls', async () => {
      const previous = pageButton('#prevArrow');
      const next = pageButton('#nextArrow');
      const current = queryAndAssert<HTMLElement>(element, '.currentPage');
      assert.equal(previous.textContent?.trim(), 'Previous');
      assert.equal(next.textContent?.trim(), 'Next');
      assert.exists(previous.querySelector('gr-icon[icon="chevron_left"]'));
      assert.exists(next.querySelector('gr-icon[icon="chevron_right"]'));
      assert.equal(previous.getAttribute('title'), 'Previous page');
      assert.equal(next.getAttribute('title'), 'Next page');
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

    test('uses theme colours for pagination', async () => {
      element.style.setProperty('--link-color', '#202124');
      element.style.setProperty('--deemphasized-text-color', '#5f6368');
      for (const button of [
        pageButton('#prevArrow'),
        pageButton('#nextArrow'),
      ]) {
        const style = getComputedStyle(button);
        for (const state of ['hover', 'focus', 'pressed']) {
          for (const token of [
            'label-text-color',
            'icon-color',
            'outline-color',
          ]) {
            assert.equal(
              style
                .getPropertyValue(`--md-outlined-button-${state}-${token}`)
                .trim(),
              '#202124'
            );
          }
        }
        for (const state of ['hover', 'pressed']) {
          assert.equal(
            style
              .getPropertyValue(
                `--md-outlined-button-${state}-state-layer-color`
              )
              .trim(),
            '#202124'
          );
        }
        assert.equal(
          style
            .getPropertyValue('--md-outlined-button-label-text-color')
            .trim(),
          '#202124'
        );
        assert.equal(
          style
            .getPropertyValue('--md-outlined-button-disabled-label-text-color')
            .trim(),
          '#5f6368'
        );
      }
    });

    test('render', async () => {
      // Wait for Material Web to reflect the create button icon.
      await waitUntil(() =>
        queryAndAssert(element, '#createNew').hasAttribute('has-icon')
      );

      assert.exists(queryAndAssert(element, '#filterInput'));
      assert.exists(queryAndAssert(element, '#createNew'));
      assert.exists(queryAndAssert(element, '.listContent slot'));
      assert.exists(queryAndAssert(element, 'nav.pagination'));
      assert.isTrue(pageButton('#prevArrow').disabled);
      assert.isTrue(pageButton('#nextArrow').disabled);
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

    test('local filtering alone hides pagination but local paging shows it', async () => {
      element.localFilter = true;
      await element.updateComplete;
      assert.isNull(element.shadowRoot!.querySelector('nav.pagination'));
      element.localPagination = true;
      await element.updateComplete;
      assert.exists(element.shadowRoot!.querySelector('#prevArrow'));
      assert.exists(element.shadowRoot!.querySelector('#nextArrow'));
      assert.isNull(element.shadowRoot!.querySelector('#firstArrow'));
      assert.isNull(element.shadowRoot!.querySelector('#lastArrow'));
    });

    test('local pagination advances one page and respects boundaries', async () => {
      const setUrl = sinon.stub(testResolver(navigationToken), 'setUrl');
      const changed = sinon.spy();
      element.addEventListener('local-page-changed', changed);
      element.localPagination = true;
      element.itemsPerPage = 30;
      element.items = Array.from({length: 63});
      element.offset = 30;
      await element.updateComplete;
      pageButton('#nextArrow').click();
      assert.equal(changed.lastCall.args[0].detail, 60);
      element.offset = 60;
      await element.updateComplete;
      await pageButton('#nextArrow').updateComplete;
      assert.isTrue(pageButton('#nextArrow').disabled);
      pageButton('#prevArrow').click();
      assert.equal(changed.lastCall.args[0].detail, 30);
      assert.isFalse(setUrl.called);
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

    test('pagination links respond to clicks across the button', async () => {
      const previousViewport = {
        width: window.innerWidth,
        height: window.innerHeight,
      };
      element.path = '/admin/groups';
      element.itemsPerPage = 25;
      element.items = Array.from({length: 26});
      element.offset = 25;
      element.loading = false;
      await element.updateComplete;

      try {
        for (const width of [1280, 390]) {
          await setViewport({width, height: 800});
          await waitUntil(
            () => element.hasAttribute('desktop-layout') === (width === 1280)
          );
          await element.updateComplete;

          const buttons = [
            {button: pageButton('#prevArrow'), href: '/admin/groups'},
            {button: pageButton('#nextArrow'), href: '/admin/groups,50'},
          ];
          for (const {button, href} of buttons) {
            await button.updateComplete;
            button.scrollIntoView({block: 'nearest', inline: 'nearest'});
            const rect = button.getBoundingClientRect();
            const x = Math.round(rect.left + rect.width / 2);
            const y = Math.round(rect.top + rect.height / 2);
            const positions: [number, number][] = [
              [x, y],
              [Math.ceil(rect.left) + 2, y],
              [Math.floor(rect.right) - 2, y],
              [x, Math.ceil(rect.top) + 2],
              [x, Math.floor(rect.bottom) - 2],
            ];

            // Observe actual link activation without leaving the test page.
            const links: string[] = [];
            const onClick = (event: MouseEvent) => {
              const link = event
                .composedPath()
                .find(target => target instanceof HTMLAnchorElement);
              if (link instanceof HTMLAnchorElement) {
                links.push(link.getAttribute('href') ?? '');
              }
              event.preventDefault();
              event.stopPropagation();
            };
            button.addEventListener('click', onClick);
            try {
              for (const position of positions) {
                links.length = 0;
                await sendMouse({type: 'click', position});
                assert.deepEqual(
                  links,
                  [href],
                  `Click at ${position} in the ${width}px viewport`
                );
              }
            } finally {
              button.removeEventListener('click', onClick);
            }
          }
        }
      } finally {
        await setViewport(previousViewport);
      }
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
