/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../plugins/gr-endpoint-decorator/gr-endpoint-decorator';
import '../../plugins/gr-endpoint-param/gr-endpoint-param';
import '../../shared/gr-button/gr-button';
import '../../shared/gr-dialog/gr-dialog';
import '../../shared/gr-download-commands/gr-download-commands';
import '../gr-repo-plugin-config/gr-repo-plugin-config';
import {navigationToken} from '../../core/gr-navigation/gr-navigation';
import {
  ConfigInfo,
  ConfigInput,
  DownloadSchemeInfo,
  InheritedBooleanInfo,
  PluginParameterToConfigParameterInfoMap,
  RepoName,
  SchemesInfoMap,
  ServerInfo,
} from '../../../types/common';
import {
  InheritedBooleanInfoConfiguredValue,
  RefStorage,
  RepoState,
  SubmitType,
} from '../../../constants/constants';
import {assertIsDefined, hasOwnProperty} from '../../../utils/common-util';
import {
  fireAlert,
  firePageError,
  fireTitleChange,
} from '../../../utils/event-util';
import {getAppContext} from '../../../services/app-context';
import {WebLinkInfo} from '../../../types/diff';
import {ErrorCallback} from '../../../api/rest';
import {fontStyles} from '../../../styles/gr-font-styles';
import {grFormStyles} from '../../../styles/gr-form-styles';
import {subpageStyles} from '../../../styles/gr-subpage-styles';
import {sharedStyles} from '../../../styles/shared-styles';
import {BindValueChangeEvent} from '../../../types/events';
import {deepClone, deepEqual} from '../../../utils/deep-util';
import {css, html, LitElement, nothing, PropertyValues} from 'lit';
import {customElement, property, query, state} from 'lit/decorators.js';
import {createChangeUrl} from '../../../models/views/change';
import {when} from 'lit/directives/when.js';
import {repeat} from 'lit/directives/repeat.js';
import {classMap} from 'lit/directives/class-map.js';
import {subscribe} from '../../lit/subscription-controller';
import {createSearchUrl} from '../../../models/views/search';
import {userModelToken} from '../../../models/user/user-model';
import {resolve} from '../../../models/dependency';
import {configModelToken} from '../../../models/config/config-model';
import {GrButton} from '../../shared/gr-button/gr-button';
import {getSafeAdminWebLinkUrl} from '../../../utils/admin-web-link-util';
import {computeMainCodeBrowserWeblink} from '../../../utils/weblink-util';
import {Command} from '../../shared/gr-download-commands/gr-download-commands';
import '@material/web/textfield/outlined-text-field';
import {materialStyles} from '../../../styles/gr-material-styles';
import {modalStyles} from '../../../styles/gr-modal-styles';
import '../../shared/gr-autogrow-textarea/gr-autogrow-textarea';
import {GrAutogrowTextarea} from '../../shared/gr-autogrow-textarea/gr-autogrow-textarea';
import {formStyles} from '../../../styles/form-styles';
import '@material/web/select/outlined-select';
import '@material/web/select/select-option';
import '@material/web/checkbox/checkbox';
import {MdCheckbox} from '@material/web/checkbox/checkbox';
import '../../shared/gr-icon/gr-icon';

/*
 * Plugin configuration components render into their own shadow roots.
 *
 * Keep their existing functionality and controls, but apply the same
 * presentation rules used by the repository configuration cards.
 */
const pluginCardStyles = css`
  :host(gr-repo-plugin-config) {
    display: block;
    min-width: 0;

    --view-background-color: var(--repo-card-surface);
    --select-background-color: var(--repo-card-surface);
  }

  :host(gr-repo-plugin-config) .gr-form-styles fieldset {
    border: 0;
    margin: 0;
    min-width: 0;
    padding: 0;
  }

  /*
   * The surrounding repository card already supplies the
   * plugin's heading.
   */
  :host(gr-repo-plugin-config[admin-card]) .gr-form-styles h4 {
    display: none;
  }

  :host(gr-repo-plugin-config) .gr-form-styles section.section {
    align-items: center;
    border-top: 1px solid var(--repo-card-border);
    box-sizing: border-box;
    display: grid;
    gap: 24px;
    grid-template-columns: minmax(0, 1fr) minmax(0, 36%);
    margin: 0;
    min-height: 64px;
    min-width: 0;
    padding: 12px;
  }

  :host(gr-repo-plugin-config) .gr-form-styles section.ARRAY {
    align-items: start;
  }

  :host(gr-repo-plugin-config) .gr-form-styles section.section .title {
    color: var(--primary-text-color);
    font-weight: var(--font-weight-medium, 500);
    line-height: 20px;
    min-width: 0;
    overflow-wrap: anywhere;
    padding: 0;
    width: auto;
  }

  :host(gr-repo-plugin-config) .gr-form-styles .value {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin: 0;
    min-width: 0;
    width: 100%;
  }

  :host(gr-repo-plugin-config) .inherited {
    color: var(--deemphasized-text-color);
    font-size: 12px;
    line-height: 18px;
    margin: 0;
    overflow-wrap: anywhere;
  }

  :host(gr-repo-plugin-config)
    :is(select, md-outlined-select, md-outlined-text-field) {
    box-sizing: border-box;
    max-width: 100%;
    min-width: 0;
    width: 100%;
  }

  :host(gr-repo-plugin-config) select {
    font: inherit;
    min-height: 36px;
    padding: 6px 12px;
  }

  :host(gr-repo-plugin-config) md-switch {
    align-self: flex-start;
  }

  :host(gr-repo-plugin-config) gr-plugin-config-array-editor {
    display: block;
    min-width: 0;
    width: 100%;
  }

  :host(gr-plugin-config-array-editor) .wrapper {
    box-sizing: border-box;
    max-width: 100%;
    min-width: 0;
    width: 100%;
  }

  :host(gr-plugin-config-array-editor) .row {
    box-sizing: border-box;
    min-width: 0;
  }

  :host(gr-plugin-config-array-editor) .row > span {
    min-width: 0;
    overflow-wrap: anywhere;
  }

  :host(gr-plugin-config-array-editor) :is(md-outlined-text-field, input) {
    min-width: 0;
  }

  :host(gr-plugin-config-array-editor) gr-button {
    flex-shrink: 0;
  }

  @media only screen and (max-width: 53em) {
    :host(gr-repo-plugin-config) .gr-form-styles section.section {
      gap: 8px;
      grid-template-columns: minmax(0, 1fr);
      padding: 14px 0;
    }

    :host(gr-repo-plugin-config)
      :is(select, md-outlined-select, md-outlined-text-field) {
      --md-outlined-field-top-space: 12px;
      --md-outlined-field-bottom-space: 12px;

      min-height: 44px;
    }
  }
`;

const STATES = {
  active: {value: RepoState.ACTIVE, label: 'Active'},
  readOnly: {value: RepoState.READ_ONLY, label: 'Read Only'},
  hidden: {value: RepoState.HIDDEN, label: 'Hidden'},
};

const SUBMIT_TYPES = {
  // Exclude INHERIT, which is handled specially.
  mergeIfNecessary: {
    value: 'MERGE_IF_NECESSARY',
    label: 'Merge if necessary',
  },
  fastForwardOnly: {
    value: 'FAST_FORWARD_ONLY',
    label: 'Fast forward only',
  },
  rebaseAlways: {
    value: 'REBASE_ALWAYS',
    label: 'Rebase Always',
  },
  rebaseIfNecessary: {
    value: 'REBASE_IF_NECESSARY',
    label: 'Rebase if necessary',
  },
  mergeAlways: {
    value: 'MERGE_ALWAYS',
    label: 'Merge always',
  },
  cherryPick: {
    value: 'CHERRY_PICK',
    label: 'Cherry pick',
  },
};

declare global {
  interface HTMLElementTagNameMap {
    'gr-repo': GrRepo;
  }
}

@customElement('gr-repo')
export class GrRepo extends LitElement {
  private schemes: string[] = [];

  @property({type: String})
  repo?: RepoName;

  // private but used in test
  @state() loading = true;

  // private but used in test
  @state() repoConfig?: ConfigInfo;

  // private but used in test
  @state() readOnly = true;

  // private but used in test
  @state() isAdmin = false;

  // private but used in test
  @state() disableSaveWithoutReview = true;

  @state() private states = Object.values(STATES);

  @state() private originalConfig?: ConfigInfo;

  @state() private selectedScheme?: string;

  // private but used in test
  @state() schemesObj?: SchemesInfoMap;

  @state() serverConfig?: ServerInfo;

  @state() private weblinks: WebLinkInfo[] = [];

  @state() private isConverting = false;

  @state() private keepBackup = false;

  private readonly pluginStyleObserver = new MutationObserver(() => {
    void this.applyPluginStyles();
  });

  @query('#convertRefStorageModal')
  private readonly convertRefStorageModal?: HTMLDialogElement;

  private readonly getUserModel = resolve(this, userModelToken);

  private readonly restApiService = getAppContext().restApiService;

  private readonly getNavigation = resolve(this, navigationToken);

  private readonly getConfigModel = resolve(this, configModelToken);

  constructor() {
    super();

    subscribe(
      this,
      () => this.getUserModel().preferences$,
      prefs => {
        if (prefs?.download_scheme) {
          // Note (issue 5180): normalize the download scheme with lower-case.
          this.selectedScheme = prefs.download_scheme.toLowerCase();
        }
      }
    );

    subscribe(
      this,
      () => this.getConfigModel().serverConfig$,
      config => (this.serverConfig = config)
    );

    subscribe(
      this,
      () => this.getUserModel().isAdmin$,
      isAdmin => (this.isAdmin = isAdmin)
    );
  }

  override connectedCallback() {
    super.connectedCallback();

    fireTitleChange(`${this.repo}`);
  }

  override disconnectedCallback() {
    this.pluginStyleObserver.disconnect();

    super.disconnectedCallback();
  }

  static override get styles() {
    return [
      materialStyles,
      fontStyles,
      formStyles,
      grFormStyles,
      subpageStyles,
      sharedStyles,
      modalStyles,
      css`
        :host {
          --repo-card-surface: var(
            --admin-header-surface,
            var(--background-color-primary)
          );

          --repo-card-border: var(--admin-nav-divider, var(--border-color));

          --repo-accent: var(--link-color);
          --repo-control-border: color-mix(
            in srgb,
            var(--repo-card-border) 72%,
            var(--deemphasized-text-color)
          );
          --repo-select-surface: color-mix(
            in srgb,
            var(--repo-card-surface) 94%,
            var(--primary-text-color)
          );
          --select-background-color: var(--repo-card-surface);

          --repo-card-padding: 24px;
          --repo-card-gap: 16px;
          --repo-field-gap: 24px;
          --repo-control-column: minmax(0, 36%);

          --repo-highlight: color-mix(
            in srgb,
            var(--repo-card-surface) 88%,
            var(--repo-accent)
          );

          display: block;
          min-width: 0;
        }

        /*
         * gr-admin-view supplies its own repository heading and
         * Browse/View Changes buttons.
         */
        :host([admin-heading]) .info {
          display: none;
        }

        .info {
          margin-bottom: var(--spacing-xl);
        }

        /*
         * Main repository content.
         */
        .main.gr-form-styles {
          background: transparent;
          box-sizing: border-box;
          margin: 0 auto;
          max-width: 1120px;
          min-width: 0;
          padding: 0;
          width: 100%;
        }

        #loadedContent,
        #form {
          box-sizing: border-box;
          min-width: 0;
          width: 100%;
        }

        #form {
          display: flex;
          flex-direction: column;
          gap: var(--repo-card-gap);
        }

        /*
         * Configuration cards.
         *
         * Each configuration section remains permanently expanded.
         */
        .repoCard {
          background-color: var(--repo-card-surface);
          border: 1px solid var(--repo-card-border);
          border-radius: 12px;
          box-sizing: border-box;

          box-shadow: 0 1px 2px
            color-mix(in srgb, var(--primary-text-color) 6%, transparent);

          min-width: 0;
          padding: var(--repo-card-padding);
        }

        .repoCard fieldset {
          border: none;
          box-sizing: border-box;
          margin: 0;
          min-width: 0;
          padding: 0;
        }

        /*
         * Download commands.
         */
        #downloadContent {
          margin-bottom: var(--repo-card-gap);
        }

        #downloadCommands {
          display: block;
          min-width: 0;
          width: 100%;
        }

        /*
         * Shared card headings.
         */
        .cardHeader {
          align-items: flex-start;
          display: flex;
          gap: 16px;
          margin-bottom: 24px;
          min-width: 0;
        }

        .cardIcon {
          align-items: center;
          background-color: var(--repo-highlight);
          border-radius: 10px;
          color: var(--repo-accent);
          display: flex;
          flex: 0 0 44px;
          height: 44px;
          justify-content: center;
          width: 44px;
        }

        .cardIcon gr-icon {
          --gr-icon-size: 24px;

          color: inherit;
        }

        .cardHeading {
          flex: 1 1 auto;
          min-width: 0;
        }

        .cardHeading h2 {
          color: var(--primary-text-color);
          font-size: 20px;
          font-weight: 700;
          line-height: 28px;
          margin: 0;
          overflow-wrap: anywhere;
        }

        .cardHeading p {
          color: var(--deemphasized-text-color);
          font-size: 14px;
          line-height: 20px;
          margin: 2px 0 0;
        }

        /*
         * Section-level unsaved-change indicator.
         */
        .dirtyMarker {
          color: var(--repo-accent);
          font-weight: 700;
          margin-inline-start: 4px;
        }

        /*
         * Repository information.
         */
        .informationFields {
          align-items: center;
          display: grid;
          gap: 20px var(--repo-field-gap);
          grid-template-columns:
            minmax(0, 38%)
            minmax(0, 1fr);
          padding: 0 12px;
        }

        .informationFields > * {
          min-width: 0;
        }

        .informationFields > .descriptionLabel {
          align-self: start;
          padding-block-start: 12px;
        }

        .informationFields h3 {
          color: var(--primary-text-color);
          font-size: 14px;
          font-weight: 600;
          line-height: 20px;
          margin: 0;
        }

        /*
         * Explanatory text for individual settings.
         */
        .settingHelp {
          color: var(--deemphasized-text-color);
          display: block;
          font-size: 13px;
          font-weight: var(--font-weight-normal, 400);
          line-height: 19px;
          margin-top: 2px;
          overflow-wrap: anywhere;
        }

        /*
         * Repository description.
         */
        #descriptionInput {
          --gr-autogrow-textarea-padding: 12px 14px;
          --gr-autogrow-textarea-border-width: 1px;
          --gr-textarea-border-color: var(--repo-control-border);
          --view-background-color: var(--repo-card-surface);

          appearance: none;
          background-color: var(--repo-card-surface);
          border: 1px solid var(--repo-control-border);
          border-radius: 10px;
          box-sizing: border-box;
          display: block;
          font-size: 14px;
          line-height: 20px;
          width: 100%;
        }

        #descriptionInput:not([disabled]):hover {
          border-color: var(--deemphasized-text-color);
        }

        #descriptionInput:not([disabled]):focus-within {
          border-color: var(--repo-accent);
          outline: 1px solid var(--repo-accent);
          outline-offset: 0;
        }

        #descriptionInput[disabled] {
          border-color: var(--repo-card-border);
          background-color: var(
            --gr-autogrow-textarea-disabled-color,
            var(--background-color-secondary, var(--repo-card-surface))
          );
        }

        /*
         * Ref storage.
         */
        .refStorageFields section {
          align-items: center;
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          margin: 0;
          min-height: 40px;
        }

        .refStorageFields .title,
        .refStorageFields .value {
          color: var(--primary-text-color);
          font-size: 14px;
          margin: 0;
          padding: 0;
          width: auto;
        }

        .refStorageFields .title {
          color: var(--deemphasized-text-color);
        }

        #convertRefStorageBtn {
          --gr-button-padding: 8px 12px;

          margin: 0;
        }

        /*
         * Repository options and contributor agreements.
         */
        .repoCard fieldset .settingRow {
          align-items: center;
          border-top: 1px solid var(--repo-card-border);
          box-sizing: border-box;
          display: grid;
          gap: var(--repo-field-gap);
          grid-template-columns:
            minmax(0, 1fr)
            var(--repo-control-column);
          margin: 0;
          min-height: 64px;
          min-width: 0;
          padding: 12px;
        }

        /*
         * Highlight an individual setting while editing it,
         * or when its configured value has changed.
         */
        .settingRow.edited,
        .settingRow:focus-within {
          background-color: var(--repo-highlight);
          border-radius: 6px;
        }

        /*
         * Preserve server-dependent visibility of options such
         * as signed push support.
         */
        .repoCard fieldset .settingRow.repositorySettings:not(.showConfig) {
          display: none;
        }

        .repoCard .settingRow .title {
          color: var(--primary-text-color);
          display: block;
          font-size: 14px;
          font-weight: 600;
          line-height: 20px;
          margin: 0;
          min-width: 0;
          overflow-wrap: anywhere;
          padding: 0;
          width: auto;
        }

        .repoCard .settingRow .value {
          display: flex;
          flex-direction: column;
          gap: 4px;
          margin: 0;
          min-width: 0;
          width: 100%;
        }

        /*
         * Material Web form controls.
         */
        .repoCard :is(md-outlined-select, md-outlined-text-field) {
          --md-outlined-field-top-space: 8px;
          --md-outlined-field-bottom-space: 8px;
          --md-outlined-field-leading-space: 12px;

          --md-outlined-select-text-field-container-shape: 6px;
          --md-outlined-text-field-container-shape: 6px;

          --md-outlined-select-text-field-outline-color: var(--border-color);

          --md-outlined-text-field-outline-color: var(--border-color);

          background-color: var(--repo-card-surface);
          border-radius: 6px;
          box-sizing: border-box;
          max-width: 100%;
          min-width: 0;
          width: 100%;
        }

        /*
         * Repository setting controls. Use Material tokens for the
         * interaction states instead of drawing a second border.
         */
        .repoCard .settingRow md-outlined-select {
          --md-outlined-select-text-field-container-shape: 10px;
          --md-outlined-select-text-field-outline-color: var(
            --repo-control-border
          );
          --md-outlined-select-text-field-hover-outline-color: var(
            --deemphasized-text-color
          );
          --md-outlined-select-text-field-focus-outline-color: var(
            --repo-accent
          );
          --md-outlined-select-text-field-focus-outline-width: 2px;
          --md-outlined-select-text-field-input-text-color: var(
            --primary-text-color
          );
          --md-outlined-select-text-field-hover-input-text-color: var(
            --primary-text-color
          );
          --md-outlined-select-text-field-focus-input-text-color: var(
            --primary-text-color
          );
          --md-outlined-select-text-field-input-text-font: var(--font-family);
          --md-outlined-select-text-field-input-text-size: 14px;
          --md-outlined-select-text-field-input-text-line-height: 20px;
          --md-outlined-select-text-field-input-text-weight: var(
            --font-weight-medium,
            500
          );
          --md-outlined-select-text-field-trailing-icon-size: 20px;
          --md-outlined-select-text-field-trailing-icon-color: var(
            --deemphasized-text-color
          );
          --md-outlined-select-text-field-hover-trailing-icon-color: var(
            --primary-text-color
          );
          --md-outlined-select-text-field-focus-trailing-icon-color: var(
            --repo-accent
          );
          --md-outlined-field-top-space: 12px;
          --md-outlined-field-bottom-space: 12px;
          --md-outlined-field-leading-space: 14px;
          --md-outlined-field-content-space: 8px;
          --md-outlined-field-with-trailing-content-trailing-space: 12px;
          --md-sys-color-primary: var(--repo-accent);
          --md-sys-color-on-surface: var(--primary-text-color);
          --md-sys-color-on-surface-variant: var(--deemphasized-text-color);
          --md-sys-color-surface: var(--repo-card-surface);
          --md-sys-color-surface-container: var(--repo-card-surface);
          --md-sys-color-secondary-container: var(--repo-highlight);
          --md-sys-color-on-secondary-container: var(--primary-text-color);

          background-color: var(--repo-card-surface);
          border-radius: 10px;
          min-height: 44px;
        }

        /* Shade enabled dropdowns so they are distinct from text fields. */
        .repoCard .settingRow md-outlined-select:not([disabled]) {
          --select-background-color: var(--repo-select-surface);
          --md-outlined-select-text-field-outline-color: var(
            --repo-card-border
          );

          background-color: var(--repo-select-surface);
        }

        .repoCard .settingRow md-outlined-text-field {
          --md-outlined-text-field-container-shape: 10px;
          --md-outlined-text-field-outline-color: var(--repo-control-border);
          --md-outlined-text-field-hover-outline-color: var(
            --deemphasized-text-color
          );
          --md-outlined-text-field-focus-outline-color: var(--repo-accent);
          --md-outlined-text-field-focus-outline-width: 2px;
          --md-outlined-text-field-input-text-color: var(--primary-text-color);
          --md-outlined-text-field-input-text-font: var(--font-family);
          --md-outlined-text-field-input-text-size: 14px;
          --md-outlined-text-field-input-text-line-height: 20px;
          --md-outlined-text-field-input-text-weight: var(
            --font-weight-medium,
            500
          );
          --md-outlined-field-top-space: 12px;
          --md-outlined-field-bottom-space: 12px;
          --md-outlined-field-leading-space: 14px;
          --md-outlined-field-trailing-space: 14px;

          background-color: var(--repo-card-surface);
          border-radius: 10px;
          box-shadow: none;
          min-height: 44px;
        }

        .repoCard .settingRow md-outlined-text-field[disabled] {
          background-color: var(
            --background-color-secondary,
            var(--repo-card-surface)
          );
        }

        /* Match the elevation of the enabled repository form controls. */
        .repoCard .settingRow md-outlined-select:not([disabled]),
        #descriptionInput:not([disabled]) {
          box-shadow: 0 1px 2px rgb(0 0 0 / 12%), 0 2px 4px rgb(0 0 0 / 6%);
        }

        .repoCard .settingRow md-outlined-select:not([disabled]):hover,
        #descriptionInput:not([disabled]):hover {
          box-shadow: 0 1px 2px rgb(0 0 0 / 14%), 0 3px 6px rgb(0 0 0 / 8%);
        }

        .repoCard .settingRow md-outlined-select:not([disabled]):focus-within,
        #descriptionInput:not([disabled]):focus-within {
          box-shadow: none;
        }

        .repoCard .settingRow md-outlined-select::part(menu) {
          --md-menu-container-color: var(--repo-card-surface);
          --md-menu-container-shape: 10px;
        }

        .repoCard .settingRow md-select-option {
          --md-menu-item-label-text-color: var(--primary-text-color);
          --md-menu-item-label-text-font: var(--font-family);
          --md-menu-item-label-text-size: 14px;
          --md-menu-item-label-text-line-height: 20px;
          --md-menu-item-one-line-container-height: 44px;
        }

        /*
         * Plugin configuration.
         */
        .pluginConfig {
          display: flex;
          flex-direction: column;
          gap: var(--repo-card-gap);
          min-width: 0;
        }

        gr-repo-plugin-config {
          display: block;
          min-width: 0;
        }

        /*
         * Save actions.
         *
         * These appear at the bottom of the configuration page,
         * after all repository and plugin settings.
         */
        .saveActions {
          align-items: center;
          border-top: 1px solid var(--repo-card-border);
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          justify-content: flex-end;
          padding: 16px 0 24px;
        }

        .saveStatus {
          color: var(--deemphasized-text-color);
          flex: 1 1 200px;
          font-size: 13px;
          line-height: 20px;
        }

        .saveButtons {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          justify-content: flex-end;
        }

        .saveButtons gr-button {
          --gr-button-padding: 10px 16px;
        }

        .saveButtons #discardBtn {
          --button-background-color: transparent;
        }

        /*
         * Ref storage conversion dialog.
         */
        .warning {
          color: var(--warning-foreground);
        }

        .warning gr-icon {
          color: var(--warning-icon-color);
          margin-inline-end: var(--spacing-s);
          vertical-align: bottom;
        }

        /*
         * Pin a stable width so toggling the backup option does
         * not resize the dialog.
         */
        #convertRefStorageModal gr-dialog {
          width: calc(min(36em, 90vw));
        }

        #keepBackupOption {
          align-items: center;
          display: flex;
          gap: var(--spacing-s);
        }

        #keepBackupOption label {
          cursor: pointer;
        }

        /*
         * Mobile layout.
         *
         * Labels and explanatory text appear above the controls,
         * rather than squeezing everything into two columns.
         */
        @media only screen and (max-width: 53em) {
          :host {
            --repo-card-padding: 16px;
            --repo-card-gap: 14px;
          }

          .repoCard {
            border-radius: 10px;
          }

          .cardHeader {
            gap: 12px;
            margin-bottom: 16px;
          }

          .cardIcon {
            flex-basis: 40px;
            height: 40px;
            width: 40px;
          }

          .cardHeading h2 {
            font-size: 18px;
            line-height: 24px;
          }

          .informationFields {
            align-items: start;
            gap: 8px;
            grid-template-columns: minmax(0, 1fr);
            padding: 0;
          }

          .informationFields > .descriptionLabel {
            padding-block-start: 0;
          }

          .informationFields > fieldset:not(:last-child) {
            margin-bottom: 12px;
          }

          .refStorageFields section {
            gap: 8px;
          }

          #convertRefStorageBtn {
            margin-inline-start: auto;
          }

          .repoCard fieldset .settingRow {
            align-items: stretch;
            gap: 8px;
            grid-template-columns: minmax(0, 1fr);
            min-height: 0;
            padding: 16px 0;
          }

          .repoCard fieldset .settingRow.edited,
          .repoCard fieldset .settingRow:focus-within {
            box-shadow: 0 0 0 6px var(--repo-highlight);
          }

          .repoCard :is(md-outlined-select, md-outlined-text-field) {
            --md-outlined-field-top-space: 12px;
            --md-outlined-field-bottom-space: 12px;

            min-height: 44px;
          }

          .saveActions {
            align-items: stretch;
            flex-direction: column;
            gap: 10px;
          }

          .saveStatus {
            flex: 0 1 auto;
          }

          .saveButtons {
            justify-content: flex-end;
          }

          .saveButtons gr-button {
            --gr-button-padding: 12px 12px;
          }
        }
      `,
    ];
  }

  override render() {
    const changed = this.hasConfigChanged();
    const browseUrl = getSafeAdminWebLinkUrl(this.getWebLink()?.url);

    return html`
      <div class="main gr-form-styles read-only">
        <div class="info">
          <h1 id="Title" class="heading-1">${this.repo}</h1>

          <hr />

          <div>
            <a href=${browseUrl ?? ''}>
              <gr-button link ?disabled=${!browseUrl}> Browse </gr-button>
            </a>

            <a href=${this.computeChangesUrl(this.repo)}>
              <gr-button link>View Changes</gr-button>
            </a>
          </div>
        </div>

        ${this.loading || !this.repoConfig
          ? html`<div id="loading">Loading...</div>`
          : html`
              <div id="loadedContent">
                ${this.renderDownloadCommands()}

                <div id="form">
                  ${this.renderRepositoryInformation(changed)}
                  ${this.renderRepoOptions()} ${this.renderPluginConfig()}

                  <gr-endpoint-decorator name="repo-config">
                    <gr-endpoint-param
                      name="repoName"
                      .value=${this.repo}
                    ></gr-endpoint-param>

                    <gr-endpoint-param
                      name="readOnly"
                      .value=${this.readOnly}
                    ></gr-endpoint-param>
                  </gr-endpoint-decorator>

                  ${this.renderSaveActions(changed)}
                </div>
              </div>
            `}
      </div>
    `;
  }

  /**
   * Render a consistent heading for a configuration card.
   *
   * The asterisk is displayed only when that particular
   * configuration section contains unsaved changes.
   */
  private renderCardHeader(
    id: string,
    title: string,
    icon: string,
    description: string,
    edited = false
  ) {
    return html`
      <header class="cardHeader">
        <span class="cardIcon" aria-hidden="true">
          <gr-icon icon=${icon}></gr-icon>
        </span>

        <div class="cardHeading">
          <h2
            id=${id}
            class=${classMap({
              'heading-2': true,
              edited,
            })}
          >
            ${title}${edited
              ? html`
                  <span
                    class="dirtyMarker"
                    role="img"
                    aria-label="Unsaved changes"
                    title="Unsaved changes"
                    >*</span
                  >
                `
              : nothing}
          </h2>

          ${description ? html`<p>${description}</p>` : nothing}
        </div>
      </header>
    `;
  }

  private renderDownloadCommands() {
    if (!this.schemes.length) return nothing;

    return html`
      <div
        class="repoCard"
        id="downloadContent"
        role="region"
        aria-labelledby="download"
      >
        ${this.renderCardHeader(
          'download',
          'Download',
          'download',
          'Clone this repository using your preferred protocol.'
        )}

        <fieldset>
          <gr-download-commands
            id="downloadCommands"
            .commands=${this.computeCommands()}
            .schemes=${this.schemes}
            .selectedScheme=${this.selectedScheme}
            .description=${this.computeDescription()}
            @selected-scheme-changed=${(e: BindValueChangeEvent) => {
              if (this.loading) return;

              this.selectedScheme = e.detail.value;
            }}
          ></gr-download-commands>
        </fieldset>
      </div>
    `;
  }

  private renderRepositoryInformation(configChanged: boolean) {
    return html`
      <div
        class="repoCard"
        id="repositoryInformation"
        role="region"
        aria-labelledby="configurations"
      >
        ${this.renderCardHeader(
          'configurations',
          'Repository information',
          'info',
          'Basic information about this repository.',
          this.descriptionChanged()
        )}

        <div class="informationFields">
          ${this.renderDescription()} ${this.renderRefStorage(configChanged)}
        </div>
      </div>
    `;
  }

  private renderDescription() {
    assertIsDefined(this.repoConfig, 'repoConfig');

    return html`
      <div class="descriptionLabel">
        <h3 id="Description" class="heading-3">Description</h3>

        <span class="settingHelp">
          A short description for this repository.
        </span>
      </div>

      <fieldset>
        <gr-autogrow-textarea
          id="descriptionInput"
          class="description"
          aria-label="Repository description"
          autocomplete="on"
          placeholder="Describe what this repository is used for…"
          .rows=${4}
          .maxRows=${10}
          .value=${this.repoConfig.description ?? ''}
          ?disabled=${this.readOnly}
          @input=${this.handleDescriptionInput}
        ></gr-autogrow-textarea>
      </fieldset>
    `;
  }

  private renderRefStorage(configChanged: boolean) {
    return html`
      <div>
        <h3 id="RefStorage" class="heading-3">Ref Storage</h3>

        <span class="settingHelp">
          Storage format for repository references.
        </span>
      </div>

      <fieldset class="refStorageFields">
        <section>
          <span class="title">Format</span>

          <span class="value" id="refStorageFormat">
            ${this.currentRefStorageLabel}
          </span>

          ${when(
            this.showConvertRefStorage,
            () => html`
              <gr-button
                id="convertRefStorageBtn"
                ?disabled=${this.readOnly || configChanged || this.isConverting}
                title=${configChanged
                  ? 'Save or discard configuration edits before converting'
                  : nothing}
                @click=${() => {
                  // Reset on open as well as on @close.
                  this.keepBackup = false;
                  this.convertRefStorageModal?.showModal();
                }}
              >
                Convert to ${this.convertTargetLabel}
              </gr-button>
            `
          )}
        </section>
      </fieldset>

      ${when(
        this.showConvertRefStorage,
        () => html`
          <dialog
            id="convertRefStorageModal"
            tabindex="-1"
            @close=${() => {
              this.keepBackup = false;
            }}
          >
            <gr-dialog
              confirm-label="Convert"
              @confirm=${this.handleConvertRefStorageConfirm}
              @cancel=${() => this.convertRefStorageModal?.close()}
            >
              <div class="header" slot="header">
                Convert to ${this.convertTargetLabel}
              </div>

              <div class="main" slot="main">
                <p>
                  Convert ${this.repo} to the ${this.convertTargetLabel} ref
                  storage backend?
                </p>

                <section id="keepBackupOption">
                  <md-checkbox
                    id="keepBackupCheckbox"
                    ?checked=${this.keepBackup}
                    @change=${(e: Event) => {
                      this.keepBackup = (e.target as MdCheckbox).checked;
                    }}
                  ></md-checkbox>

                  <label for="keepBackupCheckbox">
                    Keep a backup of the previous ref storage
                  </label>
                </section>

                ${this.renderConvertBackupNote()}
              </div>
            </gr-dialog>
          </dialog>
        `
      )}
    `;
  }

  /**
   * Repository options and contributor agreements are rendered
   * as separate, permanently expanded configuration cards.
   */
  private renderRepoOptions() {
    return html`
      <div class="repoCard" role="region" aria-labelledby="Options">
        ${this.renderCardHeader(
          'Options',
          'Repository options',
          'settings',
          'Settings that control the behaviour of this repository.',
          this.repositoryOptionsChanged()
        )}

        <fieldset id="options">
          ${this.renderState()} ${this.renderSubmitType()}
          ${this.renderContentMerges()} ${this.renderNewChange()}
          ${this.renderChangeId()} ${this.renderEnableSignedPush()}
          ${this.renderRequireSignedPush()} ${this.renderRejectImplicitMerges()}
          ${this.renderUnRegisteredCc()} ${this.renderPrivateByDefault()}
          ${this.renderWorkInProgressByDefault()}
          ${this.renderMaxGitObjectSize()}
          ${this.renderMatchAuthoredDateWithCommitterDate()}
          ${this.renderRejectEmptyCommit()}
        </fieldset>
      </div>

      <div
        class="repoCard"
        role="region"
        aria-labelledby="ContributorAgreements"
      >
        ${this.renderCardHeader(
          'ContributorAgreements',
          'Contributor agreements',
          'description',
          'Settings for contributor agreements and commit sign-offs.',
          this.contributorAgreementsChanged()
        )}

        <fieldset id="agreements">
          ${this.renderContributorAgreement()} ${this.renderUseSignedOffBy()}
        </fieldset>
      </div>
    `;
  }

  private renderState() {
    return html`
      <section
        class="settingRow ${this.settingChanged('state') ? 'edited' : ''}"
      >
        <span class="title">
          State

          <span class="settingHelp">
            Controls the availability of this repository.
          </span>
        </span>

        <span class="value">
          <md-outlined-select
            id="stateSelect"
            aria-label="State"
            value=${this.repoConfig?.state ?? ''}
            ?disabled=${this.readOnly}
            @change=${this.handleStateSelectChange}
          >
            ${this.states.map(
              item => html`
                <md-select-option value=${item.value}>
                  <div slot="headline">${item.label}</div>
                </md-select-option>
              `
            )}
          </md-outlined-select>
        </span>
      </section>
    `;
  }

  private renderSubmitType() {
    return html`
      <section
        class="settingRow ${this.settingChanged('submit_type') ? 'edited' : ''}"
      >
        <span class="title">
          Submit type

          <span class="settingHelp">
            How changes are integrated into the target branch.
          </span>
        </span>

        <span class="value">
          <md-outlined-select
            id="submitTypeSelect"
            aria-label="Submit type"
            value=${this.repoConfig?.submit_type ?? ''}
            ?disabled=${this.readOnly}
            @change=${this.handleSubmitTypeSelectChange}
          >
            ${this.formatSubmitTypeSelect(this.repoConfig).map(
              item => html`
                <md-select-option value=${item.value}>
                  <div slot="headline">${item.label}</div>
                </md-select-option>
              `
            )}
          </md-outlined-select>
        </span>
      </section>
    `;
  }

  private renderContentMerges() {
    return html`
      <section
        class="settingRow ${this.settingChanged('use_content_merge')
          ? 'edited'
          : ''}"
      >
        <span class="title">
          Allow content merges

          <span class="settingHelp">
            Allow content merges when submitting changes.
          </span>
        </span>

        <span class="value">
          <md-outlined-select
            id="contentMergeSelect"
            aria-label="Allow content merges"
            value=${this.repoConfig?.use_content_merge?.configured_value ?? ''}
            ?disabled=${this.readOnly}
            @change=${this.handleContentMergeSelectChange}
          >
            ${this.formatBooleanSelect(this.repoConfig?.use_content_merge).map(
              item => html`
                <md-select-option value=${item.value}>
                  <div slot="headline">${item.label}</div>
                </md-select-option>
              `
            )}
          </md-outlined-select>
        </span>
      </section>
    `;
  }

  private renderNewChange() {
    return html`
      <section
        class="settingRow ${this.settingChanged(
          'create_new_change_for_all_not_in_target'
        )
          ? 'edited'
          : ''}"
      >
        <span class="title">
          Create a new change for every commit not in the target branch

          <span class="settingHelp">
            Automatically create a change for commits not in the target branch.
          </span>
        </span>

        <span class="value">
          <md-outlined-select
            id="newChangeSelect"
            aria-label="Create a new change for every commit not in the target branch"
            value=${this.repoConfig?.create_new_change_for_all_not_in_target
              ?.configured_value ?? ''}
            ?disabled=${this.readOnly}
            @change=${this.handleNewChangeSelectChange}
          >
            ${this.formatBooleanSelect(
              this.repoConfig?.create_new_change_for_all_not_in_target
            ).map(
              item => html`
                <md-select-option value=${item.value}>
                  <div slot="headline">${item.label}</div>
                </md-select-option>
              `
            )}
          </md-outlined-select>
        </span>
      </section>
    `;
  }

  private renderChangeId() {
    return html`
      <section
        class="settingRow ${this.settingChanged('require_change_id')
          ? 'edited'
          : ''}"
      >
        <span class="title">
          Require Change-Id in commit message

          <span class="settingHelp">
            Require a Change-Id footer in commit messages.
          </span>
        </span>

        <span class="value">
          <md-outlined-select
            id="requireChangeIdSelect"
            aria-label="Require Change-Id in commit message"
            value=${this.repoConfig?.require_change_id?.configured_value ?? ''}
            ?disabled=${this.readOnly}
            @change=${this.handleRequireChangeIdSelectChange}
          >
            ${this.formatBooleanSelect(this.repoConfig?.require_change_id).map(
              item => html`
                <md-select-option value=${item.value}>
                  <div slot="headline">${item.label}</div>
                </md-select-option>
              `
            )}
          </md-outlined-select>
        </span>
      </section>
    `;
  }

  private renderEnableSignedPush() {
    return html`
      <section
        id="enableSignedPushSettings"
        class="settingRow
          ${this.settingChanged('enable_signed_push') ? 'edited' : ''}
          repositorySettings
          ${this.repoConfig?.enable_signed_push ? 'showConfig' : ''}"
      >
        <span class="title">
          Enable signed push

          <span class="settingHelp"> Enable support for signed pushes. </span>
        </span>

        <span class="value">
          <md-outlined-select
            id="enableSignedPush"
            aria-label="Enable signed push"
            value=${this.repoConfig?.enable_signed_push?.configured_value ?? ''}
            ?disabled=${this.readOnly}
            @change=${this.handleEnableSignedPushChange}
          >
            ${this.formatBooleanSelect(this.repoConfig?.enable_signed_push).map(
              item => html`
                <md-select-option value=${item.value}>
                  <div slot="headline">${item.label}</div>
                </md-select-option>
              `
            )}
          </md-outlined-select>
        </span>
      </section>
    `;
  }

  private renderRequireSignedPush() {
    return html`
      <section
        id="requireSignedPushSettings"
        class="settingRow
          ${this.settingChanged('require_signed_push') ? 'edited' : ''}
          repositorySettings
          ${this.repoConfig?.require_signed_push ? 'showConfig' : ''}"
      >
        <span class="title">
          Require signed push

          <span class="settingHelp"> Reject pushes that are not signed. </span>
        </span>

        <span class="value">
          <md-outlined-select
            id="requireSignedPush"
            aria-label="Require signed push"
            value=${this.repoConfig?.require_signed_push?.configured_value ??
            ''}
            ?disabled=${this.readOnly}
            @change=${this.handleRequireSignedPushChange}
          >
            ${this.formatBooleanSelect(
              this.repoConfig?.require_signed_push
            ).map(
              item => html`
                <md-select-option value=${item.value}>
                  <div slot="headline">${item.label}</div>
                </md-select-option>
              `
            )}
          </md-outlined-select>
        </span>
      </section>
    `;
  }

  private renderRejectImplicitMerges() {
    return html`
      <section
        class="settingRow ${this.settingChanged('reject_implicit_merges')
          ? 'edited'
          : ''}"
      >
        <span class="title">
          Reject implicit merges when changes are uploaded or submitted

          <span class="settingHelp">
            Reject implicit merges when changes are uploaded or submitted.
          </span>
        </span>

        <span class="value">
          <md-outlined-select
            id="rejectImplicitMergesSelect"
            aria-label="Reject implicit merges when changes are uploaded or submitted"
            value=${this.repoConfig?.reject_implicit_merges?.configured_value ??
            ''}
            ?disabled=${this.readOnly}
            @change=${this.handleRejectImplicitMergeSelectChange}
          >
            ${this.formatBooleanSelect(
              this.repoConfig?.reject_implicit_merges
            ).map(
              item => html`
                <md-select-option value=${item.value}>
                  <div slot="headline">${item.label}</div>
                </md-select-option>
              `
            )}
          </md-outlined-select>
        </span>
      </section>
    `;
  }

  private renderUnRegisteredCc() {
    return html`
      <section
        class="settingRow ${this.settingChanged('enable_reviewer_by_email')
          ? 'edited'
          : ''}"
      >
        <span class="title">
          Enable adding unregistered users as reviewers and CCs on changes

          <span class="settingHelp">
            Allow reviewers and CCs to be added by email.
          </span>
        </span>

        <span class="value">
          <md-outlined-select
            id="unRegisteredCcSelect"
            aria-label="Enable adding unregistered users as reviewers and CCs on changes"
            value=${this.repoConfig?.enable_reviewer_by_email
              ?.configured_value ?? ''}
            ?disabled=${this.readOnly}
            @change=${this.handleUnRegisteredCcSelectChange}
          >
            ${this.formatBooleanSelect(
              this.repoConfig?.enable_reviewer_by_email
            ).map(
              item => html`
                <md-select-option value=${item.value}>
                  <div slot="headline">${item.label}</div>
                </md-select-option>
              `
            )}
          </md-outlined-select>
        </span>
      </section>
    `;
  }

  private renderPrivateByDefault() {
    return html`
      <section
        class="settingRow ${this.settingChanged('private_by_default')
          ? 'edited'
          : ''}"
      >
        <span class="title">
          Set all new changes private by default

          <span class="settingHelp">
            Make newly created changes private by default.
          </span>
        </span>

        <span class="value">
          <md-outlined-select
            id="setAllnewChangesPrivateByDefaultSelect"
            aria-label="Set all new changes private by default"
            value=${this.repoConfig?.private_by_default?.configured_value ?? ''}
            ?disabled=${this.readOnly}
            @change=${this.handleSetAllNewChangesPrivateByDefaultSelectChange}
          >
            ${this.formatBooleanSelect(this.repoConfig?.private_by_default).map(
              item => html`
                <md-select-option value=${item.value}>
                  <div slot="headline">${item.label}</div>
                </md-select-option>
              `
            )}
          </md-outlined-select>
        </span>
      </section>
    `;
  }

  private renderWorkInProgressByDefault() {
    return html`
      <section
        class="settingRow ${this.settingChanged('work_in_progress_by_default')
          ? 'edited'
          : ''}"
      >
        <span class="title">
          Set new changes to "work in progress" by default

          <span class="settingHelp">
            Mark newly created changes as work in progress.
          </span>
        </span>

        <span class="value">
          <md-outlined-select
            id="setAllNewChangesWorkInProgressByDefaultSelect"
            aria-label='Set new changes to "work in progress" by default'
            value=${this.repoConfig?.work_in_progress_by_default
              ?.configured_value ?? ''}
            ?disabled=${this.readOnly}
            @change=${this
              .handleSetAllNewChangesWorkInProgressByDefaultSelectChange}
          >
            ${this.formatBooleanSelect(
              this.repoConfig?.work_in_progress_by_default
            ).map(
              item => html`
                <md-select-option value=${item.value}>
                  <div slot="headline">${item.label}</div>
                </md-select-option>
              `
            )}
          </md-outlined-select>
        </span>
      </section>
    `;
  }

  /** Validate the configured value without restricting normal typing. */
  private maxGitObjectSizeError(): string {
    const value =
      this.repoConfig?.max_object_size_limit?.configured_value?.trim() ?? '';
    if (!value) return '';

    const match = /^(\d+)(?:[ \t]*([kmg]))?$/i.exec(value);
    if (!match) {
      return 'Enter a whole number in bytes, optionally followed by k, m or g.';
    }

    // JGit uses binary units and stores the byte count as a Java long.
    const multiplier = BigInt(
      {k: 1024, m: 1024 ** 2, g: 1024 ** 3}[
        match[2]?.toLowerCase() as 'k' | 'm' | 'g'
      ] ?? 1
    );
    if (BigInt(match[1]) > BigInt('9223372036854775807') / multiplier) {
      return 'The size limit is too large.';
    }
    return '';
  }

  /** Convert raw byte counts and Git size suffixes to exact byte counts. */
  private formatObjectSizeInBytes(value: string | number | undefined): string {
    const match = /^(\d+)(?:[ \t]*([kmg]))?$/i.exec(String(value ?? '').trim());
    if (!match) return '';

    const unit = match[2]?.toLowerCase();
    const multiplier =
      unit === 'k'
        ? 1024
        : unit === 'm'
        ? 1024 ** 2
        : unit === 'g'
        ? 1024 ** 3
        : 1;
    const bytes = BigInt(match[1]) * BigInt(multiplier);
    if (bytes === BigInt(0)) return 'No limit';
    return `${bytes.toLocaleString()} ${
      bytes === BigInt(1) ? 'byte' : 'bytes'
    }`;
  }

  private renderMaxGitObjectSize() {
    const error = this.maxGitObjectSizeError();
    const limit = this.repoConfig?.max_object_size_limit;
    const effective = this.formatObjectSizeInBytes(limit?.value);
    const changed = this.settingChanged('max_object_size_limit');
    const configured = this.formatObjectSizeInBytes(limit?.configured_value);
    // Show a single live preview while editing. Only Gerrit can determine
    // the actual effective limit, including global and inherited limits.
    let effectiveText = effective;
    if (changed || !effective) {
      if (error || !configured) {
        effectiveText = '';
      } else if (changed && configured === 'No limit') {
        effectiveText = 'Determined after saving';
      } else {
        effectiveText = configured;
      }
    }
    return html`
      <section class="settingRow ${changed ? 'edited' : ''}">
        <span class="title">
          Maximum Git object size limit

          <span class="settingHelp">
            Maximum permitted size of a Git object. Supports bytes and the
            suffixes k, m and g.
          </span>
        </span>

        <span class="value">
          <md-outlined-text-field
            id="maxGitObjSizeInput"
            aria-label="Maximum Git object size limit"
            placeholder="Enter size limit…"
            class="showBlueFocusBorder"
            type="text"
            ?disabled=${this.readOnly}
            .value=${this.repoConfig?.max_object_size_limit?.configured_value ??
            ''}
            ?error=${!!error}
            .errorText=${error}
            @input=${this.handleMaxGitObjSizeInputChanged}
          ></md-outlined-text-field>

          ${effectiveText
            ? html`<span class="settingHelp">Effective: ${effectiveText}</span>`
            : nothing}
        </span>
      </section>
    `;
  }

  private renderMatchAuthoredDateWithCommitterDate() {
    return html`
      <section
        class="settingRow ${this.settingChanged(
          'match_author_to_committer_date'
        )
          ? 'edited'
          : ''}"
      >
        <span class="title">
          Match authored date with committer date upon submit

          <span class="settingHelp">
            Match the author date to the committer date on submit.
          </span>
        </span>

        <span class="value">
          <md-outlined-select
            id="matchAuthoredDateWithCommitterDateSelect"
            aria-label="Match authored date with committer date upon submit"
            value=${this.repoConfig?.match_author_to_committer_date
              ?.configured_value ?? ''}
            ?disabled=${this.readOnly}
            @change=${this.handleMatchAuthoredDateWithCommitterDateSelectChange}
          >
            ${this.formatBooleanSelect(
              this.repoConfig?.match_author_to_committer_date
            ).map(
              item => html`
                <md-select-option value=${item.value}>
                  <div slot="headline">${item.label}</div>
                </md-select-option>
              `
            )}
          </md-outlined-select>
        </span>
      </section>
    `;
  }

  private renderRejectEmptyCommit() {
    return html`
      <section
        class="settingRow ${this.settingChanged('reject_empty_commit')
          ? 'edited'
          : ''}"
      >
        <span class="title">
          Reject empty commit upon submit

          <span class="settingHelp">
            Prevent submission of empty commits.
          </span>
        </span>

        <span class="value">
          <md-outlined-select
            id="rejectEmptyCommitSelect"
            aria-label="Reject empty commit upon submit"
            value=${this.repoConfig?.reject_empty_commit?.configured_value ??
            ''}
            ?disabled=${this.readOnly}
            @change=${this.handleRejectEmptyCommitSelectChange}
          >
            ${this.formatBooleanSelect(
              this.repoConfig?.reject_empty_commit
            ).map(
              item => html`
                <md-select-option value=${item.value}>
                  <div slot="headline">${item.label}</div>
                </md-select-option>
              `
            )}
          </md-outlined-select>
        </span>
      </section>
    `;
  }

  private renderContributorAgreement() {
    return html`
      <section
        class="settingRow ${this.settingChanged('use_contributor_agreements')
          ? 'edited'
          : ''}"
      >
        <span class="title">
          Require a valid contributor agreement to upload

          <span class="settingHelp">
            Require a contributor agreement before uploading changes.
          </span>
        </span>

        <span class="value">
          <md-outlined-select
            id="contributorAgreementSelect"
            aria-label="Require a valid contributor agreement to upload"
            value=${this.repoConfig?.use_contributor_agreements
              ?.configured_value ?? ''}
            ?disabled=${this.readOnly}
            @change=${this.handleUseContributorAgreementsChange}
          >
            ${this.formatBooleanSelect(
              this.repoConfig?.use_contributor_agreements
            ).map(
              item => html`
                <md-select-option value=${item.value}>
                  <div slot="headline">${item.label}</div>
                </md-select-option>
              `
            )}
          </md-outlined-select>
        </span>
      </section>
    `;
  }

  private renderUseSignedOffBy() {
    return html`
      <section
        class="settingRow ${this.settingChanged('use_signed_off_by')
          ? 'edited'
          : ''}"
      >
        <span class="title">
          Require Signed-off-by in commit message

          <span class="settingHelp">
            Require a Signed-off-by footer in commit messages.
          </span>
        </span>

        <span class="value">
          <md-outlined-select
            id="useSignedOffBySelect"
            aria-label="Require Signed-off-by in commit message"
            value=${this.repoConfig?.use_signed_off_by?.configured_value ?? ''}
            ?disabled=${this.readOnly}
            @change=${this.handleUseSignedOffBySelectChange}
          >
            ${this.formatBooleanSelect(this.repoConfig?.use_signed_off_by).map(
              item => html`
                <md-select-option value=${item.value}>
                  <div slot="headline">${item.label}</div>
                </md-select-option>
              `
            )}
          </md-outlined-select>
        </span>
      </section>
    `;
  }

  /**
   * Render a separate card for each plugin.
   *
   * Plugin names and configuration options are obtained dynamically
   * from the repository configuration.
   */
  private renderPluginConfig() {
    const plugins = this.computePluginData();

    if (!plugins.length) return nothing;

    return html`
      <div
        class="pluginConfig"
        @plugin-config-changed=${this.handlePluginConfigChanged}
      >
        ${repeat(
          plugins,
          item => item.name,
          item => {
            const headingId = `plugin-${encodeURIComponent(item.name)}-title`;

            return html`
              <div class="repoCard" role="region" aria-labelledby=${headingId}>
                ${this.renderCardHeader(
                  headingId,
                  item.name,
                  'extension',
                  'Repository settings provided by this plugin.',
                  this.pluginChanged(item.name)
                )}

                <gr-repo-plugin-config
                  admin-card
                  .pluginData=${item}
                  ?disabled=${this.readOnly}
                ></gr-repo-plugin-config>
              </div>
            `;
          }
        )}
      </div>
    `;
  }

  /**
   * Render the save actions at the bottom of the page.
   *
   * Preserve the existing permissions for saving directly
   * or creating a configuration change for review.
   */
  private renderSaveActions(changed: boolean) {
    return html`
      <div
        class="saveActions"
        role="group"
        aria-label="Configuration actions"
        tabindex="-1"
      >
        <div class="saveStatus" role="status">
          ${changed
            ? html`
                <span class="dirtyMarker" aria-hidden="true">*</span>

                You have unsaved changes.
              `
            : nothing}
        </div>

        <div class="saveButtons">
          <gr-button
            id="discardBtn"
            flatten
            ?disabled=${this.readOnly || !changed || this.isConverting}
            @click=${this.handleDiscard}
          >
            Discard
          </gr-button>

          <gr-button
            id="saveReviewBtn"
            ?disabled=${this.readOnly ||
            !changed ||
            this.isConverting ||
            !!this.maxGitObjectSizeError()}
            @click=${this.handleSaveRepoConfigForReview}
          >
            Save For Review
          </gr-button>

          <gr-button
            id="saveBtn"
            primary
            ?disabled=${this.readOnly ||
            this.disableSaveWithoutReview ||
            !changed ||
            this.isConverting ||
            !!this.maxGitObjectSizeError()}
            @click=${this.handleSaveRepoConfig}
          >
            Save Changes
          </gr-button>
        </div>
      </div>
    `;
  }

  /**
   * Restore the original configuration.
   *
   * This also removes the section-level change indicators
   * because they are calculated from the configuration values.
   */
  private async handleDiscard() {
    if (!this.originalConfig || this.readOnly || this.isConverting) {
      return;
    }

    // Preserve the document and any scrollable ancestor, including
    // containers outside this component's shadow root.
    const scrollPositions = new Map<Element, {top: number; left: number}>();
    const rememberScroll = (element: Element) => {
      scrollPositions.set(element, {
        top: element.scrollTop,
        left: element.scrollLeft,
      });
    };
    const documentScroller = this.ownerDocument.scrollingElement;
    if (documentScroller) rememberScroll(documentScroller);

    const getComposedParent = (element: Element): Element | null => {
      const root = element.getRootNode();
      return (
        element.assignedSlot ??
        element.parentElement ??
        (root instanceof ShadowRoot ? root.host : null)
      );
    };
    if (this.scrollTop || this.scrollLeft) rememberScroll(this);
    for (
      let ancestor = getComposedParent(this);
      ancestor;
      ancestor = getComposedParent(ancestor)
    ) {
      if (ancestor.scrollTop || ancestor.scrollLeft) rememberScroll(ancestor);
    }

    // Discard disables the focused button. Keep focus on a stable element
    // without asking the browser to scroll it into view.
    if (this.shadowRoot?.activeElement?.id === 'discardBtn') {
      this.shadowRoot
        .querySelector<HTMLElement>('.saveActions')
        ?.focus({preventScroll: true});
    }

    const repo = this.repo;
    this.repoConfig = deepClone(this.originalConfig);
    await this.updateComplete;

    // Restore after the configuration and its child controls have rendered.
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
    if (!this.isConnected || this.repo !== repo) return;

    for (const [element, position] of scrollPositions) {
      if (!element.isConnected) continue;
      element.scrollTo({...position, behavior: 'instant'});
    }
  }

  override updated() {
    void this.applyPluginStyles();
  }

  /**
   * Apply the repository card presentation to plugin components.
   *
   * Plugins and array editors use separate shadow roots, so the
   * stylesheet must be adopted into each relevant root.
   *
   * No changes to gr-repo-plugin-config or
   * gr-plugin-config-array-editor are required.
   */
  private async applyPluginStyles() {
    const plugins = Array.from(
      this.shadowRoot?.querySelectorAll('gr-repo-plugin-config') ?? []
    );

    await Promise.all(plugins.map(plugin => plugin.updateComplete));

    if (!this.isConnected) return;

    const stylesheet = pluginCardStyles.styleSheet;

    if (!stylesheet) return;

    this.pluginStyleObserver.disconnect();

    const adopt = (root: ShadowRoot) => {
      if (!root.adoptedStyleSheets.includes(stylesheet)) {
        root.adoptedStyleSheets = [...root.adoptedStyleSheets, stylesheet];
      }
    };

    for (const plugin of plugins) {
      if (!plugin.isConnected || !plugin.shadowRoot) continue;

      const root = plugin.shadowRoot;

      adopt(root);

      this.pluginStyleObserver.observe(root, {
        childList: true,
        subtree: true,
      });

      const editors = Array.from(
        root.querySelectorAll('gr-plugin-config-array-editor')
      );

      await Promise.all(editors.map(editor => editor.updateComplete));

      if (!this.isConnected) return;

      for (const editor of editors) {
        if (editor.isConnected && editor.shadowRoot) {
          adopt(editor.shadowRoot);
        }
      }
    }
  }

  override willUpdate(changedProperties: PropertyValues) {
    if (changedProperties.has('repo')) {
      this.loadRepo();
    }

    if (changedProperties.has('schemesObj')) {
      this.computeSchemesAndDefault();
    }
  }

  // private but used in test
  computePluginData() {
    if (!this.repoConfig || !this.repoConfig.plugin_config) {
      return [];
    }

    const pluginConfig = this.repoConfig.plugin_config;

    return Object.keys(pluginConfig)
      .filter(name => Object.keys(pluginConfig[name] ?? {}).length > 0)
      .map(name => {
        return {
          name,
          config: pluginConfig[name],
        };
      });
  }

  // private but used in test
  async loadRepo() {
    if (!this.repo) return Promise.resolve();
    const repo = this.repo;

    this.repoConfig = undefined;
    this.originalConfig = undefined;
    this.loading = true;
    this.weblinks = [];
    this.schemesObj = undefined;
    this.readOnly = true;

    const promises = [];

    const errFn: ErrorCallback = response => {
      firePageError(response);
    };

    promises.push(
      this.restApiService.getRepo(repo).then(repoInfo => {
        if (this.repo !== repo) return;
        this.weblinks = repoInfo?.web_links ?? [];
      })
    );

    promises.push(
      this.restApiService.getLoggedIn().then(loggedIn => {
        if (loggedIn && this.repo === repo) {
          this.restApiService.getRepoAccess(repo).then(access => {
            if (!access || this.repo !== repo) {
              return;
            }

            // If the user is not an owner, is_owner is not a property.
            this.readOnly = !access[repo]?.is_owner;

            this.disableSaveWithoutReview =
              !!access[repo]?.require_change_for_config_update;
          });
        }
      })
    );

    const repoConfigHelper = async () => {
      const response = await this.restApiService.getProjectConfig(repo, errFn);

      if (!response || this.repo !== repo) return;
      const config = deepClone<ConfigInfo>(response);

      if (config.default_submit_type) {
        // The select is bound to submit_type, which needs to be
        // the configured submit type.
        //
        // When default_submit_type is present, the server reports
        // the effective submit type in submit_type.
        config.submit_type = config.default_submit_type.configured_value;
      }

      if (!config.state) {
        config.state = STATES.active.value;
      }

      // Normalize empty values so they can be compared correctly
      // against the values supplied by the form controls.
      if (config.description === undefined) {
        config.description = '';
      }

      if (config.max_object_size_limit.configured_value === undefined) {
        config.max_object_size_limit.configured_value = '';
      }

      this.repoConfig = config;

      this.originalConfig = deepClone<ConfigInfo>(config);

      this.loading = false;
    };

    promises.push(repoConfigHelper());

    const configHelper = async () => {
      const config = await this.restApiService.getConfig();

      if (!config) return;

      this.schemesObj = config.download.schemes;
    };

    promises.push(configHelper());

    await Promise.all(promises);
  }

  /**
   * Preserve all three inherited boolean values.
   *
   * The inherited effective value is displayed alongside
   * the Inherit option when supplied by the server.
   */
  // private but used in test
  formatBooleanSelect(item?: InheritedBooleanInfo) {
    if (!item) return [];

    let inheritLabel = 'Inherit';

    if (item.inherited_value !== undefined) {
      inheritLabel = `Inherit (${item.inherited_value})`;
    }

    return [
      {
        label: inheritLabel,
        value: 'INHERIT',
      },
      {
        label: 'True',
        value: 'TRUE',
      },
      {
        label: 'False',
        value: 'FALSE',
      },
    ];
  }

  private getWebLink() {
    return computeMainCodeBrowserWeblink(this.weblinks, this.serverConfig);
  }

  private formatSubmitTypeSelect(repoConfig?: ConfigInfo) {
    if (!repoConfig) return [];

    const allValues = Object.values(SUBMIT_TYPES);

    const type = repoConfig.default_submit_type;

    if (!type) {
      // Server is too old to report default_submit_type,
      // so assume INHERIT is not a valid value.
      return allValues;
    }

    let inheritLabel = 'Inherit';

    if (type.inherited_value) {
      inheritLabel = `Inherit (${type.inherited_value})`;

      for (const val of allValues) {
        if (val.value === type.inherited_value) {
          inheritLabel = `Inherit (${val.label})`;
          break;
        }
      }
    }

    return [
      {
        label: inheritLabel,
        value: 'INHERIT',
      },
      ...allValues,
    ];
  }

  // private but used in test
  formatRepoConfigForSave(repoConfig?: ConfigInfo): ConfigInput {
    if (!repoConfig) return {};

    const configInputObj: ConfigInput = {};

    for (const configKey of Object.keys(repoConfig)) {
      const key = configKey as keyof ConfigInfo;

      if (key === 'ref_storage') {
        // This is changed only through the dedicated
        // conversion endpoint.
        continue;
      }

      if (key === 'default_submit_type') {
        // default_submit_type is not in the input type.
        //
        // Its configured value was already copied into
        // submit_type when loading the repository.
        continue;
      }

      if (key === 'plugin_config') {
        configInputObj.plugin_config_values = repoConfig.plugin_config;
      } else if (typeof repoConfig[key] === 'object') {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const repoConfigObj: any = repoConfig[key];

        if (repoConfigObj.configured_value !== undefined) {
          configInputObj[key as keyof ConfigInput] =
            repoConfigObj.configured_value;
        }
      } else {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        configInputObj[key as keyof ConfigInput] = repoConfig[key] as any;
      }
    }

    return configInputObj;
  }

  /**
   * Save the current configuration.
   *
   * Take a snapshot of the submitted configuration so changes
   * made while the request is in progress are not incorrectly
   * marked as saved.
   */
  // private but used in test
  async handleSaveRepoConfig() {
    if (!this.repoConfig || !this.repo) {
      return Promise.reject(new Error('undefined repoConfig or repo'));
    }

    if (this.maxGitObjectSizeError()) return;

    const repo = this.repo;
    const sizeChanged = this.settingChanged('max_object_size_limit');
    const submitted = deepClone(this.repoConfig);

    const response = await this.restApiService.saveRepoConfig(
      repo,
      this.formatRepoConfigForSave(submitted)
    );

    if (response?.ok && this.repo === repo) {
      this.originalConfig = submitted;
      if (sizeChanged) {
        // The effective limit is calculated on the server and may be
        // lower than the configured value due to inheritance/global config.
        // Do not display the previous limit as if it were the new one.
        if (submitted.max_object_size_limit) {
          submitted.max_object_size_limit.value = undefined;
        }
        if (this.repoConfig?.max_object_size_limit) {
          this.repoConfig.max_object_size_limit.value = undefined;
        }
        this.requestUpdate();

        // Read back only this setting, without reloading the page or
        // overwriting any other configuration edits made during the save.
        const config = await this.restApiService
          .getProjectConfig(repo)
          .catch(() => undefined);
        if (this.repo === repo && this.originalConfig === submitted) {
          const effective = config?.max_object_size_limit?.value;
          if (submitted.max_object_size_limit) {
            submitted.max_object_size_limit.value = effective;
          }
          if (this.repoConfig?.max_object_size_limit) {
            this.repoConfig.max_object_size_limit.value = effective;
          }
          this.requestUpdate();
        }
      }
    }

    return;
  }

  async handleSaveRepoConfigForReview(e: Event) {
    if (!this.repoConfig || !this.repo) {
      return Promise.reject(new Error('undefined repoConfig or repo'));
    }

    if (this.maxGitObjectSizeError()) return;

    const button = e && (e.target as GrButton);

    if (button) {
      button.loading = true;
    }

    return this.restApiService
      .saveRepoConfigForReview(
        this.repo,
        this.formatRepoConfigForSave(this.repoConfig)
      )
      .then(change => {
        // Don't navigate on server error.
        if (change) {
          this.getNavigation().setUrl(createChangeUrl({change}));
        }
      })
      .finally(() => {
        if (button) {
          button.loading = false;
        }
      });
  }

  /*
   * Ref storage conversion.
   */

  // Conversion requires the global administrateServer capability.
  private get showConvertRefStorage() {
    return this.isAdmin && this.repoConfig?.ref_storage !== undefined;
  }

  private get convertTarget(): RefStorage {
    return this.repoConfig?.ref_storage === RefStorage.REFTABLE
      ? RefStorage.FILES
      : RefStorage.REFTABLE;
  }

  private refStorageLabel(storage?: RefStorage) {
    return storage === RefStorage.REFTABLE ? 'Reftable' : 'Files';
  }

  private get convertTargetLabel() {
    return this.refStorageLabel(this.convertTarget);
  }

  private get currentRefStorageLabel() {
    return this.refStorageLabel(this.repoConfig?.ref_storage);
  }

  private renderConvertBackupNote() {
    if (!this.keepBackup) {
      return html`
        <p>The previous ref storage is removed after conversion.</p>
      `;
    }

    // Only converting away from reftable is hazardous:
    // the old reftable/ directory is left in place and blocks
    // a later conversion back.
    //
    // The .old files from files->reftable conversion are harmless.
    if (this.convertTarget === RefStorage.FILES) {
      return html`
        <div class="warning">
          <gr-icon icon="warning"></gr-icon>

          The previous ${this.currentRefStorageLabel} ref storage is kept as a
          backup. A later conversion back to ${this.currentRefStorageLabel} will
          fail until the leftover reftable directory is removed manually.
        </div>
      `;
    }

    return html`
      <p>
        The previous ${this.currentRefStorageLabel} ref storage is kept as a
        backup. Remove it manually when no longer needed.
      </p>
    `;
  }

  async handleConvertRefStorageConfirm() {
    const repo = this.repo;
    const targetName = this.convertTargetLabel;
    const target = this.convertTarget;

    // Snapshot the backup choice before closing the dialog,
    // since closing it resets keepBackup.
    const backup = this.keepBackup;

    this.convertRefStorageModal?.close();

    if (!repo || !this.showConvertRefStorage || this.hasConfigChanged()) {
      return;
    }

    if (this.isConverting) return;

    this.isConverting = true;

    try {
      // convertRepoRefStorage reports failures itself.
      const response = await this.restApiService.convertRepoRefStorage(
        repo,
        target,
        backup
      );

      if (!response?.ok) return;

      fireAlert(this, `Converted ${repo} to ${targetName}`);

      await this.loadRepo();
    } finally {
      this.isConverting = false;
    }
  }

  /*
   * Section-specific configuration change tracking.
   */

  private descriptionChanged() {
    return (
      !!this.originalConfig &&
      !!this.repoConfig &&
      this.originalConfig.description !== this.repoConfig.description
    );
  }

  /**
   * Compare an individual repository configuration property.
   *
   * For inherited values, compare the configured value rather
   * than the effective inherited value.
   */
  private settingChanged(key: keyof ConfigInfo) {
    if (!this.originalConfig || !this.repoConfig) {
      return false;
    }

    const original = this.originalConfig[key];
    const current = this.repoConfig[key];

    if (
      original &&
      current &&
      typeof original === 'object' &&
      typeof current === 'object' &&
      'configured_value' in original &&
      'configured_value' in current
    ) {
      return original.configured_value !== current.configured_value;
    }

    return !deepEqual(original, current);
  }

  /**
   * Determine whether the Repository options card contains
   * unsaved changes.
   */
  private repositoryOptionsChanged() {
    return (
      [
        'state',
        'submit_type',
        'use_content_merge',
        'create_new_change_for_all_not_in_target',
        'require_change_id',
        'enable_signed_push',
        'require_signed_push',
        'reject_implicit_merges',
        'enable_reviewer_by_email',
        'private_by_default',
        'work_in_progress_by_default',
        'max_object_size_limit',
        'match_author_to_committer_date',
        'reject_empty_commit',
      ] as (keyof ConfigInfo)[]
    ).some(key => this.settingChanged(key));
  }

  /**
   * Determine whether the Contributor agreements card contains
   * unsaved changes.
   */
  private contributorAgreementsChanged() {
    return (
      this.settingChanged('use_contributor_agreements') ||
      this.settingChanged('use_signed_off_by')
    );
  }

  /**
   * Compare an individual plugin's configuration.
   *
   * Each plugin has its own independent unsaved-change indicator.
   */
  private pluginChanged(name: string) {
    if (!this.originalConfig || !this.repoConfig) {
      return false;
    }

    return !deepEqual(
      this.originalConfig.plugin_config?.[name] ?? {},
      this.repoConfig.plugin_config?.[name] ?? {}
    );
  }

  /**
   * Determine whether any repository configuration has changed.
   *
   * Restoring a field to its original value removes its edited
   * state automatically.
   */
  private hasConfigChanged() {
    if (!this.repoConfig || !this.originalConfig) {
      return false;
    }

    const pluginNames = new Set([
      ...Object.keys(this.originalConfig.plugin_config ?? {}),
      ...Object.keys(this.repoConfig.plugin_config ?? {}),
    ]);

    return (
      this.descriptionChanged() ||
      this.repositoryOptionsChanged() ||
      this.contributorAgreementsChanged() ||
      [...pluginNames].some(name => this.pluginChanged(name))
    );
  }

  /*
   * Download schemes and commands.
   */

  private computeSchemesAndDefault() {
    this.schemes = !this.schemesObj ? [] : Object.keys(this.schemesObj).sort();

    if (this.schemes.length > 0) {
      if (!this.selectedScheme || !this.schemes.includes(this.selectedScheme)) {
        this.selectedScheme = this.schemes.sort()[0];
      }
    }
  }

  private getSchemeInfo(): DownloadSchemeInfo | undefined {
    if (!this.schemesObj || !this.repo || !this.selectedScheme) {
      return undefined;
    }

    if (!hasOwnProperty(this.schemesObj, this.selectedScheme)) {
      return undefined;
    }

    return this.schemesObj[this.selectedScheme];
  }

  private computeDescription() {
    const schemeInfo = this.getSchemeInfo();

    return schemeInfo?.description;
  }

  private computeCommands(): Command[] {
    const schemeInfo = this.getSchemeInfo();

    if (!this.repo || !schemeInfo) return [];

    const commandObj = schemeInfo.clone_commands ?? {};

    const commands = [];

    for (const [title, command] of Object.entries(commandObj)) {
      commands.push({
        title,

        command: command
          .replace(/\${project}/gi, encodeURI(this.repo))
          .replace(
            /\${project-base-name}/gi,
            encodeURI(this.repo.substring(this.repo.lastIndexOf('/') + 1))
          ),
      });
    }

    return commands;
  }

  private computeChangesUrl(name?: RepoName) {
    if (!name) return '';

    return createSearchUrl({repo: name});
  }

  /*
   * Configuration change handlers.
   */

  // private but used in test
  handlePluginConfigChanged({
    detail: {name, config},
  }: {
    detail: {
      name: string;
      config: PluginParameterToConfigParameterInfoMap;
    };
  }) {
    if (this.repoConfig?.plugin_config) {
      this.repoConfig.plugin_config[name] = deepClone(config);

      this.requestUpdate();
    }
  }

  private handleDescriptionInput(e: InputEvent) {
    if (!this.repoConfig || this.loading) return;

    const value = (e.target as GrAutogrowTextarea).value ?? '';

    if (this.repoConfig.description === value) return;

    this.repoConfig = {
      ...this.repoConfig,
      description: value,
    };

    this.requestUpdate();
  }

  private handleStateSelectChange(e: Event) {
    if (!this.repoConfig || this.loading) return;

    const select = e.target as HTMLSelectElement;

    if (this.repoConfig.state === select.value) return;

    this.repoConfig = {
      ...this.repoConfig,
      state: select.value as RepoState,
    };

    this.requestUpdate();
  }

  private handleSubmitTypeSelectChange(e: Event) {
    if (!this.repoConfig || this.loading) return;

    const select = e.target as HTMLSelectElement;

    if (this.repoConfig.submit_type === select.value) return;

    this.repoConfig = {
      ...this.repoConfig,
      submit_type: select.value as SubmitType,
    };

    this.requestUpdate();
  }

  private handleContentMergeSelectChange(e: Event) {
    if (!this.repoConfig?.use_content_merge || this.loading) {
      return;
    }

    const select = e.target as HTMLSelectElement;

    this.repoConfig.use_content_merge.configured_value =
      select.value as InheritedBooleanInfoConfiguredValue;

    this.requestUpdate();
  }

  private handleNewChangeSelectChange(e: Event) {
    if (
      !this.repoConfig?.create_new_change_for_all_not_in_target ||
      this.loading
    ) {
      return;
    }

    const select = e.target as HTMLSelectElement;

    this.repoConfig.create_new_change_for_all_not_in_target.configured_value =
      select.value as InheritedBooleanInfoConfiguredValue;

    this.requestUpdate();
  }

  private handleRequireChangeIdSelectChange(e: Event) {
    if (!this.repoConfig?.require_change_id || this.loading) {
      return;
    }

    const select = e.target as HTMLSelectElement;

    this.repoConfig.require_change_id.configured_value =
      select.value as InheritedBooleanInfoConfiguredValue;

    this.requestUpdate();
  }

  private handleEnableSignedPushChange(e: Event) {
    if (!this.repoConfig?.enable_signed_push || this.loading) {
      return;
    }

    const select = e.target as HTMLSelectElement;

    this.repoConfig.enable_signed_push.configured_value =
      select.value as InheritedBooleanInfoConfiguredValue;

    this.requestUpdate();
  }

  private handleRequireSignedPushChange(e: Event) {
    if (!this.repoConfig?.require_signed_push || this.loading) {
      return;
    }

    const select = e.target as HTMLSelectElement;

    this.repoConfig.require_signed_push.configured_value =
      select.value as InheritedBooleanInfoConfiguredValue;

    this.requestUpdate();
  }

  private handleRejectImplicitMergeSelectChange(e: Event) {
    if (!this.repoConfig?.reject_implicit_merges || this.loading) {
      return;
    }

    const select = e.target as HTMLSelectElement;

    this.repoConfig.reject_implicit_merges.configured_value =
      select.value as InheritedBooleanInfoConfiguredValue;

    this.requestUpdate();
  }

  private handleUnRegisteredCcSelectChange(e: Event) {
    if (!this.repoConfig?.enable_reviewer_by_email || this.loading) {
      return;
    }

    const select = e.target as HTMLSelectElement;

    this.repoConfig.enable_reviewer_by_email.configured_value =
      select.value as InheritedBooleanInfoConfiguredValue;

    this.requestUpdate();
  }

  private handleSetAllNewChangesPrivateByDefaultSelectChange(e: Event) {
    if (!this.repoConfig?.private_by_default || this.loading) {
      return;
    }

    const select = e.target as HTMLSelectElement;

    this.repoConfig.private_by_default.configured_value =
      select.value as InheritedBooleanInfoConfiguredValue;

    this.requestUpdate();
  }

  private handleSetAllNewChangesWorkInProgressByDefaultSelectChange(e: Event) {
    if (!this.repoConfig?.work_in_progress_by_default || this.loading) {
      return;
    }

    const select = e.target as HTMLSelectElement;

    this.repoConfig.work_in_progress_by_default.configured_value =
      select.value as InheritedBooleanInfoConfiguredValue;

    this.requestUpdate();
  }

  private handleMaxGitObjSizeInputChanged(e: InputEvent) {
    if (!this.repoConfig?.max_object_size_limit || this.loading) {
      return;
    }

    const target = e.target as HTMLInputElement;

    // Keep the effective value from the server separate from the draft.
    this.repoConfig.max_object_size_limit.configured_value = target.value;

    this.requestUpdate();
  }

  private handleMatchAuthoredDateWithCommitterDateSelectChange(e: Event) {
    if (!this.repoConfig?.match_author_to_committer_date || this.loading) {
      return;
    }

    const select = e.target as HTMLSelectElement;

    this.repoConfig.match_author_to_committer_date.configured_value =
      select.value as InheritedBooleanInfoConfiguredValue;

    this.requestUpdate();
  }

  private handleRejectEmptyCommitSelectChange(e: Event) {
    if (!this.repoConfig?.reject_empty_commit || this.loading) {
      return;
    }

    const select = e.target as HTMLSelectElement;

    this.repoConfig.reject_empty_commit.configured_value =
      select.value as InheritedBooleanInfoConfiguredValue;

    this.requestUpdate();
  }

  private handleUseContributorAgreementsChange(e: Event) {
    if (!this.repoConfig?.use_contributor_agreements || this.loading) {
      return;
    }

    const select = e.target as HTMLSelectElement;

    this.repoConfig.use_contributor_agreements.configured_value =
      select.value as InheritedBooleanInfoConfiguredValue;

    this.requestUpdate();
  }

  private handleUseSignedOffBySelectChange(e: Event) {
    if (!this.repoConfig?.use_signed_off_by || this.loading) {
      return;
    }

    const select = e.target as HTMLSelectElement;

    this.repoConfig.use_signed_off_by.configured_value =
      select.value as InheritedBooleanInfoConfiguredValue;

    this.requestUpdate();
  }
}
