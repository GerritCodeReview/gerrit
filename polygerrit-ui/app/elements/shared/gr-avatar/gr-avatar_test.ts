/**
 * @license
 * Copyright 2015 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../../test/common-test-setup';
import './gr-avatar';
import {GrAvatar} from './gr-avatar';
import {getGeneratedAvatar} from '../../../utils/avatar-util';
import {AvatarInfo} from '../../../types/common';
import {
  createAccountWithEmailOnly,
  createAccountWithId,
  createServerInfo,
} from '../../../test/test-data-generators';
import {assert, fixture, html} from '@open-wc/testing';
import {
  isVisible,
  queryAndAssert,
  stubRestApi,
  waitUntil,
} from '../../../test/test-utils';

suite('gr-avatar tests', () => {
  let element: GrAvatar;
  const defaultAvatars: AvatarInfo[] = [
    {
      url: 'https://cdn.example.com/s12-p/photo.jpg',
      height: 12,
    },
  ];

  test('renders hidden when no config is set', async () => {
    stubRestApi('getConfig').resolves(undefined);
    const accountWithId = {
      ...createAccountWithId(123),
      avatars: defaultAvatars,
    };
    element = await fixture(
      html`<gr-avatar .account=${accountWithId}></gr-avatar>`
    );

    assert.isFalse(isVisible(element));
  });

  test('renders hidden when config does not use avatars', async () => {
    stubRestApi('getConfig').resolves({
      ...createServerInfo(),
      plugin: {has_avatars: false, js_resource_paths: []},
    });
    const accountWithId = {
      ...createAccountWithId(123),
      avatars: defaultAvatars,
    };
    element = await fixture(
      html`<gr-avatar .account=${accountWithId}></gr-avatar>`
    );

    assert.isFalse(isVisible(element));
  });

  test('generates the header avatar only when opted in', async () => {
    stubRestApi('getConfig').resolves(undefined);
    element = await fixture(
      html`<gr-avatar
        generate-avatar
        .account=${{name: 'Jane Roe'}}
      ></gr-avatar>`
    );
    assert.isFalse(element.hidden);
    const initial = queryAndAssert<HTMLElement>(element, '.generatedInitial');
    const expected = getGeneratedAvatar('Jane Roe');
    assert.equal(initial.textContent?.trim(), expected.initial);
    const colour = document.createElement('span');
    colour.style.backgroundColor = expected.color;
    assert.equal(initial.style.backgroundColor, colour.style.backgroundColor);
    element.generateAvatar = false;
    await element.updateComplete;
    assert.isTrue(element.hidden);
    assert.isNull(element.shadowRoot!.querySelector('.generatedInitial'));
  });

  test('prefers a plugin avatar and restores the fallback after account changes', async () => {
    stubRestApi('getConfig').resolves({
      ...createServerInfo(),
      plugin: {has_avatars: true, js_resource_paths: []},
    });
    const photo =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
    const account = {
      ...createAccountWithId(123),
      name: 'Jane Roe',
      avatars: [{height: 32, url: photo}],
    };
    element = await fixture(
      html`<gr-avatar
        generate-avatar
        .account=${account}
        .imageSize=${32}
      ></gr-avatar>`
    );
    await waitUntil(() => !!element.style.backgroundImage);
    await element.updateComplete;
    assert.isNull(element.shadowRoot!.querySelector('.generatedInitial'));
    element.account = {name: 'Jerry Davis'};
    await element.updateComplete;
    assert.equal(element.style.backgroundImage, '');
    assert.equal(
      queryAndAssert(element, '.generatedInitial').textContent?.trim(),
      'J'
    );
    element.account = undefined;
    await element.updateComplete;
    assert.isTrue(element.hidden);
  });

  suite('config has avatars', () => {
    setup(async () => {
      stubRestApi('getConfig').resolves({
        ...createServerInfo(),
        plugin: {has_avatars: true, js_resource_paths: []},
      });
    });

    let generatedUrl: string | undefined;

    setup(() => {
      // Prevent 404s by stubbing buildAvatarURL to return data URI for local paths
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const orig = (GrAvatar.prototype as any).buildAvatarURL;
      sinon
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .stub(GrAvatar.prototype as any, 'buildAvatarURL')
        .callsFake(function (this: GrAvatar, account: unknown) {
          const url = orig.call(this, account);
          if (url.startsWith('/accounts/')) {
            generatedUrl = url;
            return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
          }
          return url;
        });
    });

    test('loads correct size', async () => {
      const accountWithId = {
        ...createAccountWithId(123),
        avatars: defaultAvatars,
      };
      element = await fixture(
        html`<gr-avatar .account=${accountWithId} .imageSize=${64}></gr-avatar>`
      );

      assert.isTrue(isVisible(element));
      assert.equal(generatedUrl, '/accounts/123/avatar?s=64');
    });

    test('loads using id', async () => {
      const accountWithId = {
        ...createAccountWithId(123),
        avatars: defaultAvatars,
      };
      element = await fixture(
        html`<gr-avatar .account=${accountWithId}></gr-avatar>`
      );

      assert.isTrue(isVisible(element));
      assert.equal(generatedUrl, '/accounts/123/avatar?s=16');
    });

    test('loads using email', async () => {
      const accountWithEmail = {
        ...createAccountWithEmailOnly('foo@gmail.com'),
        avatars: defaultAvatars,
      };
      element = await fixture(
        html`<gr-avatar .account=${accountWithEmail}></gr-avatar>`
      );

      assert.isTrue(isVisible(element));
      assert.equal(generatedUrl, '/accounts/foo%40gmail.com/avatar?s=16');
    });

    test('loads using name', async () => {
      const accountWithName = {
        name: 'John Doe',
        avatars: defaultAvatars,
      };
      element = await fixture(
        html`<gr-avatar .account=${accountWithName}></gr-avatar>`
      );

      assert.isTrue(isVisible(element));
      assert.equal(generatedUrl, '/accounts/John%20Doe/avatar?s=16');
    });

    test('loads using username', async () => {
      const accountWithUsername = {
        username: 'John_Doe',
        avatars: defaultAvatars,
      };
      element = await fixture(
        html`<gr-avatar .account=${accountWithUsername}></gr-avatar>`
      );

      assert.isTrue(isVisible(element));
      assert.equal(generatedUrl, '/accounts/John_Doe/avatar?s=16');
    });

    test('loads using custom URL from matching height', async () => {
      const accountWithCustomAvatars = {
        ...createAccountWithId(123),
        avatars: [
          {
            url: 'https://cdn.example.com/s12-p/photo.jpg',
            height: 12,
          },
          {
            url: 'https://cdn.example.com/s16-p/photo.jpg',
            height: 16,
          },
          {
            url: 'https://cdn.example.com/s100-p/photo.jpg',
            height: 100,
          },
        ],
      };
      element = await fixture(
        html`<gr-avatar .account=${accountWithCustomAvatars}></gr-avatar>`
      );

      assert.isTrue(isVisible(element));
      assert.equal(
        element.style.backgroundImage,
        'url("https://cdn.example.com/s16-p/photo.jpg")'
      );
    });

    test('loads using normal URL when no custom URL sizes match', async () => {
      const accountWithCustomAvatars = {
        ...createAccountWithId(123),
        avatars: [
          {
            url: 'https://cdn.example.com/s95-p/photo.jpg',
            height: 95,
          },
        ],
      };
      element = await fixture(
        html`<gr-avatar .account=${accountWithCustomAvatars}></gr-avatar>`
      );

      assert.isTrue(isVisible(element));
      assert.equal(generatedUrl, '/accounts/123/avatar?s=16');
    });

    test('does not shrink horizontally in a constrained flex container', async () => {
      const accountWithId = {
        ...createAccountWithId(123),
        avatars: defaultAvatars,
      };
      const container = await fixture<HTMLDivElement>(html`
        <div style="display: flex; width: 150px; gap: 3px;">
          <gr-avatar
            style="width: 18px; height: 18px;"
            .account=${accountWithId}
          ></gr-avatar>
          <span
            style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 130px;"
          >
            very-long-account-name-that-overflows-container
          </span>
          <span style="width: 16px; flex-shrink: 0;">*</span>
        </div>
      `);
      const avatar = queryAndAssert<GrAvatar>(container, 'gr-avatar');
      await avatar.updateComplete;

      const rect = avatar.getBoundingClientRect();
      assert.equal(rect.width, 18);
      assert.equal(rect.height, 18);
    });
  });
});
