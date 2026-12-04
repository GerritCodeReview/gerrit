/**
 * @license
 * Copyright 2018 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../gr-labeled-autocomplete/gr-labeled-autocomplete';
import '../gr-autocomplete/gr-autocomplete';
import '../gr-icon/gr-icon';
import {singleDecodeURL} from '../../../utils/url-util';
import {
  AutocompleteQuery,
  GrAutocomplete,
} from '../gr-autocomplete/gr-autocomplete';
import {
  BranchInfo,
  BranchName,
  ProjectInfoWithName,
  RepoName,
} from '../../../types/common';
import {GrLabeledAutocomplete} from '../gr-labeled-autocomplete/gr-labeled-autocomplete';
import {getAppContext} from '../../../services/app-context';
import {sharedStyles} from '../../../styles/shared-styles';
import {adminCreateFormStyles} from '../../../styles/gr-admin-create-form-styles';
import {html, LitElement, PropertyValues} from 'lit';
import {customElement, property, query, state} from 'lit/decorators.js';
import {fire} from '../../../utils/event-util';
import {BindValueChangeEvent} from '../../../types/events';
import {throwingErrorCallback} from '../gr-rest-api-interface/gr-rest-apis/gr-rest-api-helper';
import {branchName} from '../../../utils/patch-set-util';
import {repoBranchPickerStyles} from './gr-repo-branch-picker-styles';

const SUGGESTIONS_LIMIT = 15;

@customElement('gr-repo-branch-picker')
export class GrRepoBranchPicker extends LitElement {
  @query('#repoInput') protected repoInput?:
    | GrLabeledAutocomplete
    | GrAutocomplete;

  @query('#branchInput') protected branchInput?:
    | GrLabeledAutocomplete
    | GrAutocomplete;

  @property({type: String})
  repo?: RepoName;

  @property({type: String})
  branch?: BranchName;

  @property({type: Boolean, attribute: 'admin-layout', reflect: true})
  adminLayout = false;

  @state() private repoText = '';

  @state() private branchText = '';

  private syncedRepo = '';

  private syncedBranch = '';

  private get repoAutocomplete() {
    return this.repoInput instanceof GrAutocomplete
      ? this.repoInput
      : this.repoInput?.autocomplete;
  }

  private get branchAutocomplete() {
    return this.branchInput instanceof GrAutocomplete
      ? this.branchInput
      : this.branchInput?.autocomplete;
  }

  private get branchDisabled() {
    return !this.repo || (this.adminLayout && this.repoText !== this.repo);
  }

  get selectionComplete() {
    return (
      !!this.repo &&
      !!this.branch &&
      this.repoText === this.repo &&
      this.branchText === this.branch
    );
  }

  private readonly query: AutocompleteQuery = () => Promise.resolve([]);

  private readonly repoQuery: AutocompleteQuery = () => Promise.resolve([]);

  private readonly restApiService = getAppContext().restApiService;

  constructor() {
    super();
    this.query = input => this.getRepoBranchesSuggestions(input);
    this.repoQuery = input => this.getRepoSuggestions(input);
  }

  static override get styles() {
    return [sharedStyles, adminCreateFormStyles, repoBranchPickerStyles];
  }

  override render() {
    if (this.adminLayout) return this.renderAdminPicker();
    return html`
      <div>
        <gr-labeled-autocomplete
          id="repoInput"
          label="Repository"
          placeholder="Select repo"
          @text-changed=${this.handleRepoTextChanged}
          .query=${this.repoQuery}
          @commit=${(e: CustomEvent<{value: string}>) => {
            this.repoCommitted(e);
          }}
        >
        </gr-labeled-autocomplete>
        <gr-icon icon="chevron_right"></gr-icon>
        <gr-labeled-autocomplete
          id="branchInput"
          label="Branch"
          placeholder="Select branch"
          ?disabled=${this.branchDisabled}
          @text-changed=${this.handleBranchTextChanged}
          .query=${this.query}
          @commit=${(e: CustomEvent<{value: string}>) => {
            this.branchCommitted(e);
          }}
        >
        </gr-labeled-autocomplete>
      </div>
    `;
  }

  private renderAdminPicker() {
    return html`
      <div class="adminPicker">
        <div class="pickerField">
          <span class="pickerLabel">Repository *</span>
          <gr-autocomplete
            id="repoInput"
            floating-suggestions
            suggestion-icon="folder"
            threshold="0"
            placeholder="Search repositories"
            .query=${this.repoQuery}
            .showBlueFocusBorder=${true}
            @text-changed=${this.handleRepoTextChanged}
            @commit=${this.repoCommitted}
          >
          </gr-autocomplete>
        </div>
        <div class="pickerField ${this.branchDisabled ? 'disabled' : ''}">
          <span class="pickerLabel">Destination branch *</span>
          <gr-autocomplete
            id="branchInput"
            floating-suggestions
            suggestion-icon="alt_route"
            threshold="0"
            placeholder="Search branches"
            .query=${this.query}
            .showBlueFocusBorder=${true}
            ?disabled=${this.branchDisabled}
            @text-changed=${this.handleBranchTextChanged}
            @commit=${this.branchCommitted}
          >
          </gr-autocomplete>
        </div>
      </div>
    `;
  }

  override willUpdate(changedProperties: PropertyValues) {
    // A new repository invalidates a previously selected branch, unless the
    // caller supplies both properties together.
    if (
      changedProperties.has('repo') &&
      changedProperties.get('repo') !== undefined &&
      !changedProperties.has('branch')
    ) {
      this.branch = undefined;
      fire(this, 'branch-changed', {value: ''});
    }
  }

  override updated(changedProperties: PropertyValues) {
    const layoutChanged =
      changedProperties.has('adminLayout') &&
      changedProperties.get('adminLayout') !== undefined;
    if (
      changedProperties.has('repo') ||
      changedProperties.has('branch') ||
      layoutChanged
    ) {
      if (this.repoAutocomplete && this.branchAutocomplete) {
        this.syncInputs(layoutChanged);
      } else {
        // The nested inputs are not available until their first render.
        void Promise.all([
          this.repoInput?.updateComplete,
          this.branchInput?.updateComplete,
        ]).then(() => {
          if (this.isConnected) this.syncInputs(layoutChanged);
        });
      }
    }
    if (this.adminLayout) {
      fire(this, 'picker-selection-changed', {value: this.selectionComplete});
    }
  }

  private syncInputs(layoutChanged: boolean) {
    const repoInput = this.repoAutocomplete;
    const branchInput = this.branchAutocomplete;
    if (!repoInput || !branchInput) return;

    // Only external selection changes need to be copied into the inputs.
    // Typing after a commit must not be overwritten by a deferred update.
    const repo = this.repo ?? '';
    const branch = this.branch ?? '';
    if (layoutChanged || this.syncedRepo !== repo) {
      this.syncedRepo = repo;
      this.repoText = repo;
      if (repoInput.text !== repo) repoInput.setText(repo);
    }
    if (layoutChanged || this.syncedBranch !== branch) {
      this.syncedBranch = branch;
      this.branchText = branch;
      if (branchInput.text !== branch) branchInput.setText(branch);
    }
  }

  private handleRepoTextChanged(e: BindValueChangeEvent) {
    if (e.composedPath()[0] === this.repoAutocomplete) {
      this.repoText = e.detail.value ?? '';
    }
  }

  private handleBranchTextChanged(e: BindValueChangeEvent) {
    if (e.composedPath()[0] === this.branchAutocomplete) {
      this.branchText = e.detail.value ?? '';
    }
  }

  // private but used in test
  getRepoBranchesSuggestions(input: string) {
    const repo = this.repo;
    if (!repo) return Promise.resolve([]);
    return this.restApiService
      .getRepoBranches(
        branchName(input),
        repo,
        SUGGESTIONS_LIMIT,
        /* offset=*/ undefined,
        throwingErrorCallback
      )
      .then(res =>
        this.repo === repo ? this.branchResponseToSuggestions(res) : []
      );
  }

  private branchResponseToSuggestions(res: BranchInfo[] | undefined) {
    if (!res) return [];
    return res
      .filter(branchInfo => branchInfo.ref !== 'HEAD')
      .map(branchInfo => {
        const branch = branchName(branchInfo.ref);
        return {name: branch, value: branch};
      });
  }

  // private but used in test
  getRepoSuggestions(input: string) {
    return this.restApiService
      .getRepos(
        input,
        SUGGESTIONS_LIMIT,
        /* offset=*/ undefined,
        throwingErrorCallback
      )
      .then(res => this.repoResponseToSuggestions(res));
  }

  private repoResponseToSuggestions(res: ProjectInfoWithName[] | undefined) {
    if (!res) return [];
    return res.map(repo => {
      return {
        name: repo.name,
        value: singleDecodeURL(repo.id),
      };
    });
  }

  private repoCommitted(e: CustomEvent<{value: string}>) {
    const repo = e.detail.value as RepoName;
    if (this.repo !== repo) {
      this.branch = undefined;
      this.branchText = '';
      this.syncedBranch = '';
      this.branchAutocomplete?.setText('');
      fire(this, 'branch-changed', {value: ''});
    }
    this.repo = repo;
    this.repoText = repo;
    this.syncedRepo = repo;
    if (this.adminLayout && this.repoAutocomplete?.text !== repo) {
      this.repoAutocomplete?.setText(repo);
    }
    fire(this, 'repo-changed', {value: repo});
  }

  private branchCommitted(e: CustomEvent<{value: string}>) {
    if (this.adminLayout && (!this.repo || this.repoText !== this.repo)) return;
    this.branch = e.detail.value as BranchName;
    this.branchText = this.branch;
    this.syncedBranch = this.branch;
    if (this.adminLayout && this.branchAutocomplete?.text !== this.branch) {
      this.branchAutocomplete?.setText(this.branch);
    }
    fire(this, 'branch-changed', {value: this.branch});
  }
}

declare global {
  interface HTMLElementEventMap {
    'branch-changed': BindValueChangeEvent;
    'repo-changed': BindValueChangeEvent;
    'picker-selection-changed': CustomEvent<{value: boolean}>;
  }
  interface HTMLElementTagNameMap {
    'gr-repo-branch-picker': GrRepoBranchPicker;
  }
}
