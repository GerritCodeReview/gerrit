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
import {GrAccountInfo} from '../gr-account-info/gr-account-info';
import {GrWatchedProjectsEditor} from '../gr-watched-projects-editor/gr-watched-projects-editor';
import {GrGroupList} from '../gr-group-list/gr-group-list';
import {GrIdentities} from '../gr-identities/gr-identities';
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
import {GrAuthToken} from '../gr-auth-token/gr-auth-token';
import '@material/web/textfield/outlined-text-field';
import '@material/web/divider/divider';
import '@material/web/menu/menu-item';
import '@material/web/ripple/ripple';
import '@material/web/button/filled-button';
import '@material/web/button/outlined-button';
import {CloseMenuEvent, CloseReason, MdMenu} from '@material/web/menu/menu';

const HTTP_AUTH = ['HTTP', 'HTTP_LDAP'];

const PROFILE_DESCRIPTION =
  'Your public profile information shown to other users in the code review.';

const ACCOUNT_DELETION_DESCRIPTION =
  'Permanently delete your account. Existing changes will not be deleted.';

const ACCOUNT_STATE_ERROR =
  'Failed to get account state. Close this dialog and try again.';

const VERIFICATION_EMAIL_INSTRUCTIONS = '. Please check your inbox.';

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

  @state() private accountStateLoading = false;

  @state() private accountStateCopyMessage = '';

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
        #dump-account-state {
          box-sizing: border-box;
          width: min(56rem, calc(100% - 32px));
          max-width: calc(100% - 32px);
          max-height: calc(100% - 32px);
          padding: 0;
          border: 1px solid var(--border-color);
          border-radius: 16px;
          background: var(--background-color-primary);
          color: var(--primary-text-color);
          overflow: auto;
        }
        .account-state-panel {
          display: flex;
          flex-direction: column;
          box-sizing: border-box;
          height: min(48rem, calc(100vh - 34px));
          height: min(48rem, calc(100dvh - 34px));
          min-height: 0;
        }
        .account-state-header {
          flex: none;
          padding: 20px 24px;
          background: var(--settings-card-header-background);
          border-bottom: 1px solid var(--border-color);
        }
        .account-state-header h2 {
          font-size: var(--font-size-h2);
          font-weight: var(--font-weight-bold);
          margin: 0;
        }
        .account-state-header p {
          margin: 0;
          color: var(--deemphasized-text-color);
        }
        .account-state-body {
          display: flex;
          flex-direction: column;
          flex: 1 1 auto;
          min-height: 0;
          padding: 20px 24px;
          gap: var(--spacing-l);
          overflow: auto;
        }
        .account-state-note {
          display: flex;
          align-items: flex-start;
          gap: var(--spacing-m);
          padding: var(--spacing-m);
          background: var(--background-color-secondary);
          border: 1px solid var(--border-color);
          border-radius: 8px;
        }
        .account-state-note gr-icon {
          flex: none;
          color: var(--deemphasized-text-color);
        }
        .account-state-note p {
          margin: 0;
          overflow-wrap: anywhere;
        }
        .account-state-viewer {
          display: flex;
          flex-direction: column;
          flex: 1 1 auto;
          min-height: 6rem;
          min-width: 0;
          border: 1px solid var(--border-color);
          border-radius: 8px;
          overflow: hidden;
        }
        .account-state-viewer-heading {
          flex: none;
          padding: var(--spacing-s) var(--spacing-l);
          border-bottom: 1px solid var(--border-color);
          background: var(--background-color-secondary);
          color: var(--deemphasized-text-color);
          font-weight: var(--font-weight-medium);
        }
        #dump-account-state .account-state-output {
          box-sizing: border-box;
          flex: 1 1 auto;
          width: 100%;
          max-width: none;
          min-height: 0;
          height: auto;
          margin: 0;
          padding: var(--spacing-l);
          border: 0;
          border-radius: 0;
          background: var(--view-background-color);
          color: var(--primary-text-color);
          font-family: var(--monospace-font-family);
          font-size: var(--font-size-mono);
          line-height: var(--line-height-mono);
          resize: none;
          overflow: auto;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }
        #dump-account-state .account-state-output:focus-visible {
          outline: 2px solid var(--link-color);
          outline-offset: -2px;
        }
        .account-state-error {
          color: var(--error-text-color);
          padding: var(--spacing-l);
        }
        .account-state-footer {
          flex: none;
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: flex-end;
          gap: var(--spacing-m);
          padding: 16px 24px;
          border-top: 1px solid var(--border-color);
        }
        .account-state-copy-message {
          flex: 1 1 12rem;
          min-width: 0;
          color: var(--deemphasized-text-color);
          overflow-wrap: anywhere;
        }
        .account-state-footer md-outlined-button,
        .account-state-footer md-filled-button {
          --md-sys-color-primary: var(--link-color);
          --md-focus-ring-color: var(--link-color);
          --md-outlined-button-container-height: 40px;
          --md-filled-button-container-height: 40px;
          --md-outlined-button-outline-color: var(--border-color);
          --md-outlined-button-label-text-color: var(--link-color);
          --md-filled-button-container-color: var(
            --primary-button-background-color
          );
          --md-filled-button-label-text-color: var(--primary-button-text-color);
          --md-outlined-button-container-shape: 8px;
          --md-filled-button-container-shape: 8px;
          --md-sys-typescale-label-large-font: var(--font-family);
        }
        .account-state-footer gr-icon {
          --gr-icon-size: 18px;
        }
        @media only screen and (max-width: 53em) {
          #dump-account-state {
            width: calc(100% - 24px);
            max-width: calc(100% - 24px);
            max-height: calc(100% - 24px);
            border-radius: 12px;
          }
          .account-state-panel {
            height: min(48rem, calc(100vh - 26px));
            height: min(48rem, calc(100dvh - 26px));
          }
          .account-state-header,
          .account-state-body,
          .account-state-footer {
            padding: max(16px, var(--spacing-l));
          }
          .account-state-copy-message {
            flex-basis: 100%;
          }
          .account-state-copy-message:empty {
            display: none;
          }
          .account-state-footer md-outlined-button {
            --md-outlined-button-container-height: 44px;
          }
          .account-state-footer md-filled-button {
            --md-filled-button-container-height: 44px;
          }
        }
        #confirm-account-deletion {
          box-sizing: border-box;
          max-width: calc(100vw - 32px);
          max-height: calc(100vh - 32px);
          max-height: calc(100dvh - 32px);
          padding: 0;
          border: 1px solid var(--border-color);
          border-radius: 16px;
          overflow: hidden;
          background: var(--background-color-primary);
          color: var(--primary-text-color);
          --md-sys-color-primary: var(--link-color);
          --md-focus-ring-color: var(--link-color);
        }
        #confirm-account-deletion[open] {
          display: flex;
          flex-direction: column;
        }
        .dialogHeader {
          flex: none;
          padding: 20px 24px;
          background: var(
            --settings-card-header-background,
            var(--background-color-tertiary)
          );
          border-bottom: 1px solid var(--border-color);
        }
        .dialogHeader h2 {
          font-family: var(--header-font-family);
          font-size: var(--font-size-h2);
          font-weight: var(--font-weight-bold);
          line-height: 1.3;
          margin: 0;
          overflow-wrap: anywhere;
        }
        .dialogHeader p {
          color: var(--deemphasized-text-color);
          margin: var(--spacing-s) 0 0;
          overflow-wrap: anywhere;
        }
        .dialogBody {
          flex: 1 1 auto;
          min-height: 0;
          min-width: 0;
          padding: 20px 24px;
          overflow: auto;
          overflow-wrap: anywhere;
        }
        .dialogActions {
          flex: none;
          display: flex;
          flex-wrap: wrap;
          justify-content: flex-end;
          align-items: center;
          gap: var(--spacing-m);
          padding: 16px 24px;
          border-top: 1px solid var(--border-color);
        }
        .dialogActions md-filled-button,
        .dialogActions md-outlined-button {
          max-width: 100%;
          --md-filled-button-container-height: 40px;
          --md-outlined-button-container-height: 40px;

          --md-filled-button-container-shape: 8px;
          --md-outlined-button-container-shape: 8px;

          --md-filled-button-container-color: var(
            --primary-button-background-color
          );
          --md-filled-button-label-text-color: var(--primary-button-text-color);
          --md-outlined-button-outline-color: var(--border-color);
          --md-outlined-button-label-text-color: var(--link-color);

          --md-sys-typescale-label-large-font: var(--font-family);
        }
        .dialogActions .destructiveAction {
          --md-sys-color-primary: var(--error-text-color);
          --md-focus-ring-color: var(--error-text-color);
          --md-outlined-button-outline-color: var(--error-text-color);
          --md-outlined-button-label-text-color: var(--error-text-color);
          --md-outlined-button-hover-label-text-color: var(--error-text-color);
          --md-outlined-button-focus-label-text-color: var(--error-text-color);
          --md-outlined-button-pressed-label-text-color: var(
            --error-text-color
          );
          --md-outlined-button-hover-state-layer-color: var(--error-text-color);
          --md-outlined-button-pressed-state-layer-color: var(
            --error-text-color
          );
        }
        @media (max-width: 53em) {
          #confirm-account-deletion {
            max-width: calc(100vw - 24px);
            max-height: calc(100vh - 24px);
            max-height: calc(100dvh - 24px);
            border-radius: 12px;
          }
          .dialogHeader,
          .dialogBody,
          .dialogActions {
            padding: max(16px, var(--spacing-l));
          }
          .dialogActions md-filled-button,
          .dialogActions md-outlined-button {
            --md-filled-button-container-height: 44px;
            --md-outlined-button-container-height: 44px;
          }
          .confirmationDialog .dialogActions > * {
            flex: 0 1 auto;
          }
        }
        #confirm-account-deletion {
          width: 28rem;
        }
        #delete-account-warning {
          margin: 0;
          padding-inline-start: 1.25em;
          list-style: disc outside;
          line-height: 1.5;
        }
        #delete-account-warning > li {
          display: list-item;
          list-style-type: disc;
          list-style-position: outside;
        }
        #delete-account-warning > li + li {
          margin-top: var(--spacing-s);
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
        .navigation-heading {
          margin: 0 var(--spacing-m) var(--spacing-l);
          font-size: var(--font-size-h2);
          font-weight: var(--font-weight-bold);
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
        .settings-navigation li a > span,
        .main .settings-card > h2 > span {
          min-width: 0;
          overflow-wrap: anywhere;
        }
        .settings-navigation li a > gr-icon,
        .main .settings-card > h2 > gr-icon {
          flex: none;
          color: var(--settings-icon-color);
        }
        .settings-navigation li a > gr-icon {
          --gr-icon-size: 20px;
        }
        .main .settings-card > h2 > gr-icon {
          --gr-icon-size: var(--settings-heading-icon-size);
          color: var(--link-color);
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
          .navigation-heading,
          #sectionLinks {
            display: none;
          }
        }

        /* Settings cards and section actions. */
        .main .settings-card,
        .main > gr-preferences,
        .main > gr-menu-editor,
        .main > gr-change-table-editor {
          display: block;
          box-sizing: border-box;
          min-width: 0;
          margin: 0 0 24px;
          --settings-card-padding: 24px;
          padding: var(--settings-card-padding);
          border: 1px solid var(--border-color);
          border-radius: 12px;
          background: var(--background-color-primary);
          box-shadow: 0 1px 3px rgb(0 0 0 / 10%);
        }
        .main > .settings-card:last-of-type {
          margin-bottom: 0;
        }
        .main .settings-card {
          align-items: stretch;
          min-height: 0;
        }
        .main .settings-card > h2 {
          display: flex;
          align-items: center;
          gap: 8px;
          margin: calc(-1 * var(--settings-card-padding));
          margin-bottom: 0;
          padding: 14px var(--settings-card-padding) 4px;
          border-radius: 11px 11px 0 0;
          background: var(--settings-card-header-background);
          font-size: 1.25rem;
          line-height: 1.3;
          font-weight: var(--font-weight-bold);
        }
        .settings-description {
          color: var(--deemphasized-text-color);
          background: var(--settings-card-header-background);
          margin: 0 calc(-1 * var(--settings-card-padding)) var(--spacing-l);
          padding: 0 var(--settings-card-padding) 16px;
          padding-inline-start: calc(var(--settings-card-padding) + 30px);
          border-bottom: 1px solid var(--border-color);
          overflow-wrap: anywhere;
        }
        .settings-card fieldset {
          min-inline-size: 0;
          border: 0;
          margin: 0;
          padding: 0;
        }
        .settings-card #newEmail {
          margin-top: var(--spacing-l);
        }
        .settings-card > gr-ssh-editor,
        .settings-card > gr-gpg-editor,
        .settings-card fieldset > :not(dialog) {
          max-width: 100%;
        }
        .settings-actions {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: var(--spacing-m);
          border-top: 1px solid var(--border-color);
          padding-top: var(--spacing-m);
          margin-top: var(--spacing-l);
        }
        .settings-actions gr-button {
          margin: 0;
        }
        .profile-actions md-filled-button,
        .profile-actions md-outlined-button,
        .notification-actions md-filled-button,
        .notification-actions md-outlined-button {
          flex: 0 0 auto;
          max-width: 100%;
          --md-filled-button-leading-space: 16px;
          --md-filled-button-trailing-space: 16px;
          --md-outlined-button-leading-space: 12px;
          --md-outlined-button-trailing-space: 12px;
          --md-filled-button-container-shape: 6px;
          --md-outlined-button-container-shape: 6px;
          --md-filled-button-container-color: var(
            --primary-button-background-color
          );
          --md-filled-button-label-text-color: var(--primary-button-text-color);
          --md-outlined-button-outline-color: var(--link-color);
          --md-outlined-button-label-text-color: var(--link-color);
          --md-sys-color-primary: var(--link-color);
          --md-sys-typescale-label-large-font: var(--font-family);
        }
        .notification-actions md-filled-button {
          --md-filled-button-container-height: 40px;
          --md-filled-button-hover-label-text-color: var(
            --primary-button-text-color
          );
          --md-filled-button-focus-label-text-color: var(
            --primary-button-text-color
          );
          --md-filled-button-pressed-label-text-color: var(
            --primary-button-text-color
          );
          --md-filled-button-hover-state-layer-color: var(
            --primary-button-text-color
          );
          --md-filled-button-pressed-state-layer-color: var(
            --primary-button-text-color
          );
        }
        .notification-actions md-outlined-button {
          --md-outlined-button-container-height: 40px;
          --md-outlined-button-outline-color: var(
            --prominent-border-color,
            var(--border-color)
          );
          --md-outlined-button-hover-label-text-color: var(--link-color);
          --md-outlined-button-focus-label-text-color: var(--link-color);
          --md-outlined-button-pressed-label-text-color: var(--link-color);
          --md-outlined-button-hover-state-layer-color: var(--link-color);
          --md-outlined-button-pressed-state-layer-color: var(--link-color);
        }
        .account-deletion .delete-account {
          margin-inline-start: auto;
          --md-outlined-button-outline-color: var(--error-text-color);
          --md-outlined-button-label-text-color: var(--error-text-color);
          --md-sys-color-primary: var(--error-text-color);
        }
        @media only screen and (max-width: 53em) {
          .main .settings-card,
          .main > gr-preferences,
          .main > gr-menu-editor,
          .main > gr-change-table-editor {
            --settings-card-padding: 16px;
            margin-bottom: 18px;
          }
          .settings-actions {
            align-items: stretch;
            flex-direction: column;
            gap: var(--spacing-s);
          }
          .profile-actions,
          .notification-actions {
            flex-direction: row;
            align-items: center;
            justify-content: flex-start;
            gap: var(--spacing-m);
          }
          .account-deletion-description {
            flex-basis: 100%;
          }
          .account-deletion .delete-account {
            margin-inline-start: 0;
          }
          .profile-actions md-filled-button,
          .profile-actions md-outlined-button,
          .notification-actions md-filled-button,
          .notification-actions md-outlined-button {
            width: auto;
            margin-inline-end: 0;
            --md-filled-button-container-height: 40px;
            --md-outlined-button-container-height: 40px;
          }
          .settings-card #newEmail section:not([hidden]) {
            display: flex;
            flex-direction: column;
            align-items: stretch;
            gap: var(--spacing-xs);
          }
          .settings-card #newEmail .title,
          .settings-card #newEmail .value,
          .settings-card #newEmail .newEmailInput {
            width: 100%;
          }
        }

        .account-deletion {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: var(--spacing-m);
          padding-top: var(--spacing-l);
          margin-top: var(--spacing-l);
          border-top: 1px solid var(--border-color);
        }
        .account-deletion-description {
          flex: 1 1 16rem;
          min-width: 0;
        }
        .account-deletion-description h3 {
          font-size: var(--font-size-normal);
          margin: 0 0 var(--spacing-xs);
        }
        .account-deletion-description p {
          margin: 0;
          color: var(--deemphasized-text-color);
        }
        .account-deletion .delete-account {
          --md-outlined-button-container-shape: 8px;
          --md-outlined-button-container-height: 40px;
        }
        @media (max-width: 53em) {
          .account-deletion .delete-account {
            --md-outlined-button-container-height: 44px;
          }
        }

        .account-state-note {
          background: var(--settings-note-background);
          border: 0;
        }
        .account-state-note strong {
          display: block;
          margin-bottom: var(--spacing-xs);
          color: var(--link-color);
        }
        .account-state-note gr-icon {
          color: var(--link-color);
        }
        .account-state-viewer {
          border: 0;
          border-radius: 0;
        }
        .account-state-viewer-heading {
          padding: 0 0 var(--spacing-s);
          border: 0;
          background: transparent;
          color: var(--primary-text-color);
        }
        #dump-account-state .account-state-output {
          border: 1px solid var(--border-color);
          border-radius: 8px;
          background: var(--background-color-secondary);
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
        <div class="navigation-heading">Settings</div>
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
      <section class="settings-card" aria-labelledby="Profile">
        <h2
          id="Profile"
          class=${this.computeHeaderClass(this.accountInfoChanged)}
        >
          <gr-icon icon="person" aria-hidden="true"></gr-icon>
          <span class="editable-heading-title">
            Profile${this.renderUnsavedMarker()}
          </span>
        </h2>
        <p class="settings-description">${PROFILE_DESCRIPTION}</p>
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
          <div class="settings-actions profile-actions">
            <md-filled-button
              @click=${() => {
                this.accountInfo.save();
              }}
              ?disabled=${!this.accountInfoChanged}
              >Save Changes</md-filled-button
            >
            <md-outlined-button
              id="dump-account-state-button"
              ?disabled=${this.accountStateLoading}
              @click=${this.dumpAccountState}
              >${this.accountStateLoading
                ? 'Loading…'
                : 'Dump Account State'}</md-outlined-button
            >
          </div>
          ${when(
            this.deleteAccountEnabled(),
            () => html`
              <div class="account-deletion">
                <div class="account-deletion-description">
                  <h3>Account deletion</h3>
                  <p>${ACCOUNT_DELETION_DESCRIPTION}</p>
                </div>
                <md-outlined-button
                  class="delete-account"
                  @click=${() => this.confirmDeleteAccount()}
                >
                  <gr-icon
                    icon="delete"
                    slot="icon"
                    aria-hidden="true"
                  ></gr-icon>
                  Delete account
                </md-outlined-button>
              </div>
            `
          )}
          ${when(
            this.deleteAccountEnabled(),
            () => html`
              <dialog
                id="confirm-account-deletion"
                class="confirmationDialog"
                aria-labelledby="delete-account-title"
                aria-describedby="delete-account-description"
                @cancel=${(event: Event) => {
                  if (this.isDeletingAccount) event.preventDefault();
                }}
              >
                <header class="dialogHeader">
                  <h2 id="delete-account-title">Delete account?</h2>
                </header>
                <div class="dialogBody" id="delete-account-description">
                  <ul id="delete-account-warning">
                    <li>Deleting your account is not reversible.</li>
                    <li>Deleting your account will not delete your changes.</li>
                  </ul>
                </div>
                <footer class="dialogActions">
                  <md-outlined-button
                    id="cancel-account-deletion"
                    autofocus
                    ?disabled=${this.isDeletingAccount}
                    @click=${() =>
                      this.deleteAccountConfirmationDialog?.close()}
                    >Cancel</md-outlined-button
                  >
                  <md-outlined-button
                    id="delete-account-confirm"
                    class="destructiveAction"
                    ?disabled=${this.isDeletingAccount}
                    @click=${() => this.deleteAccount()}
                  >
                    <gr-icon
                      icon="delete"
                      slot="icon"
                      aria-hidden="true"
                    ></gr-icon>
                    ${this.isDeletingAccount
                      ? 'Deleting account…'
                      : 'Delete account'}
                  </md-outlined-button>
                </footer>
              </dialog>
            `
          )}
          ${this.renderAccountStateDialog()}
        </fieldset>
      </section>
    `;
  }

  private renderDiffPreferencesSection() {
    return html`
      <section class="settings-card" aria-labelledby="DiffPreferences">
        <h2
          id="DiffPreferences"
          class=${this.computeHeaderClass(this.diffPrefsChanged)}
        >
          <gr-icon icon="code" aria-hidden="true"></gr-icon>
          <span class="editable-heading-title">
            Diff Preferences${this.renderUnsavedMarker()}
          </span>
        </h2>
        <p class="settings-description">
          Choose how changes are displayed in the diff view.
        </p>
        <fieldset id="diffPreferences">
          <gr-diff-preferences
            id="diffPrefs"
            settings-page
            @has-unsaved-changes-changed=${(e: ValueChangedEvent<boolean>) => {
              this.diffPrefsChanged = e.detail.value;
            }}
          ></gr-diff-preferences>
        </fieldset>
      </section>
    `;
  }

  private renderEditPreferencesSection() {
    return html`
      <section class="settings-card" aria-labelledby="EditPreferences">
        <h2
          id="EditPreferences"
          class=${this.computeHeaderClass(this.editPrefsChanged)}
        >
          <gr-icon icon="edit_note" aria-hidden="true"></gr-icon>
          <span class="editable-heading-title">
            Edit Preferences${this.renderUnsavedMarker()}
          </span>
        </h2>
        <p class="settings-description">
          Configure the integrated code editor.
        </p>
        <fieldset id="editPreferences">
          <gr-edit-preferences
            id="editPrefs"
            settings-page
            @has-unsaved-changes-changed=${(e: ValueChangedEvent<boolean>) => {
              this.editPrefsChanged = e.detail.value;
            }}
          ></gr-edit-preferences>
        </fieldset>
      </section>
    `;
  }

  private renderNotificationsSection() {
    return html`
      <section class="settings-card" aria-labelledby="Notifications">
        <h2
          id="Notifications"
          class=${this.computeHeaderClass(this.watchedProjectsChanged)}
        >
          <gr-icon icon="notifications" aria-hidden="true"></gr-icon>
          <span class="editable-heading-title">
            Notifications${this.renderUnsavedMarker()}
          </span>
        </h2>
        <p class="settings-description">
          Choose which repositories and events send email notifications.
        </p>
        <fieldset id="watchedProjects">
          <gr-watched-projects-editor
            @has-unsaved-changes-changed=${(e: ValueChangedEvent<boolean>) => {
              this.watchedProjectsChanged = e.detail.value;
            }}
            id="watchedProjectsEditor"
          ></gr-watched-projects-editor>
          <div class="settings-actions notification-actions">
            <md-filled-button
              id="_handleSaveWatchedProjects"
              ?disabled=${!this.watchedProjectsChanged}
              @click=${() => this.watchedProjectsEditor.save()}
            >
              <gr-icon icon="check" slot="icon" aria-hidden="true"></gr-icon>
              Save Changes
            </md-filled-button>
            <md-outlined-button
              id="resetWatchedProjects"
              ?disabled=${!this.watchedProjectsChanged}
              @click=${() => this.watchedProjectsEditor.reset()}
            >
              <gr-icon icon="refresh" slot="icon" aria-hidden="true"></gr-icon>
              Reset
            </md-outlined-button>
          </div>
        </fieldset>
      </section>
    `;
  }

  private renderEmailAddressesSection() {
    return html`
      <section class="settings-card" aria-labelledby="EmailAddresses">
        <h2
          id="EmailAddresses"
          class=${this.computeHeaderClass(this.emailsChanged)}
        >
          <gr-icon icon="mail" aria-hidden="true"></gr-icon>
          <span class="editable-heading-title">
            Email Addresses${this.renderUnsavedMarker()}
          </span>
        </h2>
        <p class="settings-description">
          Manage the email addresses associated with your account.
        </p>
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
              <em>${this.lastSentVerificationEmail}</em
              >${VERIFICATION_EMAIL_INSTRUCTIONS}
            </p>
          </section>
          <gr-button
            ?disabled=${!this.computeAddEmailButtonEnabled()}
            @click=${this.handleAddEmailButton}
            >Send Verification</gr-button
          >
        </fieldset>
      </section>
    `;
  }

  private renderHttpCredentialsSection() {
    return when(
      this.showHttpAuth(),
      () => html`
        <section class="settings-card" aria-labelledby="HTTPCredentials">
          <h2 id="HTTPCredentials">
            <gr-icon icon="key" aria-hidden="true"></gr-icon>
            <span>HTTP Credentials</span>
          </h2>
          <p class="settings-description">
            Create and manage HTTP access tokens.
          </p>
          <fieldset><gr-auth-token id="authToken"></gr-auth-token></fieldset>
        </section>
      `
    );
  }

  private renderSshKeysSection() {
    return when(
      this.serverConfig?.sshd,
      () => html`
        <section class="settings-card" aria-labelledby="SSHKeys">
          <h2 id="SSHKeys" class=${this.computeHeaderClass(this.keysChanged)}>
            <gr-icon icon="terminal" aria-hidden="true"></gr-icon>
            <span class="editable-heading-title"
              >SSH keys${this.renderUnsavedMarker()}</span
            >
          </h2>
          <p class="settings-description">Manage your SSH public keys.</p>
          <gr-ssh-editor
            id="sshEditor"
            ?hasUnsavedChanges=${this.keysChanged}
            @has-unsaved-changes-changed=${(e: ValueChangedEvent<boolean>) => {
              this.keysChanged = e.detail.value;
            }}
          ></gr-ssh-editor>
        </section>
      `
    );
  }

  private renderGpgKeysSection() {
    return when(
      this.serverConfig?.gerrit?.edit_gpg_keys,
      () => html`
        <section class="settings-card" aria-labelledby="GPGKeys">
          <h2
            id="GPGKeys"
            class=${this.computeHeaderClass(this.gpgKeysChanged)}
          >
            <gr-icon icon="shield" aria-hidden="true"></gr-icon>
            <span class="editable-heading-title">
              GPG keys${this.renderUnsavedMarker()}
            </span>
          </h2>
          <p class="settings-description">
            Manage your GPG public keys for signed commits.
          </p>
          <gr-gpg-editor
            id="gpgEditor"
            ?hasUnsavedChanges=${this.gpgKeysChanged}
            @has-unsaved-changes-changed=${(e: ValueChangedEvent<boolean>) => {
              this.gpgKeysChanged = e.detail.value;
            }}
          ></gr-gpg-editor>
        </section>
      `
    );
  }

  private renderGroupsSection() {
    return html`
      <section class="settings-card" aria-labelledby="Groups">
        <h2 id="Groups">
          <gr-icon icon="group" aria-hidden="true"></gr-icon>
          <span>Groups</span>
        </h2>
        <p class="settings-description">Groups that you are a member of.</p>
        <fieldset><gr-group-list id="groupList"></gr-group-list></fieldset>
      </section>
    `;
  }

  private renderIdentitiesSection() {
    return html`
      <section class="settings-card" aria-labelledby="Identities">
        <h2 id="Identities">
          <gr-icon icon="fingerprint" aria-hidden="true"></gr-icon>
          <span>Identities</span>
        </h2>
        <p class="settings-description">
          External identities associated with your account.
        </p>
        <fieldset>
          <gr-identities
            id="identities"
            .serverConfig=${this.serverConfig}
          ></gr-identities>
        </fieldset>
      </section>
    `;
  }

  private renderAgreementsSection() {
    return when(
      this.serverConfig?.auth.use_contributor_agreements,
      () => html`
        <section class="settings-card" aria-labelledby="Agreements">
          <h2 id="Agreements">
            <gr-icon icon="description" aria-hidden="true"></gr-icon>
            <span>Agreements</span>
          </h2>
          <p class="settings-description">Manage contributor agreements.</p>
          <fieldset>
            <gr-agreements-list id="agreementsList"></gr-agreements-list>
          </fieldset>
        </section>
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
    if (this.isDeletingAccount) return;
    this.isDeletingAccount = true;
    try {
      const response = await this.accountInfo.delete();
      if (!response.ok) {
        fireAlert(this, 'Unable to delete account.');
        return;
      }
      this.deleteAccountConfirmationDialog?.close();
      this.getNavigation().setUrl(rootUrl());
    } catch {
      fireAlert(this, 'Unable to delete account.');
    } finally {
      this.isDeletingAccount = false;
    }
  }

  private renderAccountStateDialog() {
    return html`
      <dialog
        id="dump-account-state"
        aria-labelledby="account-state-title"
        aria-describedby="account-state-warning"
        @close=${this.handleAccountStateClose}
      >
        <div class="account-state-panel">
          <header class="account-state-header">
            <h2 id="account-state-title" tabindex="-1" autofocus>
              Account State
            </h2>
          </header>
          <div class="account-state-body">
            <div class="account-state-note" id="account-state-warning">
              <gr-icon icon="info" aria-hidden="true"></gr-icon>
              <div>
                <strong>Sensitive account information</strong>
                <p>${ACCOUNT_STATE_WARNING}</p>
              </div>
            </div>
            <div class="account-state-viewer">
              <div class="account-state-viewer-heading">
                Account state (JSON)
              </div>
              ${when(
                this.accountState,
                () => html`
                  <textarea
                    class="account-state-output"
                    aria-label="Account state JSON"
                    readonly
                    spellcheck="false"
                    .value=${this.accountState ?? ''}
                  ></textarea>
                `,
                () => html`
                  <p class="account-state-error" role="alert">
                    ${ACCOUNT_STATE_ERROR}
                  </p>
                `
              )}
            </div>
          </div>
          <footer class="account-state-footer">
            <span class="account-state-copy-message" role="status"
              >${this.accountStateCopyMessage}</span
            >
            <md-outlined-button
              id="copy-account-state"
              ?disabled=${!this.accountState}
              @click=${this.copyAccountState}
            >
              <gr-icon slot="icon" icon="content_copy"></gr-icon>
              Copy JSON
            </md-outlined-button>
            <md-filled-button
              id="close-account-state"
              @click=${() => this.dumpAccountStateConfirmationDialog?.close()}
              >Close</md-filled-button
            >
          </footer>
        </div>
      </dialog>
    `;
  }

  private async dumpAccountState() {
    if (
      this.accountStateLoading ||
      this.dumpAccountStateConfirmationDialog?.open
    ) {
      return;
    }
    this.clearAccountState();
    this.accountStateLoading = true;
    try {
      const state = await this.restApiService.getAccountState();
      if (state) this.accountState = JSON.stringify(state, null, 2);
    } catch {
      // Show the error in the dialog instead of displaying stale account data.
      this.accountState = undefined;
    } finally {
      this.accountStateLoading = false;
    }
    await this.updateComplete;
    if (!this.isConnected) return;

    const dialog = this.dumpAccountStateConfirmationDialog;
    if (!dialog) return;

    const output = dialog.querySelector<HTMLTextAreaElement>(
      '.account-state-output'
    );
    // Assigning the JSON to the textarea can move its caret to the end.
    output?.setSelectionRange(0, 0);
    dialog.showModal();
    // Reset the viewer after it becomes visible, not the settings page.
    output?.scrollTo({top: 0, left: 0, behavior: 'instant'});
  }

  private handleAccountStateClose() {
    this.clearAccountState();
    this.shadowRoot
      ?.querySelector<HTMLElement>('#dump-account-state-button')
      ?.focus();
  }

  private clearAccountState() {
    this.accountState = undefined;
    this.accountStateCopyMessage = '';
  }

  private async copyAccountState() {
    const state = this.accountState;
    if (!state) return;
    try {
      await navigator.clipboard.writeText(state);
      if (
        this.dumpAccountStateConfirmationDialog?.open &&
        this.accountState === state
      ) {
        this.accountStateCopyMessage = 'JSON copied to clipboard.';
      }
    } catch {
      if (
        !this.dumpAccountStateConfirmationDialog?.open ||
        this.accountState !== state
      ) {
        return;
      }
      // Clipboard access may be unavailable on HTTP or denied by the browser.
      const output = this.shadowRoot?.querySelector<HTMLTextAreaElement>(
        '.account-state-output'
      );
      output?.focus();
      output?.select();
      this.accountStateCopyMessage =
        'Automatic copy unavailable. Copy the selected text manually.';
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
