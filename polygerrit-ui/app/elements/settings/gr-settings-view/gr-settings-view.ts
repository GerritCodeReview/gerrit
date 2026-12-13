/**
 * @license
 * Copyright 2016 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../plugins/gr-endpoint-decorator/gr-endpoint-decorator';
import '../gr-change-table-editor/gr-change-table-editor';
import '../../shared/gr-button/gr-button';
import '../../shared/gr-diff-preferences/gr-diff-preferences';
import '../../shared/gr-icon/gr-icon';
import '../gr-account-info/gr-account-info';
import '../gr-agreements-list/gr-agreements-list';
import '../gr-edit-preferences/gr-edit-preferences';
import '../gr-email-editor/gr-email-editor';
import '../gr-gpg-editor/gr-gpg-editor';
import '../gr-group-list/gr-group-list';
import '../gr-auth-token/gr-auth-token';
import '../gr-identities/gr-identities';
import '../gr-menu-editor/gr-menu-editor';
import '../gr-preferences/gr-preferences';
import '../gr-ssh-editor/gr-ssh-editor';
import '../gr-watched-projects-editor/gr-watched-projects-editor';
import '../../shared/gr-dialog/gr-dialog';
import {GrAccountInfo} from '../gr-account-info/gr-account-info';
import {GrWatchedProjectsEditor} from '../gr-watched-projects-editor/gr-watched-projects-editor';
import {GrGroupList} from '../gr-group-list/gr-group-list';
import {GrIdentities} from '../gr-identities/gr-identities';
import {GrDiffPreferences} from '../../shared/gr-diff-preferences/gr-diff-preferences';
import {AccountDetailInfo, ServerInfo} from '../../../types/common';
import {GrSshEditor} from '../gr-ssh-editor/gr-ssh-editor';
import {GrGpgEditor} from '../gr-gpg-editor/gr-gpg-editor';
import {GrEmailEditor} from '../gr-email-editor/gr-email-editor';
import {fire, fireAlert, fireTitleChange} from '../../../utils/event-util';
import {getAppContext} from '../../../services/app-context';
import {ValueChangedEvent} from '../../../types/events';
import {css, html, LitElement, nothing} from 'lit';
import {customElement, query, queryAsync, state} from 'lit/decorators.js';
import {sharedStyles} from '../../../styles/shared-styles';
import {materialStyles} from '../../../styles/gr-material-styles';
import {fontStyles} from '../../../styles/gr-font-styles';
import {when} from 'lit/directives/when.js';
import {menuPageStyles} from '../../../styles/gr-menu-page-styles';
import {pageNavStyles} from '../../../styles/gr-page-nav-styles';
import {grFormStyles} from '../../../styles/gr-form-styles';
import {subscribe} from '../../lit/subscription-controller';
import {resolve} from '../../../models/dependency';
import {settingsViewModelToken} from '../../../models/views/settings';
import {userModelToken} from '../../../models/user/user-model';
import {modalStyles} from '../../../styles/gr-modal-styles';
import {navigationToken} from '../../core/gr-navigation/gr-navigation';
import {rootUrl} from '../../../utils/url-util';
import {GrEditPreferences} from '../gr-edit-preferences/gr-edit-preferences';
import {GrAuthToken} from '../gr-auth-token/gr-auth-token';
import '@material/web/textfield/outlined-text-field';
import '@material/web/divider/divider';
import '@material/web/menu/menu-item';
import '@material/web/ripple/ripple';
import {CloseMenuEvent, CloseReason, MdMenu} from '@material/web/menu/menu';

const HTTP_AUTH = ['HTTP', 'HTTP_LDAP'];

const ACCOUNT_STATE_WARNING =
  'Note: The account state may contain sensitive data (e.g. deadnames). ' +
  'Share it with others only on a need to know basis (e.g. for debugging ' +
  'account or permission issues).';

interface SettingsSection {
  id: string;
  title: string;
  visible?: boolean;
  icon?: string;
}

/**
 * Displays the account settings page and its section navigation.
 * Individual editors own their settings and save/reset behaviour; this view
 * coordinates navigation, account actions and section-level change markers.
 */
@customElement('gr-settings-view')
export class GrSettingsView extends LitElement {
  /**
   * Fired with email confirmation text, or when the page reloads.
   *
   * @event show-alert
   */

  @query('#accountInfo', true) accountInfo!: GrAccountInfo;

  @query('#confirm-account-deletion')
  private deleteAccountConfirmationDialog?: HTMLDialogElement;

  @query('#dump-account-state')
  private dumpAccountStateConfirmationDialog?: HTMLDialogElement;

  @query('#watchedProjectsEditor', true)
  watchedProjectsEditor!: GrWatchedProjectsEditor;

  @query('#groupList', true) groupList!: GrGroupList;

  @query('#identities', true) identities!: GrIdentities;

  @query('#diffPrefs') diffPrefs!: GrDiffPreferences;

  @query('#editPrefs') editPrefs!: GrEditPreferences;

  @queryAsync('#sshEditor') sshEditorPromise!: Promise<GrSshEditor>;

  @queryAsync('#authToken') tokenEditorPromise!: Promise<GrAuthToken>;

  @queryAsync('#gpgEditor') gpgEditorPromise!: Promise<GrGpgEditor>;

  @query('#emailEditor', true) emailEditor!: GrEmailEditor;

  @query('#sectionSelect') private sectionSelect?: HTMLButtonElement;

  @query('#sectionMenu') private sectionMenu?: MdMenu;

  @state() private sectionMenuOpen = false;

  @state() private activeSection = 'Profile';

  @state() private pluginSections: SettingsSection[] = [];

  private readonly pluginObserver = new MutationObserver(() => {
    this.updatePluginSections();
  });

  private pendingSection?: string;

  // Ignore scroll events at the position reached by an explicit navigation.
  // Near the end of the page, multiple sections can share that position.
  private navigationScrollTop?: number;

  @state() private accountInfoChanged = false;

  @state() private loading = true;

  @state() private diffPrefsChanged = false;

  @state() private editPrefsChanged = false;

  @state() private watchedProjectsChanged = false;

  @state() private keysChanged = false;

  @state() private gpgKeysChanged = false;

  // private but used in test
  @state() newEmail?: string;

  // private but used in test
  @state() addingEmail = false;

  // private but used in test
  @state() lastSentVerificationEmail?: string | null = null;

  // private but used in test
  @state() serverConfig?: ServerInfo;

  @state() private emailsChanged = false;

  // private but used in test
  @state() emailToken?: string;

  // private but used in test
  @state() showNumber?: boolean;

  @state() account?: AccountDetailInfo;

  @state() isDeletingAccount = false;

  @state() accountState?: string;

  // private but used in test
  public _testOnly_loadingPromise?: Promise<void>;

  private readonly restApiService = getAppContext().restApiService;

  private readonly getUserModel = resolve(this, userModelToken);

  // private but used in test
  readonly flagsService = getAppContext().flagsService;

  private readonly getViewModel = resolve(this, settingsViewModelToken);

  private readonly getNavigation = resolve(this, navigationToken);

  constructor() {
    super();
    subscribe(
      this,
      () => this.getViewModel().emailToken$,
      x => {
        this.emailToken = x;
        this.confirmEmail();
      }
    );
    subscribe(
      this,
      () => this.getUserModel().account$,
      acc => {
        this.account = acc;
      }
    );
  }

  override connectedCallback() {
    super.connectedCallback();
    document.addEventListener('location-change', this.handleLocationChange);
    window.addEventListener('hashchange', this.handleLocationChange);
    window.addEventListener('popstate', this.handleLocationChange);
    window.addEventListener('scroll', this.updateActiveSection, {
      passive: true,
    });
    window.addEventListener('resize', this.handleResize);
    if (this.hasUpdated) {
      this.observePluginSections();
      void this.handleLocationChange();
    }
    fireTitleChange('Settings');
  }

  override disconnectedCallback() {
    document.removeEventListener('location-change', this.handleLocationChange);
    window.removeEventListener('hashchange', this.handleLocationChange);
    window.removeEventListener('popstate', this.handleLocationChange);
    window.removeEventListener('scroll', this.updateActiveSection);
    window.removeEventListener('resize', this.handleResize);
    this.pluginObserver.disconnect();
    super.disconnectedCallback();
  }

  override firstUpdated() {
    this.observePluginSections();
    const promises: Array<Promise<unknown>> = [
      this.accountInfo.loadData(),
      this.watchedProjectsEditor.loadData(),
      this.groupList.loadData(),
      this.identities.loadData(),
    ];

    promises.push(
      this.restApiService.getConfig().then(config => {
        this.serverConfig = config;
        const configPromises: Array<Promise<void>> = [];

        if (this.serverConfig?.sshd) {
          configPromises.push(
            this.sshEditorPromise.then(sshEditor => sshEditor.loadData())
          );
        }

        if (this.serverConfig?.gerrit?.edit_gpg_keys) {
          configPromises.push(
            this.gpgEditorPromise.then(gpgEditor => gpgEditor.loadData())
          );
        }

        if (this.showHttpAuth()) {
          configPromises.push(
            this.tokenEditorPromise.then(tokenEditor => tokenEditor.loadData())
          );
        }

        return Promise.all(configPromises);
      })
    );

    this._testOnly_loadingPromise = Promise.all(promises).then(async () => {
      this.loading = false;
      // Sections are hidden until the initial data has loaded.
      await this.handleLocationChange();
    });
  }

  static override get styles() {
    return [
      sharedStyles,
      materialStyles,
      fontStyles,
      grFormStyles,
      modalStyles,
      menuPageStyles,
      pageNavStyles,
      css`
        .loading {
          color: var(--deemphasized-text-color);
          padding: var(--spacing-l);
        }
        /* The marker is real markup so it cannot disappear when shared styles change. */
        h2.edited::after {
          content: none;
        }
        /* Reserve room for the marker without changing the heading's height. */
        .editable-heading-title {
          position: relative;
          display: inline-block;
          box-sizing: border-box;
          max-inline-size: 100%;
          min-inline-size: 0;
          padding-inline-end: 1em;
        }
        .unsaved-marker {
          position: absolute;
          inset-inline-end: 0;
          inset-block-end: 0;
          inline-size: 1em;
          line-height: inherit;
          text-align: center;
          color: var(--deemphasized-text-color);
          visibility: hidden;
        }
        h2.edited .unsaved-marker {
          visibility: visible;
        }
        :host {
          color: var(--primary-text-color);
        }
        h2 {
          font-family: var(--header-font-family);
          font-size: var(--font-size-h2);
          font-weight: var(--font-weight-h2);
          line-height: var(--line-height-h2);
        }
        .newEmailInput {
          width: 20em;
          max-width: 100%;
        }
        #email {
          margin-bottom: var(--spacing-l);
        }
        .filters p {
          margin-bottom: var(--spacing-l);
        }
        .queryExample em {
          color: violet;
        }
        .toggle {
          align-items: center;
          display: flex;
          margin-bottom: var(--spacing-l);
          margin-right: var(--spacing-l);
        }
        .account-button {
          margin-left: var(--spacing-l);
        }
        .account-state-output {
          width: 100vh;
          max-width: calc(100% - var(--spacing-xl));
          height: 50vh;
          margin-bottom: var(--spacing-l);
        }
        .account-state-note {
          width: 100vh;
          max-width: calc(100% - var(--spacing-xl));
        }
        .confirm-account-deletion-main ul {
          list-style: disc inside;
          margin-left: var(--spacing-l);
        }

        /* Settings layout and responsive navigation. */
        :host {
          display: block;
          min-width: 0;
          /* Apply the settings palette to shared controls within this page. */
          --table-header-background-color: var(
            --settings-table-header-background
          );
          --background-color-primary: var(--settings-card-background);
          --background-color-secondary: var(--settings-row-background);
          --background-color-tertiary: var(--settings-card-header-background);
          --view-background-color: var(--settings-card-background);
          --primary-text-color: var(--settings-text-color);
          --deemphasized-text-color: var(--settings-secondary-text-color);
          --border-color: var(--settings-border-color);
          --prominent-border-color: var(--settings-field-border-color);
          --link-color: var(--settings-accent-color);
          --primary-button-background-color: var(--settings-accent-color);
          --primary-button-text-color: var(--settings-on-accent-color);
          --selected-background: var(--settings-selected-background);
          --selected-foreground: var(--settings-accent-color);
          --disabled-button-background-color: var(
            --settings-disabled-background
          );
          --disabled-foreground: var(--settings-disabled-text-color);
          --input-focus-border-color: var(--link-color);
          --switch-color-primary: var(--link-color);
          --switch-color-on-primary: var(--primary-button-text-color);
          --switch-color-primary-container: var(--selected-background);
          --switch-color-on-primary-container: var(--selected-foreground);
          --checkbox-primary: var(--link-color);
          --checkbox-on-primary: var(--primary-button-text-color);
          --checkbox-on-surface: var(--primary-text-color);
          --checkbox-on-surface-variant: var(--deemphasized-text-color);
          --radio-primary: var(--link-color);
          --radio-on-primary: var(--primary-button-text-color);
          --radio-on-surface: var(--primary-text-color);
          --radio-on-surface-variant: var(--deemphasized-text-color);
          --select-primary: var(--link-color);
          --select-on-surface: var(--primary-text-color);
          --select-surface-container: var(--background-color-primary);
          --select-secondary-container: var(--selected-background);
          --select-on-secondary-container: var(--selected-foreground);
          --settings-icon-color: var(--primary-text-color);
          --settings-heading-icon-size: 22px;
          color: var(--primary-text-color);
          background: var(--settings-content-background);
          box-sizing: border-box;
          min-height: calc(100vh - var(--main-header-height, 0px));
          --settings-content-width: 54rem;
          --settings-gutter: 24px;
        }
        .settings-layout {
          display: grid;
          grid-template-columns:
            minmax(var(--settings-gutter), 1fr)
            14rem 24px minmax(0, var(--settings-content-width))
            minmax(var(--settings-gutter), 1fr);
          grid-template-areas:
            '. nav . heading .'
            '. nav . content .';
          grid-template-rows: auto 1fr;
          box-sizing: border-box;
          padding-block-start: 32px;
        }
        .settings-layout[hidden] {
          display: none;
        }
        /* Use one grid track for the heading and cards. An em-based maximum
           width on each element would depend on its own font size. */
        .settings-layout > h1,
        .settings-layout > .main {
          box-sizing: border-box;
          min-width: 0;
          width: 100%;
          max-width: none;
          margin-inline: 0;
          justify-self: stretch;
        }
        .settings-layout > h1 {
          grid-area: heading;
          margin-block: 0 24px;
          font-size: 1.875rem;
          line-height: 1.3;
          font-weight: var(--font-weight-bold);
        }
        .settings-layout > .main {
          grid-area: content;
          margin-block: 0 var(--spacing-xl);
        }
        .settings-navigation {
          grid-area: nav;
          position: sticky;
          top: calc(var(--main-header-height, 0px) + 32px);
          align-self: start;
          /* Reserve the space outside the settings grid for the app footer.
             A viewport-height sticky item would slide under the header at
             the end of the page. Only long navigation lists need scrolling. */
          --settings-footer-space: calc(
            var(--main-footer-height, 36px) + var(--spacing-xxl) + 2 *
              var(--spacing-m) + 1px
          );
          max-height: calc(
            100vh - var(--main-header-height, 0px) -
              var(--settings-footer-space)
          );
          max-height: calc(
            100dvh - var(--main-header-height, 0px) -
              var(--settings-footer-space)
          );
          box-sizing: border-box;
          overflow-y: auto;
          padding: var(--spacing-l) 8px;
          margin-block: 0 32px;
          border: 1px solid var(--border-color);
          border-radius: 12px;
          background: var(--settings-sidebar-background);
        }
        .settings-navigation ul {
          list-style: none;
          margin: 0;
          padding: 0;
        }
        .settings-navigation li a {
          display: flex;
          align-items: center;
          gap: var(--spacing-m);
          min-height: 39px;
          box-sizing: border-box;
          padding: var(--spacing-s) var(--spacing-m);
          color: var(--primary-text-color);
          border-radius: 18px;
          text-decoration: none;
          overflow-wrap: anywhere;
        }
        .settings-navigation li a > span {
          min-width: 0;
          overflow-wrap: anywhere;
        }
        .settings-navigation li a > gr-icon {
          flex: none;
          color: var(--settings-icon-color);
          --gr-icon-size: 20px;
        }
        .settings-navigation li:has(a[href='#Notifications']) {
          margin-bottom: 10px;
          padding-bottom: 10px;
          border-bottom: 1px solid var(--border-color);
        }
        .settings-navigation li a:hover {
          background: var(--hover-background-color);
        }
        .settings-navigation li a[aria-current='location'],
        .settings-navigation gr-settings-menu-item[aria-current='location'] {
          border-radius: 18px;
          background: var(--selected-background);
          color: var(--selected-foreground);
          font-weight: var(--font-weight-bold);
        }
        .settings-navigation gr-settings-menu-item[aria-current='location'] {
          display: block;
        }
        .settings-navigation li a[aria-current='location'] > gr-icon {
          color: var(--selected-foreground);
        }
        .settings-navigation a:focus-visible {
          outline: 2px solid var(--input-focus-border-color);
          outline-offset: -2px;
        }
        #sectionJump {
          display: none;
        }
        #sectionSelect {
          position: relative;
          display: flex;
          align-items: center;
          gap: var(--spacing-m);
          width: 100%;
          min-height: 52px;
          box-sizing: border-box;
          padding: 8px 12px;
          border: 1px solid var(--border-color);
          border-radius: 12px;
          background: var(--settings-card-background);
          color: var(--primary-text-color);
          font: inherit;
          text-align: start;
          cursor: pointer;
          -webkit-tap-highlight-color: transparent;
        }
        #sectionSelect:focus-visible {
          outline: 2px solid var(--input-focus-border-color);
          outline-offset: 2px;
        }
        #sectionSelect md-ripple {
          border-radius: inherit;
          --md-ripple-hover-color: var(--selected-foreground);
          --md-ripple-pressed-color: var(--selected-foreground);
        }
        .section-jump-icon {
          display: grid;
          place-items: center;
          flex: none;
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: var(--selected-background);
          color: var(--selected-foreground);
          --gr-icon-size: 20px;
        }
        .section-jump-title {
          flex: 1;
          min-width: 0;
          font-weight: var(--font-weight-bold);
          overflow-wrap: anywhere;
        }
        .section-jump-label {
          flex: none;
          color: var(--deemphasized-text-color);
          font-size: var(--font-size-small);
        }
        .section-jump-chevron {
          flex: none;
          color: var(--selected-foreground);
          --gr-icon-size: 20px;
        }
        #sectionMenu {
          min-width: 100%;
          max-width: 100%;
          max-height: min(60vh, 28rem);
          max-height: min(60dvh, 28rem);
          --md-menu-container-shape: 12px;
          --md-menu-container-color: var(--settings-card-background);
          --md-menu-container-elevation: 3;
          --md-menu-top-space: 6px;
          --md-menu-bottom-space: 6px;
          --md-menu-item-one-line-container-height: 44px;
          --md-menu-item-top-space: 8px;
          --md-menu-item-bottom-space: 8px;
          --md-menu-item-leading-space: 12px;
          --md-menu-item-trailing-space: 12px;
          --md-menu-item-label-text-font: var(--font-family);
          --md-menu-item-label-text-size: var(--font-size-normal);
          --md-menu-item-label-text-line-height: 20px;
          --md-menu-item-label-text-color: var(--primary-text-color);
          --md-menu-item-leading-icon-color: var(--settings-icon-color);
          --md-menu-item-trailing-icon-color: var(--selected-foreground);
          --md-divider-color: var(--border-color);
        }
        #sectionMenu md-menu-item {
          margin-inline: 6px;
          border-radius: 18px;
        }
        #sectionMenu md-menu-item gr-icon {
          --gr-icon-size: 20px;
        }
        #sectionMenu md-menu-item[data-current] {
          --md-menu-item-container-color: var(--selected-background);
          --md-menu-item-label-text-color: var(--selected-foreground);
          --md-menu-item-leading-icon-color: var(--selected-foreground);
          --md-menu-item-label-text-weight: var(--font-weight-bold);
        }
        #sectionMenu md-divider {
          width: auto;
          margin-inline: 12px;
        }
        @media only screen and (max-width: 53em) {
          :host {
            --settings-gutter: 16px;
            --settings-jump-height: 72px;
          }
          .settings-layout {
            grid-template-columns:
              minmax(var(--settings-gutter), 1fr)
              minmax(0, var(--settings-content-width))
              minmax(var(--settings-gutter), 1fr);
            grid-template-areas:
              '. heading .'
              'nav nav nav'
              '. content .';
            grid-template-rows: auto auto 1fr;
            padding-block-start: 0;
          }
          .settings-layout > h1 {
            margin-block: 16px 10px;
            font-size: 1.875rem;
          }
          .settings-layout > .main {
            margin-block: var(--spacing-s) var(--spacing-l);
          }
          .settings-navigation {
            z-index: 2;
            max-height: none;
            min-height: var(--settings-jump-height);
            overflow: visible;
            top: var(--main-header-height, 0px);
            margin: 0;
            border: none;
            border-radius: 0;
            background: var(--settings-content-background);
            padding: 8px var(--settings-gutter) 12px;
          }
          #sectionJump {
            display: block;
            position: relative;
            min-width: 0;
          }
          #sectionLinks {
            display: none;
          }
        }
      `,
    ];
  }

  override render() {
    const isLoading = this.loading || this.loading === undefined;
    return html`
      <div class="loading" ?hidden=${!isLoading}>Loading...</div>
      <div class="settings-layout" ?hidden=${isLoading}>
        <h1 class="heading-1">User Settings</h1>
        ${this.renderNavigation()}
        <div class="main gr-form-styles">
          ${this.renderProfileSection()}
          <gr-preferences id="Preferences"></gr-preferences>
          ${this.renderDiffPreferencesSection()}
          ${this.renderEditPreferencesSection()}
          <gr-menu-editor id="Menu"></gr-menu-editor>
          <gr-change-table-editor
            id="ChangeTableColumns"
          ></gr-change-table-editor>
          ${this.renderNotificationsSection()}
          ${this.renderEmailAddressesSection()}
          ${this.renderHttpCredentialsSection()} ${this.renderSshKeysSection()}
          ${this.renderGpgKeysSection()} ${this.renderGroupsSection()}
          ${this.renderIdentitiesSection()} ${this.renderAgreementsSection()}
          <gr-endpoint-decorator name="settings-screen"></gr-endpoint-decorator>
        </div>
      </div>
    `;
  }

  private renderNavigation() {
    const sections = this.getNavigationSections();
    const current =
      sections.find(section => section.id === this.activeSection) ??
      sections[0];
    return html`
      <nav class="settings-navigation" aria-label="Settings sections">
        <div id="sectionJump">
          <button
            id="sectionSelect"
            type="button"
            aria-label=${`Jump to section: ${current.title}`}
            aria-haspopup="menu"
            aria-controls="sectionMenu"
            aria-expanded=${this.sectionMenuOpen ? 'true' : 'false'}
            @click=${this.toggleSectionMenu}
          >
            <md-ripple for="sectionSelect"></md-ripple>
            <span class="section-jump-icon">
              <gr-icon
                icon=${current.icon ?? 'settings'}
                aria-hidden="true"
              ></gr-icon>
            </span>
            <span class="section-jump-title">${current.title}</span>
            <span class="section-jump-label">Jump to</span>
            <gr-icon
              class="section-jump-chevron"
              icon=${this.sectionMenuOpen ? 'expand_less' : 'expand_more'}
              aria-hidden="true"
            ></gr-icon>
          </button>
          <md-menu
            id="sectionMenu"
            anchor="sectionSelect"
            aria-label="Settings sections"
            default-focus="none"
            y-offset="6"
            @opened=${this.focusCurrentSection}
            @closing=${this.handleSectionMenuClosing}
            @close-menu=${this.handleSectionMenuSelect}
          >
            ${sections.map(
              (section, index) => html`
                <md-menu-item
                  data-section=${section.id}
                  ?data-current=${section.id === current.id}
                  aria-label=${section.id === current.id
                    ? `${section.title}, current section`
                    : section.title}
                >
                  <gr-icon
                    slot="start"
                    icon=${section.icon ?? 'settings'}
                    aria-hidden="true"
                  ></gr-icon>
                  <div slot="headline">${section.title}</div>
                  ${section.id === current.id
                    ? html`<gr-icon
                        slot="end"
                        icon="check"
                        aria-hidden="true"
                      ></gr-icon>`
                    : nothing}
                </md-menu-item>
                ${section.id === 'Notifications' && index < sections.length - 1
                  ? html`<md-divider></md-divider>`
                  : nothing}
              `
            )}
          </md-menu>
        </div>
        <ul id="sectionLinks" @click=${this.handleSectionClick}>
          ${this.getSections().map(
            section => html`
              <li>
                <a
                  href=${`#${section.id}`}
                  aria-current=${section.id === this.activeSection
                    ? 'location'
                    : nothing}
                >
                  <gr-icon
                    icon=${section.icon ?? 'settings'}
                    aria-hidden="true"
                  ></gr-icon>
                  <span>${section.title}</span>
                </a>
              </li>
            `
          )}
          <gr-endpoint-decorator
            name="settings-menu-item"
          ></gr-endpoint-decorator>
        </ul>
      </nav>
    `;
  }

  private renderProfileSection() {
    return html`
      <h2
        id="Profile"
        class=${this.computeHeaderClass(this.accountInfoChanged)}
      >
        <span class="editable-heading-title">
          Profile${this.renderUnsavedMarker()}
        </span>
      </h2>
      <fieldset id="profile">
        <gr-account-info
          id="accountInfo"
          ?hasUnsavedChanges=${this.accountInfoChanged}
          @unsaved-changes-changed=${(e: ValueChangedEvent<boolean>) => {
            this.accountInfoChanged = e.detail.value;
          }}
          @account-detail-update=${() => {
            fire(this, 'account-detail-update', {});
          }}
        ></gr-account-info>
        <gr-button
          @click=${() => {
            this.accountInfo.save();
          }}
          ?disabled=${!this.accountInfoChanged}
          >Save Changes</gr-button
        >
        ${when(
          this.deleteAccountEnabled(),
          () => html`
            <gr-button
              class="account-button"
              @click=${() => {
                this.confirmDeleteAccount();
              }}
              >Delete Account</gr-button
            >
          `
        )}
        <gr-button
          class="account-button"
          @click=${() => {
            this.dumpAccountState();
          }}
          >Dump Account State</gr-button
        >
        ${when(
          this.deleteAccountEnabled(),
          () => html`
            <dialog id="confirm-account-deletion">
              <gr-dialog
                @cancel=${() => this.deleteAccountConfirmationDialog?.close()}
                @confirm=${() => this.deleteAccount()}
                .loading=${this.isDeletingAccount}
                .loadingLabel=${'Deleting account'}
                .confirmLabel=${'Delete account'}
              >
                <div class="confirm-account-deletion-header" slot="header">
                  Are you sure you wish to delete your account?
                </div>
                <div class="confirm-account-deletion-main" slot="main">
                  <ul>
                    <li>Deleting your account is not reversible.</li>
                    <li>Deleting your account will not delete your changes.</li>
                  </ul>
                </div>
              </gr-dialog>
            </dialog>
          `
        )}
        <dialog id="dump-account-state">
          <gr-dialog
            cancel-label=""
            @confirm=${() => this.dumpAccountStateConfirmationDialog?.close()}
            confirm-label="OK"
            confirm-on-enter=""
          >
            <div slot="header">Account State:</div>
            <div slot="main">
              <textarea
                class="account-state-output"
                readonly
                .value=${this.accountState ?? ''}
              ></textarea>
              <p class="account-state-note">${ACCOUNT_STATE_WARNING}</p>
            </div>
          </gr-dialog>
        </dialog>
      </fieldset>
    `;
  }

  private renderDiffPreferencesSection() {
    return html`
      <h2
        id="DiffPreferences"
        class=${this.computeHeaderClass(this.diffPrefsChanged)}
      >
        <span class="editable-heading-title">
          Diff Preferences${this.renderUnsavedMarker()}
        </span>
      </h2>
      <fieldset id="diffPreferences">
        <gr-diff-preferences
          id="diffPrefs"
          @has-unsaved-changes-changed=${(e: ValueChangedEvent<boolean>) => {
            this.diffPrefsChanged = e.detail.value;
          }}
        ></gr-diff-preferences>
        <gr-button
          id="saveDiffPrefs"
          @click=${() => {
            this.diffPrefs.save();
          }}
          ?disabled=${!this.diffPrefsChanged}
          >Save Changes</gr-button
        >
      </fieldset>
    `;
  }

  private renderEditPreferencesSection() {
    return html`
      <h2
        id="EditPreferences"
        class=${this.computeHeaderClass(this.editPrefsChanged)}
      >
        <span class="editable-heading-title">
          Edit Preferences${this.renderUnsavedMarker()}
        </span>
      </h2>
      <fieldset id="editPreferences">
        <gr-edit-preferences
          id="editPrefs"
          @has-unsaved-changes-changed=${(e: ValueChangedEvent<boolean>) => {
            this.editPrefsChanged = e.detail.value;
          }}
        ></gr-edit-preferences>
        <gr-button
          id="saveEditPrefs"
          @click=${() => {
            this.editPrefs.save();
          }}
          ?disabled=${!this.editPrefsChanged}
          >Save Changes</gr-button
        >
      </fieldset>
    `;
  }

  private renderNotificationsSection() {
    return html`
      <h2
        id="Notifications"
        class=${this.computeHeaderClass(this.watchedProjectsChanged)}
      >
        <span class="editable-heading-title">
          Notifications${this.renderUnsavedMarker()}
        </span>
      </h2>
      <fieldset id="watchedProjects">
        <gr-watched-projects-editor
          @has-unsaved-changes-changed=${(e: ValueChangedEvent<boolean>) => {
            this.watchedProjectsChanged = e.detail.value;
          }}
          id="watchedProjectsEditor"
        ></gr-watched-projects-editor>
        <gr-button
          @click=${() => {
            this.watchedProjectsEditor.save();
          }}
          ?disabled=${!this.watchedProjectsChanged}
          id="_handleSaveWatchedProjects"
          >Save Changes</gr-button
        >
      </fieldset>
    `;
  }

  private renderEmailAddressesSection() {
    return html`
      <h2
        id="EmailAddresses"
        class=${this.computeHeaderClass(this.emailsChanged)}
      >
        <span class="editable-heading-title">
          Email Addresses${this.renderUnsavedMarker()}
        </span>
      </h2>
      <fieldset id="email">
        <gr-email-editor
          id="emailEditor"
          @has-unsaved-changes-changed=${(e: ValueChangedEvent<boolean>) => {
            this.emailsChanged = e.detail.value;
          }}
        ></gr-email-editor>
        <gr-button
          @click=${async () => {
            await this.emailEditor.save();
          }}
          ?disabled=${!this.emailsChanged}
          >Save Changes</gr-button
        >
      </fieldset>
      <fieldset id="newEmail">
        <section>
          <span class="title">New email address</span>
          <span class="value">
            <md-outlined-text-field
              class="newEmailInput showBlueFocusBorder"
              placeholder="email@example.com"
              ?disabled=${this.addingEmail}
              .value=${this.newEmail ?? ''}
              @input=${(e: InputEvent) => {
                const target = e.target as HTMLInputElement;
                this.newEmail = target.value;
              }}
              @keydown=${this.handleNewEmailKeydown}
            ></md-outlined-text-field>
          </span>
        </section>
        <section
          id="verificationSentMessage"
          ?hidden=${!this.lastSentVerificationEmail}
        >
          <p>
            A verification email was sent to
            <em>${this.lastSentVerificationEmail}</em>. Please check your inbox.
          </p>
        </section>
        <gr-button
          ?disabled=${!this.computeAddEmailButtonEnabled()}
          @click=${this.handleAddEmailButton}
          >Send Verification</gr-button
        >
      </fieldset>
    `;
  }

  private renderHttpCredentialsSection() {
    return when(
      this.showHttpAuth(),
      () => html`
        <div>
          <h2 id="HTTPCredentials">HTTP Credentials</h2>
          <fieldset><gr-auth-token id="authToken"></gr-auth-token></fieldset>
        </div>
      `
    );
  }

  private renderSshKeysSection() {
    return when(
      this.serverConfig?.sshd,
      () => html`
        <h2 id="SSHKeys" class=${this.computeHeaderClass(this.keysChanged)}>
          <span class="editable-heading-title">
            SSH keys${this.renderUnsavedMarker()}
          </span>
        </h2>
        <gr-ssh-editor
          id="sshEditor"
          ?hasUnsavedChanges=${this.keysChanged}
          @has-unsaved-changes-changed=${(e: ValueChangedEvent<boolean>) => {
            this.keysChanged = e.detail.value;
          }}
        ></gr-ssh-editor>
      `
    );
  }

  private renderGpgKeysSection() {
    return when(
      this.serverConfig?.gerrit?.edit_gpg_keys,
      () => html`
        <div>
          <h2
            id="GPGKeys"
            class=${this.computeHeaderClass(this.gpgKeysChanged)}
          >
            <span class="editable-heading-title">
              GPG keys${this.renderUnsavedMarker()}
            </span>
          </h2>
          <gr-gpg-editor
            id="gpgEditor"
            ?hasUnsavedChanges=${this.gpgKeysChanged}
            @has-unsaved-changes-changed=${(e: ValueChangedEvent<boolean>) => {
              this.gpgKeysChanged = e.detail.value;
            }}
          ></gr-gpg-editor>
        </div>
      `
    );
  }

  private renderGroupsSection() {
    return html`
      <h2 id="Groups">Groups</h2>
      <fieldset><gr-group-list id="groupList"></gr-group-list></fieldset>
    `;
  }

  private renderIdentitiesSection() {
    return html`
      <h2 id="Identities">Identities</h2>
      <fieldset>
        <gr-identities
          id="identities"
          .serverConfig=${this.serverConfig}
        ></gr-identities>
      </fieldset>
    `;
  }

  private renderAgreementsSection() {
    return when(
      this.serverConfig?.auth.use_contributor_agreements,
      () => html`
        <h2 id="Agreements">Agreements</h2>
        <fieldset>
          <gr-agreements-list id="agreementsList"></gr-agreements-list>
        </fieldset>
      `
    );
  }

  private renderUnsavedMarker() {
    return html`<span
      class="unsaved-marker"
      role="img"
      aria-label="Unsaved changes"
      >*</span
    >`;
  }

  private computeHeaderClass(changed?: boolean) {
    return changed ? 'edited' : '';
  }

  private getSections(): (SettingsSection & {icon: string})[] {
    return [
      {id: 'Profile', title: 'Profile', icon: 'person'},
      {id: 'Preferences', title: 'Preferences', icon: 'tune'},
      {id: 'DiffPreferences', title: 'Diff Preferences', icon: 'code'},
      {id: 'EditPreferences', title: 'Edit Preferences', icon: 'edit_note'},
      {id: 'Menu', title: 'Menu', icon: 'format_list_bulleted'},
      {
        id: 'ChangeTableColumns',
        title: 'Change Table Columns',
        icon: 'table_chart',
      },
      {id: 'Notifications', title: 'Notifications', icon: 'notifications'},
      {id: 'EmailAddresses', title: 'Email Addresses', icon: 'mail'},
      {
        id: 'HTTPCredentials',
        title: 'HTTP Credentials',
        icon: 'key',
        visible: this.showHttpAuth(),
      },
      {
        id: 'SSHKeys',
        title: 'SSH Keys',
        icon: 'terminal',
        visible: !!this.serverConfig?.sshd,
      },
      {
        id: 'GPGKeys',
        title: 'GPG Keys',
        icon: 'shield',
        visible: !!this.serverConfig?.gerrit?.edit_gpg_keys,
      },
      {id: 'Groups', title: 'Groups', icon: 'group'},
      {id: 'Identities', title: 'Identities', icon: 'fingerprint'},
      {
        id: 'Agreements',
        title: 'Agreements',
        icon: 'description',
        visible: !!this.serverConfig?.auth.use_contributor_agreements,
      },
    ].filter(section => section.visible !== false);
  }

  private getNavigationSections(): SettingsSection[] {
    return [...this.getSections(), ...this.pluginSections];
  }

  private toggleSectionMenu() {
    const menu = this.sectionMenu;
    if (!menu) return;
    if (menu.open) {
      menu.close();
      this.sectionMenuOpen = false;
    } else {
      // Restore focus to this button when Material closes the menu, including
      // on browsers that do not focus buttons when tapped.
      this.sectionSelect?.focus({preventScroll: true});
      menu.show();
      this.sectionMenuOpen = true;
    }
  }

  private focusCurrentSection() {
    const menu = this.sectionMenu;
    if (!menu?.open) return;
    const current = menu.items.find(item => item.hasAttribute('data-current'));
    if (!current) return;
    for (const item of menu.items) {
      item.tabIndex = item === current ? 0 : -1;
    }
    current.focus();
  }

  private handleSectionMenuClosing() {
    this.sectionMenuOpen = false;
  }

  private handleSectionMenuSelect(event: CloseMenuEvent) {
    // Material emits close-menu for both pointer and keyboard selection.
    // Escape dismisses the menu without changing the section.
    const {initiator, reason} = event.detail;
    if (reason.kind === CloseReason.KEYDOWN && reason.key === 'Escape') return;
    const id = initiator.getAttribute('data-section');
    if (!id) return;
    this.sectionMenuOpen = false;
    this.navigateToSection(id);
  }

  private readonly handleResize = () => {
    if (
      this.sectionMenu?.open &&
      !this.sectionSelect?.getClientRects().length
    ) {
      this.sectionMenu.close();
      this.sectionMenuOpen = false;
    }
    this.updateActiveSection();
  };

  private readonly handleSectionClick = (event: MouseEvent) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    const link = event
      .composedPath()
      .find(node => node instanceof HTMLAnchorElement);
    if (!(link instanceof HTMLAnchorElement)) return;
    const id = this.sectionId(link.getAttribute('href') ?? '');
    if (!id) return;
    event.preventDefault();
    this.navigateToSection(id);
  };

  private sectionId(fragment: string): string | undefined {
    if (!fragment.startsWith('#')) return undefined;
    try {
      return decodeURIComponent(fragment.slice(1)) || undefined;
    } catch {
      return undefined;
    }
  }

  private navigateToSection(id: string) {
    if (!id) return;
    const fragment = `#${encodeURIComponent(id).replace(/%2F/g, '/')}`;
    // Native fragment navigation cannot find IDs inside a shadow root.
    // Update history explicitly, and scroll even if the fragment is unchanged.
    if (window.location.hash !== fragment) {
      // Gerrit's router reads state.path on popstate. Do not copy a stale URL.
      const {pathname, search} = window.location;
      window.history.pushState(
        {...window.history.state, path: `${pathname}${search}${fragment}`},
        '',
        fragment
      );
    }
    this.scrollToSection(id);
  }

  private getSectionTarget(id: string): HTMLElement | undefined {
    const target =
      this.shadowRoot?.getElementById(id) ??
      Array.from(
        this.shadowRoot?.querySelectorAll<HTMLElement & {anchor?: string}>(
          'gr-endpoint-decorator[name="settings-screen"] gr-settings-item'
        ) ?? []
      ).find(item => item.anchor === id || item.getAttribute('anchor') === id);
    // Later settings cards use the heading as their accessible label.
    // Scroll to the card's top rather than cutting off its border.
    return (
      target?.closest<HTMLElement>('.settings-card') ?? target ?? undefined
    );
  }

  private scrollToSection(id: string) {
    const target = this.getSectionTarget(id);
    if (!target || this.loading) {
      this.pendingSection = id;
      return;
    }
    this.pendingSection = undefined;
    this.setActiveSection(id);
    // Profile is the first section. Return to the beginning of the page so
    // the User Settings heading remains visible above the Profile card.
    // For other sections, use the same viewport offset as scroll tracking
    // instead of the document scroll-padding-top, which depends on focus.
    const top =
      id === 'Profile'
        ? 0
        : window.scrollY +
          target.getBoundingClientRect().top -
          this.getScrollOffset();
    window.scrollTo({top, behavior: 'instant'});
    this.navigationScrollTop = window.scrollY;
  }

  // The sticky navigation's top already accounts for the main header.
  // On mobile its actual height also includes the section selector.
  private getScrollOffset(): number {
    const navigation = this.shadowRoot?.querySelector<HTMLElement>(
      '.settings-navigation'
    );
    if (!navigation) return 8;
    const headerHeight = parseFloat(getComputedStyle(navigation).top) || 0;
    const navigationHeight = this.sectionSelect?.getClientRects().length
      ? navigation.getBoundingClientRect().height
      : 0;
    return headerHeight + navigationHeight + 8;
  }

  private setActiveSection(id: string) {
    this.activeSection = id;
    for (const link of this.pluginLinks()) {
      const current = this.sectionId(link.getAttribute('href') ?? '') === id;
      for (const item of [link, link.shadowRoot?.querySelector('a')]) {
        if (current) item?.setAttribute('aria-current', 'location');
        else item?.removeAttribute('aria-current');
      }
    }
  }

  // Private, but used in tests.
  getRemainingScroll(): number | undefined {
    const page = document.scrollingElement;
    if (!page || page.scrollHeight <= page.clientHeight) return undefined;
    return Math.max(0, page.scrollHeight - page.clientHeight - page.scrollTop);
  }

  private readonly updateActiveSection = () => {
    if (this.loading || !this.isConnected) return;
    if (this.navigationScrollTop !== undefined) {
      // A scroll event from the jump must not select a neighbouring section.
      // Resume scroll tracking as soon as the user actually moves the page.
      if (Math.abs(window.scrollY - this.navigationScrollTop) <= 1) return;
      this.navigationScrollTop = undefined;
    }

    const sections: Array<{id: string; top: number}> = [];
    for (const section of this.getNavigationSections()) {
      const target = this.getSectionTarget(section.id);
      if (!target || !target.getClientRects().length) continue;
      sections.push({
        id: section.id,
        top: target.getBoundingClientRect().top,
      });
    }
    const lastSection = sections[sections.length - 1];
    if (!lastSection) return;

    const remaining = this.getRemainingScroll();
    if (remaining !== undefined && remaining <= 1) {
      if (lastSection.id !== this.activeSection) {
        this.setActiveSection(lastSection.id);
      }
      return;
    }

    let offset = this.getScrollOffset();
    if (remaining !== undefined) {
      // Short sections near the end of the page may never reach the header.
      // Move the activation point down as the remaining scroll distance
      // decreases, reaching the last section's start at the bottom.
      const lastSectionTopAtPageEnd = lastSection.top - remaining;
      offset = Math.max(offset, lastSectionTopAtPageEnd - remaining);
    }

    let active = sections[0].id;
    for (const section of sections) {
      if (section.top <= offset + 1) active = section.id;
    }
    if (active !== this.activeSection) this.setActiveSection(active);
  };

  private readonly handleLocationChange = async () => {
    if (this.loading) return;
    await this.updateComplete;
    if (!this.isConnected) return;
    const fragment = window.location.hash;
    const id = this.sectionId(fragment);
    this.pendingSection = undefined;
    if (id) {
      this.scrollToSection(id);
    } else if (!fragment) {
      this.updateActiveSection();
    }
  };

  private pluginLinks(): HTMLElement[] {
    return Array.from(
      this.shadowRoot?.querySelectorAll<HTMLElement>(
        'gr-endpoint-decorator[name="settings-menu-item"] a[href], ' +
          'gr-endpoint-decorator[name="settings-menu-item"] gr-settings-menu-item[href]'
      ) ?? []
    );
  }

  private observePluginSections() {
    // Plugins can attach their settings links after the initial render.
    for (const name of ['settings-menu-item', 'settings-screen']) {
      const endpoint = this.shadowRoot?.querySelector(
        `gr-endpoint-decorator[name="${name}"]`
      );
      if (endpoint) {
        this.pluginObserver.observe(endpoint, {
          childList: true,
          subtree: true,
          characterData: true,
          attributes: true,
          attributeFilter: ['href', 'id', 'anchor', 'title'],
        });
      }
    }
    this.updatePluginSections();
  }

  private updatePluginSections() {
    const sections: SettingsSection[] = [];
    for (const link of this.pluginLinks()) {
      link.removeAttribute('data-section-option');
      const id = this.sectionId(link.getAttribute('href') ?? '');
      const title = (
        link.localName === 'gr-settings-menu-item'
          ? link.title
          : link.textContent
      )?.trim();
      if (!id || !title) continue;
      if (this.getSections().some(section => section.id === id)) continue;
      if (sections.some(section => section.id === id)) continue;
      sections.push({id, title});
      link.setAttribute('data-section-option', '');
    }
    this.pluginSections = sections;
    this.setActiveSection(this.activeSection);
    if (this.pendingSection && !this.loading) {
      this.scrollToSection(this.pendingSection);
    }
  }

  // private, but used in tests
  async confirmEmail() {
    if (!this.emailToken) return;
    const message = await this.restApiService.confirmEmail(this.emailToken);
    if (message) fireAlert(this, message);
    this.getViewModel().clearToken();
    await this.getUserModel().loadEmails(true);
  }

  reloadAccountDetail() {
    Promise.all([this.accountInfo.loadData()]);
  }

  // private but used in test
  handleNewEmailKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter') {
      e.stopPropagation();
      this.handleAddEmailButton();
    }
  }

  // private but used in test
  isNewEmailValid(newEmail?: string): newEmail is string {
    return !!newEmail && newEmail.includes('@');
  }

  // private but used in test
  computeAddEmailButtonEnabled() {
    return this.isNewEmailValid(this.newEmail) && !this.addingEmail;
  }

  // private but used in test
  handleAddEmailButton() {
    if (!this.isNewEmailValid(this.newEmail)) return;

    this.addingEmail = true;
    this.restApiService.addAccountEmail(this.newEmail).then(async response => {
      this.addingEmail = false;

      // If it was unsuccessful.
      if (response.status < 200 || response.status >= 300) {
        return;
      }

      this.lastSentVerificationEmail = this.newEmail;
      this.newEmail = '';

      await this.getUserModel().loadEmails(true);
    });
  }

  private confirmDeleteAccount() {
    this.deleteAccountConfirmationDialog?.showModal();
  }

  // private but used in test
  deleteAccountEnabled() {
    return this.serverConfig?.accounts.enable_delete !== false;
  }

  private async deleteAccount() {
    this.isDeletingAccount = true;
    await this.accountInfo.delete();
    this.isDeletingAccount = false;
    this.deleteAccountConfirmationDialog?.close();
    this.getNavigation().setUrl(rootUrl());
  }

  private async dumpAccountState() {
    await this.getAccountState();
    this.dumpAccountStateConfirmationDialog?.showModal();
  }

  private async getAccountState() {
    const state = await this.restApiService.getAccountState();
    if (state) {
      this.accountState = JSON.stringify(state, null, 2);
    } else {
      this.accountState = 'ERROR: failed to get account state';
    }
  }

  // private but used in test
  showHttpAuth() {
    if (this.serverConfig?.auth?.git_basic_auth_policy) {
      return HTTP_AUTH.includes(
        this.serverConfig.auth.git_basic_auth_policy.toUpperCase()
      );
    }

    return false;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gr-settings-view': GrSettingsView;
  }
}
