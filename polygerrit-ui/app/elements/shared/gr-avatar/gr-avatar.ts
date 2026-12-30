/**
 * @license
 * Copyright 2015 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {getBaseUrl} from '../../../utils/url-util';
import {AccountInfo, ServerInfo} from '../../../types/common';
import {getGeneratedAvatar} from '../../../utils/avatar-util';
import {getUserName} from '../../../utils/display-name-util';
import {getAppContext} from '../../../services/app-context';
import {css, html, LitElement, nothing} from 'lit';
import {styleMap} from 'lit/directives/style-map.js';
import {customElement, property, state} from 'lit/decorators.js';
import {pluginLoaderToken} from '../gr-js-api-interface/gr-plugin-loader';
import {resolve} from '../../../models/dependency';

/**
 * The <gr-avatar> component works by updating its own background and visibility
 * rather than conditionally rendering an image into it's shadow root.
 */
@customElement('gr-avatar')
export class GrAvatar extends LitElement {
  @property({type: Object})
  account?: AccountInfo;

  @property({type: Number})
  imageSize = 16;

  /** Opt in to the same generated avatar used by the account dropdown. */
  @property({type: Boolean, attribute: 'generate-avatar', reflect: true})
  generateAvatar = false;

  @state() private hasAvatars = false;

  @state() private serverConfig?: ServerInfo;

  private readonly restApiService = getAppContext().restApiService;

  private readonly getPluginLoader = resolve(this, pluginLoaderToken);

  static override get styles() {
    return [
      css`
        :host([hidden]) {
          display: none;
        }
        :host {
          display: inline-block;
          border-radius: 50%;
          background-size: cover;
          flex-shrink: 0;
          background-color: var(
            --avatar-background-color,
            var(--gray-background)
          );
        }
        :host([generate-avatar]:not([hidden])) {
          background-position: center;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }
        .generatedInitial {
          align-items: center;
          border-radius: inherit;
          color: white;
          display: flex;
          font-size: var(--generated-avatar-font-size, 14px);
          font-weight: var(--font-weight-medium, 500);
          height: 100%;
          justify-content: center;
          width: 100%;
        }
      `,
    ];
  }

  override render() {
    const generated = this.updateHostVisibilityAndImage();
    return generated
      ? html`<span
          class="generatedInitial"
          style=${styleMap({backgroundColor: generated.color})}
          aria-hidden="true"
          >${generated.initial}</span
        >`
      : nothing;
  }

  override connectedCallback() {
    super.connectedCallback();
    Promise.all([
      this.restApiService.getConfig(),
      this.getPluginLoader().awaitPluginsLoaded(),
    ]).then(([cfg]) => {
      this.serverConfig = cfg;
      this.hasAvatars = Boolean(cfg?.plugin?.has_avatars);
      this.updateHostVisibilityAndImage();
    });
  }

  private updateHostVisibilityAndImage() {
    if (!this.account || (!this.hasAvatars && !this.generateAvatar)) {
      this.hidden = true;
      if (this.generateAvatar) this.style.backgroundImage = '';
      return;
    }
    this.hidden = false;

    const url =
      this.generateAvatar && !this.hasAvatars
        ? ''
        : this.buildAvatarURL(this.account);
    // Fallback to empty string to make sure that the user,
    // which doesn't have an avatar set, does not reuse
    // someone elses.
    this.style.backgroundImage = url ? `url("${url}")` : '';
    if (this.generateAvatar && !url) {
      return getGeneratedAvatar(getUserName(this.serverConfig, this.account));
    }
    return undefined;
  }

  private getAccounts(account: AccountInfo) {
    return (
      account._account_id || account.email || account.username || account.name
    );
  }

  private buildAvatarURL(account?: AccountInfo) {
    if (!account) {
      return '';
    }
    const avatars = account.avatars || [];
    // if there is no avatar url in account, there is no avatar set on server,
    // and request /avatar?s will be 404.
    if (avatars.length === 0) {
      return '';
    }
    for (let i = 0; i < avatars.length; i++) {
      if (avatars[i].height === this.imageSize) {
        return avatars[i].url;
      }
    }
    const accountIdentifier = this.getAccounts(account);
    if (!accountIdentifier) {
      return '';
    }
    return `${getBaseUrl()}/accounts/${encodeURIComponent(
      accountIdentifier
    )}/avatar?s=${this.imageSize}`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gr-avatar': GrAvatar;
  }
}
