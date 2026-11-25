/**
 * @license
 * Copyright 2015 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../../test/common-test-setup';
import './gr-account-dropdown';
import {assert, fixture, html, waitUntil} from '@open-wc/testing';
import {GrAccountDropdown} from './gr-account-dropdown';
import {GrAvatar} from '../../shared/gr-avatar/gr-avatar';
import {AccountInfo} from '../../../types/common';
import {createServerInfo} from '../../../test/test-data-generators';
import {query, queryAndAssert, stubRestApi} from '../../../test/test-utils';

suite('gr-account-dropdown tests', () => {
  let element: GrAccountDropdown;

  setup(async () => {
    element = await fixture(html`<gr-account-dropdown></gr-account-dropdown>`);
  });

  test('renders', async () => {
    element.account = {name: 'John Doe', email: 'john@doe.com'} as AccountInfo;
    await element.updateComplete;

    assert.shadowDom.equal(
      element,
      /* HTML */ `
        <gr-dropdown useiconbutton="">
          <span
            aria-label="John Doe"
            class="generated-avatar"
            role="img"
            style="background-color: #37474f"
            title="John Doe"
          >
            J
          </span>
        </gr-dropdown>
      `
    );
  });

  test('generated avatar uses username for an empty name', async () => {
    element.account = {name: '', username: 'john'};
    await element.updateComplete;

    const avatar = queryAndAssert<HTMLElement>(element, '.generated-avatar');
    assert.equal(avatar.textContent?.trim(), 'J');
    assert.equal(avatar.getAttribute('aria-label'), 'john');
  });

  test('generated avatar uses ? for an empty resolved name', async () => {
    element.config = {
      ...createServerInfo(),
      user: {anonymous_coward_name: ''},
    };
    element.account = {name: ''};
    await element.updateComplete;

    const avatar = queryAndAssert<HTMLElement>(element, '.generated-avatar');
    assert.equal(avatar.textContent?.trim(), '?');
    assert.equal(avatar.getAttribute('aria-label'), '');
  });

  test('generated avatar uses ? for a whitespace-only name', async () => {
    element.account = {name: '   '};
    await element.updateComplete;

    const avatar = queryAndAssert<HTMLElement>(element, '.generated-avatar');
    assert.equal(avatar.textContent?.trim(), '?');
    assert.equal(avatar.getAttribute('aria-label'), '   ');
  });

  test('generates an avatar when the avatar plugin is disabled', async () => {
    element.getConfigModel().updateServerConfig({
      ...createServerInfo(),
      plugin: {has_avatars: false, js_resource_paths: []},
    });
    element.account = {
      name: 'John Doe',
      avatars: [{url: 'https://example.com/avatar.png', height: 56}],
    };
    await element.updateComplete;

    const avatar = queryAndAssert<HTMLElement>(element, '.generated-avatar');
    assert.equal(avatar.textContent?.trim(), 'J');
    assert.isUndefined(query(element, 'gr-avatar'));
  });

  suite('avatar plugin enabled', () => {
    setup(() => {
      const config = {
        ...createServerInfo(),
        plugin: {has_avatars: true, js_resource_paths: []},
      };
      stubRestApi('getConfig').resolves(config);
      element.getConfigModel().updateServerConfig(config);
    });

    test('renders a 28px plugin avatar when available', async () => {
      element.account = {
        name: 'John Doe',
        avatars: [
          {
            url: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
            height: 56,
          },
        ],
      };
      await element.updateComplete;

      const avatar = queryAndAssert<GrAvatar>(element, 'gr-avatar');
      await avatar.updateComplete;
      await waitUntil(() => !avatar.hidden);
      assert.isUndefined(query(element, '.generated-avatar'));
      assert.equal(avatar.getAttribute('aria-label'), 'John Doe');
      assert.equal(avatar.title, 'John Doe');
      assert.equal(avatar.imageSize, 56);
      assert.equal(getComputedStyle(avatar).width, '28px');
      assert.equal(getComputedStyle(avatar).height, '28px');
    });

    test('generates an avatar when the account has no avatars', async () => {
      for (const avatars of [undefined, []]) {
        element.account = {name: 'John Doe', avatars};
        await element.updateComplete;

        const avatar = queryAndAssert<HTMLElement>(
          element,
          '.generated-avatar'
        );
        assert.equal(avatar.textContent?.trim(), 'J');
        assert.equal(getComputedStyle(avatar).width, '28px');
        assert.equal(getComputedStyle(avatar).height, '28px');
        assert.isUndefined(query(element, 'gr-avatar'));
      }
    });
  });

  test('account information', () => {
    element.account = {name: 'John Doe', email: 'john@doe.com'} as AccountInfo;
    assert.deepEqual(element.topContent, [
      {text: 'John Doe', bold: true},
      {text: 'john@doe.com'},
    ]);
  });

  test('test for account without a name', () => {
    element.account = {id: '0001'} as AccountInfo;
    assert.deepEqual(element.topContent, [
      {text: 'Name of user not set', bold: true},
      {text: ''},
    ]);
  });

  test('test for account without a name but using config', () => {
    element.config = {
      ...createServerInfo(),
      user: {
        anonymous_coward_name: 'WikiGerrit',
      },
    };
    element.account = {id: '0001'} as AccountInfo;
    assert.deepEqual(element.topContent, [
      {text: 'WikiGerrit', bold: true},
      {text: ''},
    ]);
  });

  test('test for account name as an email', () => {
    element.config = {
      ...createServerInfo(),
      user: {
        anonymous_coward_name: 'WikiGerrit',
      },
    };
    element.account = {email: 'john@doe.com'} as AccountInfo;
    assert.deepEqual(element.topContent, [
      {text: 'john@doe.com', bold: true},
      {text: 'john@doe.com'},
    ]);
  });

  test('switch account', () => {
    // Missing params.
    assert.isUndefined(element.getLinks());
    assert.isUndefined(element.getLinks(undefined));

    // No switch account link.
    assert.equal(element.getLinks('', '')!.length, 3);

    // Unparameterized switch account link.
    let links = element.getLinks('/switch-account', '')!;
    assert.equal(links.length, 4);
    assert.deepEqual(links[2], {
      name: 'Switch account',
      url: '/switch-account',
      external: true,
    });

    // Parameterized switch account link.
    links = element.getLinks('/switch-account${path}', '/c/123')!;
    assert.equal(links.length, 4);
    assert.deepEqual(links[2], {
      name: 'Switch account',
      url: '/switch-account/c/123',
      external: true,
    });
  });

  test('interpolateUrl', () => {
    const replacements = {
      foo: 'bar',
      test: 'TEST',
    };
    const interpolate = (url: string) =>
      element.interpolateUrl(url, replacements);

    assert.equal(interpolate('test'), 'test');
    assert.equal(interpolate('${test}'), 'TEST');
    assert.equal(
      interpolate('${}, ${test}, ${TEST}, ${foo}'),
      '${}, TEST, , bar'
    );
  });
});
