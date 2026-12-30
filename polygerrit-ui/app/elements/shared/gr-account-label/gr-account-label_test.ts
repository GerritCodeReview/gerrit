/**
 * @license
 * Copyright 2016 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../../test/common-test-setup';
import './gr-account-label';
import '../../core/gr-account-dropdown/gr-account-dropdown';
import {GrAccountDropdown} from '../../core/gr-account-dropdown/gr-account-dropdown';
import {
  query,
  queryAndAssert,
  spyRestApi,
  stubRestApi,
  waitEventLoop,
} from '../../../test/test-utils';
import {GrAccountLabel} from './gr-account-label';
import {AccountDetailInfo, ServerInfo} from '../../../types/common';
import {
  createAccountDetailWithIdNameAndEmail,
  createChange,
  createPluginConfig,
  createServerInfo,
} from '../../../test/test-data-generators';
import {assert, fixture, html, waitUntil} from '@open-wc/testing';
import {GrButton} from '../gr-button/gr-button';

suite('gr-account-label tests', () => {
  let element: GrAccountLabel;
  const kermit: AccountDetailInfo = {
    ...createAccountDetailWithIdNameAndEmail(31),
    name: 'kermit',
  };

  setup(async () => {
    stubRestApi('getAccount').resolves(kermit);
    stubRestApi('getLoggedIn').resolves(false);
    stubRestApi('getConfig').resolves({
      ...createServerInfo(),
      plugin: {
        ...createPluginConfig(),
        has_avatars: true,
      },
      user: {
        anonymous_coward_name: 'Anonymous Coward',
      },
    });
    element = await fixture(html`<gr-account-label></gr-account-label>`);
    await element.updateComplete;
  });

  test('renders', async () => {
    element.account = kermit;
    await element.updateComplete;
    assert.shadowDom.equal(
      element,
      /* HTML */ `
        <div class="container">
          <gr-hovercard-account for="hovercardTarget"></gr-hovercard-account>
          <span class="hovercardTargetWrapper">
            <gr-avatar hidden="" imagesize="32"> </gr-avatar>
            <span
              class="name"
              id="hovercardTarget"
              part="gr-account-label-text"
              role="button"
              tabindex="0"
            >
              kermit
            </span>
            <gr-endpoint-decorator
              class="accountStatusDecorator"
              name="account-status-icon"
            >
              <gr-endpoint-param name="accountId"></gr-endpoint-param>
              <span class="rightSidePadding"></span>
            </gr-endpoint-decorator>
          </span>
        </div>
      `
    );
  });

  test('renders clickable', async () => {
    element.account = kermit;
    element.clickable = true;
    await element.updateComplete;
    assert.shadowDom.equal(
      element,
      /* HTML */ `
        <div class="container">
          <gr-hovercard-account for="hovercardTarget"></gr-hovercard-account>
          <a class="ownerLink" href="/q/owner:user-31@" tabindex="-1">
            <span class="hovercardTargetWrapper">
              <gr-avatar hidden="" imagesize="32"> </gr-avatar>
              <span
                class="name"
                id="hovercardTarget"
                part="gr-account-label-text"
                role="button"
                tabindex="0"
              >
                kermit
              </span>
              <gr-endpoint-decorator
                class="accountStatusDecorator"
                name="account-status-icon"
              >
                <gr-endpoint-param name="accountId"></gr-endpoint-param>
                <span class="rightSidePadding"></span>
              </gr-endpoint-decorator>
            </span>
          </a>
        </div>
      `
    );
  });

  suite('generated avatars', () => {
    const pluginConfig = {
      ...createServerInfo(),
      plugin: {...createPluginConfig(), has_avatars: true},
    };

    setup(async () => {
      element.account = kermit;
      element.config = pluginConfig;
      await element.updateComplete;
    });

    test('preserves existing avatar behaviour when not opted in', async () => {
      assert.isFalse(element.generateAvatar);
      assert.isUndefined(query(element, '.generated-avatar'));
      assert.isDefined(query(element, 'gr-avatar'));
      element.config = {
        ...pluginConfig,
        plugin: {...pluginConfig.plugin, has_avatars: false},
      };
      await element.updateComplete;
      assert.isUndefined(query(element, '.generated-avatar'));
      assert.isUndefined(query(element, 'gr-avatar'));
    });

    test('matches the header avatar even with a different display name', async () => {
      element.generateAvatar = true;
      element.clickable = true;
      element.account = {
        ...kermit,
        name: 'Paladox',
        display_name: 'Reviewer',
        avatars: [],
      };
      element.config = {
        ...pluginConfig,
        plugin: {...pluginConfig.plugin, has_avatars: false},
      };
      await element.updateComplete;

      const header = await fixture<GrAccountDropdown>(
        html`<gr-account-dropdown></gr-account-dropdown>`
      );
      header.account = element.account;
      header.config = element.config;
      await header.updateComplete;
      const headerAvatar = queryAndAssert<HTMLElement>(
        header,
        '.generated-avatar'
      );
      const avatar = queryAndAssert<HTMLElement>(element, '.generated-avatar');
      assert.equal(avatar.textContent?.trim(), 'P');
      assert.equal(
        avatar.textContent?.trim(),
        headerAvatar.textContent?.trim()
      );
      assert.equal(
        avatar.style.backgroundColor,
        headerAvatar.style.backgroundColor
      );
      assert.equal(avatar.getAttribute('aria-hidden'), 'true');
      assert.isNotNull(avatar.closest('a.ownerLink'));
      assert.isTrue(element.avatarShown);
      assert.equal(
        queryAndAssert(element, '#hovercardTarget').textContent?.trim(),
        'Reviewer'
      );
      assert.isUndefined(query(element, 'gr-avatar'));
    });

    test('generates an avatar when enabled but the account has no image', async () => {
      element.generateAvatar = true;
      for (const avatars of [undefined, []]) {
        element.account = {...kermit, avatars};
        await element.updateComplete;
        assert.equal(
          queryAndAssert(element, '.generated-avatar').textContent?.trim(),
          'K'
        );
        assert.isTrue(element.avatarShown);
        assert.isUndefined(query(element, 'gr-avatar'));
      }
    });

    test('switches between image and generated avatar as data changes', async () => {
      element.generateAvatar = true;
      element.account = {
        ...kermit,
        avatars: [
          {
            url: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
            height: 32,
          },
        ],
      };
      await element.updateComplete;
      const avatar = queryAndAssert<HTMLElement>(element, 'gr-avatar');
      await waitUntil(() => !avatar.hidden);
      assert.isUndefined(query(element, '.generated-avatar'));
      const imageWidth = avatar.getBoundingClientRect().width;
      element.account = {...kermit, avatars: []};
      await element.updateComplete;
      assert.equal(
        queryAndAssert(element, '.generated-avatar').getBoundingClientRect()
          .width,
        imageWidth
      );
      assert.isUndefined(query(element, 'gr-avatar'));
    });

    test('hideAvatar suppresses both image and generated avatars', async () => {
      element.generateAvatar = true;
      element.hideAvatar = true;
      for (const avatars of [
        [],
        [
          {
            url: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
            height: 32,
          },
        ],
      ]) {
        element.account = {...kermit, avatars};
        await element.updateComplete;
        assert.isFalse(element.avatarShown);
        assert.isUndefined(query(element, '.generated-avatar'));
        assert.isUndefined(query(element, 'gr-avatar'));
      }
    });
  });

  suite('_computeName', () => {
    test('not showing anonymous', () => {
      const account = {name: 'Wyatt'};
      assert.deepEqual(element.computeName(account, false), 'Wyatt');
    });

    test('showing anonymous but no config', () => {
      const account = {};
      assert.deepEqual(element.computeName(account, false), 'Anonymous');
    });

    test('test for Anonymous Coward user and replace with Anonymous', () => {
      const config: ServerInfo = {
        ...createServerInfo(),
        user: {
          anonymous_coward_name: 'Anonymous Coward',
        },
      };
      const account = {};
      assert.deepEqual(
        element.computeName(account, false, config),
        'Anonymous'
      );
    });

    test('test for anonymous_coward_name', () => {
      const config = {
        ...createServerInfo(),
        user: {
          anonymous_coward_name: 'TestAnon',
        },
      };
      const account = {};
      assert.deepEqual(element.computeName(account, false, config), 'TestAnon');
    });
  });

  suite('attention set', () => {
    setup(async () => {
      element.highlightAttention = true;
      element.config = {
        ...createServerInfo(),
        user: {anonymous_coward_name: 'Anonymous Coward'},
      };
      element.selfAccount = kermit;
      element.account = {
        ...createAccountDetailWithIdNameAndEmail(42),
        name: 'ernie',
      };
      element.change = {
        ...createChange(),
        attention_set: {
          42: {
            account: createAccountDetailWithIdNameAndEmail(42),
          },
        },
        owner: kermit,
        reviewers: {},
      };
      await waitEventLoop();
    });

    test('show attention button', () => {
      const button = queryAndAssert(element, '#attentionButton');
      assert.ok(button);
      assert.isNull(button.getAttribute('disabled'));
    });

    test('tap attention button', async () => {
      const apiSpy = spyRestApi('removeFromAttentionSet');
      const button = queryAndAssert<GrButton>(element, '#attentionButton');
      assert.ok(button);
      assert.isNull(button.getAttribute('disabled'));
      button.click();
      assert.isTrue(apiSpy.calledOnce);
      assert.equal(apiSpy.lastCall.args[1], 42);
    });

    test('no status icons attribute', async () => {
      queryAndAssert(
        element,
        'gr-endpoint-decorator[name="account-status-icon"]'
      );

      element.noStatusIcons = true;
      await element.updateComplete;

      assert.notExists(
        query(element, 'gr-endpoint-decorator[name="account-status-icon"]')
      );
    });
  });
});
