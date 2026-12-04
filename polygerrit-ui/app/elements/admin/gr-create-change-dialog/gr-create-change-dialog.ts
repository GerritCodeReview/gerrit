/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../shared/gr-autogrow-textarea/gr-autogrow-textarea';
import '../../../styles/gr-form-styles';
import '../../../styles/shared-styles';
import '../../shared/gr-autocomplete/gr-autocomplete';
import {GrAutocomplete} from '../../shared/gr-autocomplete/gr-autocomplete';
import '../../shared/gr-icon/gr-icon';
import '../../shared/gr-button/gr-button';
import {navigationToken} from '../../core/gr-navigation/gr-navigation';
import {
  BranchName,
  ChangeId,
  ConfigInfo,
  RepoName,
} from '../../../types/common';
import {InheritedBooleanInfoConfiguredValue} from '../../../constants/constants';
import {getAppContext} from '../../../services/app-context';
import {grFormStyles} from '../../../styles/gr-form-styles';
import {sharedStyles} from '../../../styles/shared-styles';
import {html, LitElement, nothing, PropertyValues} from 'lit';
import {customElement, property, query, state} from 'lit/decorators.js';
import {ValueChangedEvent} from '../../../types/events';
import {fire, firePageError} from '../../../utils/event-util';
import {subscribe} from '../../lit/subscription-controller';
import {configModelToken} from '../../../models/config/config-model';
import {resolve} from '../../../models/dependency';
import {createChangeUrl} from '../../../models/views/change';
import {throwingErrorCallback} from '../../shared/gr-rest-api-interface/gr-rest-apis/gr-rest-api-helper';
import {formStyles} from '../../../styles/form-styles';
import {branchName} from '../../../utils/patch-set-util';
import {GrAutogrowTextarea} from '../../../api/embed';
import '@material/web/textfield/outlined-text-field';
import {materialStyles} from '../../../styles/gr-material-styles';
import {adminCreateFormStyles} from '../../../styles/gr-admin-create-form-styles';
import '@material/web/checkbox/checkbox';
import {MdCheckbox} from '@material/web/checkbox/checkbox';
import {ErrorCallback} from '../../../api/rest';
import {createChangeDialogStyles} from './gr-create-change-dialog-styles';

const SUGGESTIONS_LIMIT = 15;

declare global {
  interface HTMLElementTagNameMap {
    'gr-create-change-dialog': GrCreateChangeDialog;
  }
  interface HTMLElementEventMap {
    'can-create-change': CustomEvent<{}>;
  }
}

@customElement('gr-create-change-dialog')
export class GrCreateChangeDialog extends LitElement {
  // private but used in test
  @query('#privateChangeCheckBox') privateChangeCheckBox!: MdCheckbox;

  @property({type: Boolean, attribute: 'admin-layout', reflect: true})
  adminLayout = false;

  @property({type: String})
  repoName?: RepoName;

  // private but used in test
  @property({type: String}) branch = '' as BranchName;

  // private but used in test
  @property({type: String}) subject = '';

  // private but used in test
  @state() topic?: string;

  @property({type: String})
  baseChange?: ChangeId;

  @state() private baseCommit?: string;

  @state() private privateChangesEnabled = false;

  // Private but used in test
  @state() repoConfig?: ConfigInfo;

  private readonly query: (input: string) => Promise<{name: BranchName}[]>;

  private readonly restApiService = getAppContext().restApiService;

  private readonly configModel = resolve(this, configModelToken);

  private readonly getNavigation = resolve(this, navigationToken);

  constructor() {
    super();
    this.query = (input: string) => this.getRepoBranchesSuggestions(input);

    subscribe(
      this,
      () => this.configModel().serverConfig$,
      config => {
        this.privateChangesEnabled =
          config?.change?.disable_private_changes ?? false;
      }
    );
  }

  static override get styles() {
    return [
      materialStyles,
      grFormStyles,
      formStyles,
      sharedStyles,
      adminCreateFormStyles,
      createChangeDialogStyles,
    ];
  }

  override render() {
    return html`
      <div class="gr-form-styles">
        ${this.adminLayout && this.repoName
          ? html`<div class="repositoryContext">
              Repository
              <strong>
                <gr-icon icon="folder" aria-hidden="true"></gr-icon>
                <span>${this.repoName}</span>
              </strong>
            </div>`
          : nothing}
        <section class=${this.baseChange ? 'hide' : ''}>
          <span class="title"
            >${this.adminLayout
              ? 'Destination branch *'
              : 'Select branch for new change'}</span
          >
          <span class="value">
            <gr-autocomplete
              id="branchInput"
              ?floating-suggestions=${this.adminLayout}
              .suggestionIcon=${this.adminLayout ? 'alt_route' : ''}
              .text=${this.branch ?? ''}
              .query=${this.query}
              placeholder=${this.adminLayout
                ? 'Search branches'
                : 'Destination branch'}
              .showBlueFocusBorder=${true}
              @text-changed=${(e: ValueChangedEvent<BranchName>) => {
                this.branch = e.detail.value;
              }}
            >
            </gr-autocomplete>
          </span>
        </section>
        <section class=${this.baseChange ? 'hide' : ''}>
          <span class="title"
            >${this.adminLayout
              ? 'Base commit SHA-1'
              : 'Provide base commit sha1 for change'}</span
          >
          <span class="value">
            <md-outlined-text-field
              id="baseCommitInput"
              class="showBlueFocusBorder"
              maxlength="40"
              placeholder=${this.adminLayout ? 'Optional' : '(optional)'}
              .value=${this.baseCommit ?? ''}
              @input=${(e: InputEvent) => {
                const target = e.target as HTMLInputElement;
                this.baseCommit = target.value;
              }}
            >
            </md-outlined-text-field>
          </span>
        </section>
        <section>
          <span class="title"
            >${this.adminLayout ? 'Topic' : 'Enter topic for new change'}</span
          >
          <span class="value">
            <md-outlined-text-field
              id="tagNameInput"
              class="showBlueFocusBorder"
              maxlength="1024"
              placeholder=${this.adminLayout ? 'Optional' : '(optional)'}
              .value=${this.topic ?? ''}
              @input=${(e: InputEvent) => {
                const target = e.target as HTMLInputElement;
                this.topic = target.value;
              }}
            >
            </md-outlined-text-field>
          </span>
        </section>
        <section id="description">
          <span class="title"
            >${this.adminLayout ? 'Description *' : 'Description'}</span
          >
          <span class="value">
            <gr-autogrow-textarea
              id="messageInput"
              class="message"
              autocomplete="on"
              .rows=${this.adminLayout ? 3 : 4}
              .maxRows=${15}
              .value=${this.subject}
              placeholder=${this.adminLayout
                ? 'Enter the description of the change'
                : 'Insert the description of the change.'}
              @input=${(e: InputEvent) => {
                const value = (e.target as GrAutogrowTextarea).value ?? '';
                this.subject = value;
              }}
            >
            </gr-autogrow-textarea>
          </span>
        </section>
        <section class=${this.privateChangesEnabled ? 'hide' : ''}>
          <label class="title" for="privateChangeCheckBox"
            >Private change</label
          >
          <span class="value">
            <md-checkbox
              id="privateChangeCheckBox"
              ?checked=${this.formatPrivateByDefaultBoolean()}
            ></md-checkbox>
          </span>
        </section>
      </div>
    `;
  }

  override focus() {
    if (!this.adminLayout) {
      super.focus();
      return;
    }
    void this.focusBranchInput();
  }

  private async focusBranchInput() {
    const input = this.renderRoot.querySelector<GrAutocomplete>('#branchInput');
    await input?.updateComplete;
    await input?.focusStart?.updateComplete;
    if (this.isConnected && (this.closest('dialog')?.open ?? true)) {
      input?.focus();
    }
  }

  override willUpdate(changedProperties: PropertyValues) {
    if (changedProperties.has('repoName')) {
      this.loadRepo();
    }
    if (
      changedProperties.has('repoName') ||
      changedProperties.has('branch') ||
      changedProperties.has('subject')
    ) {
      this.allowCreate();
    }
  }

  private loadRepo() {
    this.repoConfig = undefined;
    const repo = this.repoName;
    if (!repo) return;

    const errFn: ErrorCallback = response => {
      firePageError(response);
    };

    this.restApiService.getProjectConfig(repo, errFn).then(config => {
      if (!config || this.repoName !== repo) return;
      this.repoConfig = config;
    });
  }

  private allowCreate() {
    fire(this, 'can-create-change', {});
  }

  handleCreateChange(): Promise<void> {
    if (!this.repoName || !this.branch || !this.subject) {
      return Promise.resolve();
    }
    const isPrivate = this.privateChangeCheckBox.checked;
    const isWip = true;
    return this.restApiService
      .createChange(
        this.repoName,
        this.branch,
        this.subject,
        this.topic,
        isPrivate,
        isWip,
        this.baseChange,
        this.baseCommit || undefined
      )
      .then(change => {
        if (!change) return;
        this.getNavigation().setUrl(createChangeUrl({change}));
      });
  }

  // private but used in test
  getRepoBranchesSuggestions(input: string) {
    if (!this.repoName) {
      return Promise.reject(new Error('missing repo name'));
    }
    return this.restApiService
      .getRepoBranches(
        branchName(input),
        this.repoName,
        SUGGESTIONS_LIMIT,
        /* offset=*/ undefined,
        throwingErrorCallback
      )
      .then(response => {
        if (!response) return [];
        const branches: Array<{name: BranchName}> = [];
        for (const branchInfo of response) {
          branches.push({name: branchName(branchInfo.ref)});
        }
        return branches;
      });
  }

  // private but used in test
  formatPrivateByDefaultBoolean() {
    const config = this.repoConfig?.private_by_default;
    if (config === undefined) return false;
    switch (config.configured_value) {
      case InheritedBooleanInfoConfiguredValue.TRUE:
        return true;
      case InheritedBooleanInfoConfiguredValue.FALSE:
        return false;
      case InheritedBooleanInfoConfiguredValue.INHERIT:
        return !!config.inherited_value;
      default:
        return false;
    }
  }
}
