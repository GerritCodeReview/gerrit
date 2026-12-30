/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {repoListLegacyStyles, repoListStyles} from './gr-repo-list-styles';
import {ViewportLayoutController} from '../../lit/viewport-layout-controller';
import {getSafeAdminWebLinkUrl} from '../../../utils/admin-web-link-util';
import '../../shared/gr-icon/gr-icon';
import '../../shared/gr-dialog/gr-dialog';
import '../../shared/gr-repo-branch-picker/gr-repo-branch-picker';
import '../gr-create-repo-dialog/gr-create-repo-dialog';
import {GrCreateRepoDialog} from '../gr-create-repo-dialog/gr-create-repo-dialog';
import '../gr-create-change-dialog/gr-create-change-dialog';
import {GrCreateChangeDialog} from '../gr-create-change-dialog/gr-create-change-dialog';
import '@material/web/button/filled-button';
import '@material/web/button/outlined-button';
import '@material/web/chips/assist-chip';
import '@material/web/chips/chip-set';
import '@material/web/select/outlined-select';
import {type MdOutlinedSelect} from '@material/web/select/outlined-select';
import '@material/web/select/select-option';
import '../../shared/gr-list-view/gr-list-view';
import {
  GrListView,
  ListFilterCodec,
} from '../../shared/gr-list-view/gr-list-view';
import {
  BranchName,
  ProjectInfoWithName,
  RepoName,
  WebLinkInfo,
} from '../../../types/common';
import {RepoState} from '../../../constants/constants';
import {RepoListStatus} from '../../../services/gr-rest-api/gr-rest-api';
import {
  hasStatePredicate,
  RepoSearchError,
  RepoSearchErrorCode,
} from '../../../utils/repo-search-util';
import {fireTitleChange} from '../../../utils/event-util';
import {getAppContext} from '../../../services/app-context';
import {sharedStyles} from '../../../styles/shared-styles';
import {materialStyles} from '../../../styles/gr-material-styles';
import {html, LitElement, nothing, PropertyValues} from 'lit';
import {customElement, property, query, state} from 'lit/decorators.js';
import {ifDefined} from 'lit/directives/if-defined.js';
import {keyed} from 'lit/directives/keyed.js';
import {
  AdminChildView,
  AdminViewState,
  createAdminUrl,
} from '../../../models/views/admin';
import {createSearchUrl} from '../../../models/views/search';
import {modalStyles} from '../../../styles/gr-modal-styles';
import {createRepoUrl} from '../../../models/views/repo';
import {userModelToken} from '../../../models/user/user-model';
import {configModelToken} from '../../../models/config/config-model';
import {subscribe} from '../../lit/subscription-controller';
import {resolve} from '../../../models/dependency';
import {assertIsDefined} from '../../../utils/common-util';
import {encodeURL, getDocUrl} from '../../../utils/url-util';
import {navigationToken} from '../../core/gr-navigation/gr-navigation';
import {BindValueChangeEvent} from '../../../types/events';
import '../../shared/gr-weblink/gr-weblink';
import {tableStyles} from '../../../styles/gr-table-styles';
import {KnownExperimentId} from '../../../services/flags/flags';

const REPO_FILTER_PREFIX = 'repo-status:';

const REPO_STATUS_OPTIONS: readonly {
  value: RepoListStatus;
  label: string;
  className: string;
  icon: string;
  tone: 'positive' | 'warning' | 'neutral';
}[] = [
  {
    value: null,
    label: 'Non-hidden',
    className: 'nonHidden',
    icon: 'visibility',
    tone: 'neutral',
  },
  {
    value: RepoState.ACTIVE,
    label: 'Active',
    className: 'active',
    icon: 'check',
    tone: 'positive',
  },
  {
    value: RepoState.READ_ONLY,
    label: 'Read only',
    className: 'readOnly',
    icon: 'lock',
    tone: 'warning',
  },
  {
    value: RepoState.HIDDEN,
    label: 'Hidden',
    className: 'hidden',
    icon: 'visibility_off',
    tone: 'neutral',
  },
];

interface RepoListFilter {
  name: string;
  status: RepoListStatus;
}

function isRepoState(value: unknown): value is RepoState {
  return (
    value === RepoState.ACTIVE ||
    value === RepoState.READ_ONLY ||
    value === RepoState.HIDDEN
  );
}

export function parseRepoListFilter(filter = ''): RepoListFilter {
  if (filter.startsWith(REPO_FILTER_PREFIX)) {
    const value = filter.slice(REPO_FILTER_PREFIX.length);
    const separator = value.indexOf(':');
    if (separator !== -1) {
      const status = value.slice(0, separator);
      if (status === '' || isRepoState(status)) {
        return {name: value.slice(separator + 1), status: status || null};
      }
    }
  }
  return {name: filter, status: null};
}

export function buildRepoListFilter(
  name: string,
  status: RepoListStatus
): string {
  if (status === null && !name.startsWith(REPO_FILTER_PREFIX)) {
    return name;
  }
  return `${REPO_FILTER_PREFIX}${status ?? ''}:${name}`;
}

function repoSearchErrorMessage(code: RepoSearchErrorCode): string {
  switch (code) {
    case RepoSearchErrorCode.UNSUPPORTED_HIDDEN_FILTER:
      return 'This filter is not supported for hidden repositories.';
    case RepoSearchErrorCode.MISSING_FILTER_VALUE:
      return 'Enter a value after the colon.';
    case RepoSearchErrorCode.MISSING_REGEX:
      return 'Enter a regular expression after ^.';
    case RepoSearchErrorCode.MIXED_REGEX_QUERY:
      return 'Use the status selector with regular expressions, not search operators.';
  }
}

function hasMissingSearchValue(query: string): boolean {
  if (query.trimStart().startsWith('^')) return false;
  const unquoted = query
    .replace(/"(?:\\.|[^"\\])*(?:"|$)|\{(?:\\.|[^{}\\])*(?:\}|$)|\\./g, '_')
    .trimEnd();
  return /(?:^|[\s(])-?[a-z][\w-]*\s*:$/i.test(unquoted);
}

function formatRepoSearchError(
  query: string,
  details?: string,
  status?: number
): {message: string; details?: string} {
  // A rejected promise can also contain the backend's HTTP error message.
  const text = details?.trim();
  const httpError = text?.match(/^(?:Error |HTTP )?(400|405|422):\s*/i);
  const diagnostic = text
    ?.replace(/^(?:Error |HTTP )?(?:400|405|422):\s*/i, '')
    .replace(/^(?:Bad Request|Method Not Allowed):\s*/i, '');
  const errorStatus = status ?? (httpError ? Number(httpError[1]) : undefined);
  const queryRejected = errorStatus === 400 || errorStatus === 422;

  // Gerrit can reject the native regex option with HTTP 405.
  if (
    (errorStatus === undefined || queryRejected || errorStatus === 405) &&
    /^r option is disabled\.?$/i.test(diagnostic ?? '')
  ) {
    return {
      message:
        'Regular-expression searches are disabled on this Gerrit server.',
      details: 'Use a repository name or prefix search instead.',
    };
  }

  // Only name an unsupported operator if the backend identifies it.
  // An arbitrary HTTP 400 can also mean invalid syntax or an invalid value.
  if (errorStatus === undefined || queryRejected) {
    const operator = diagnostic?.match(
      /^Unsupported (?:project search )?operator:?\s+([^\s:]+)(?=[:\s]|$)/i
    )?.[1];
    if (operator) {
      return {
        message: `Unsupported project search operator: ${operator.replace(
          /\.$/,
          ''
        )}.`,
      };
    }
    if (/^state operator must be either\b/i.test(diagnostic ?? '')) {
      return {
        message: 'The server rejected the repository state in this search.',
        details: diagnostic,
      };
    }
    const syntaxError = /^line\s+\d+:\d+\s+/i.test(diagnostic ?? '');
    if (queryRejected || syntaxError) {
      if ((syntaxError || !diagnostic) && hasMissingSearchValue(query)) {
        return {
          message: 'Enter a value after the colon.',
        };
      }
      return {
        message: 'Invalid repository search query.',
        details:
          syntaxError || !diagnostic
            ? 'Check your search and try again.'
            : diagnostic,
      };
    }
  }
  return {
    message: 'Unable to load repositories. Please try again.',
    details: status === undefined ? text || undefined : undefined,
  };
}

@customElement('gr-repo-list')
export class GrRepoList extends LitElement {
  @query('#createModal')
  private createModal?: HTMLDialogElement;

  @query('#createChangeModal')
  private createChangeModal?: HTMLDialogElement;

  @query('#createNewModal')
  private createNewModal?: GrCreateRepoDialog;

  @query('#createRepoModal')
  private readonly createRepoModal?: HTMLDialogElement;

  @query('#createNewChangeModal')
  private readonly createNewChangeModal?: GrCreateChangeDialog;

  @property({type: Object})
  params?: AdminViewState;

  @state() offset = 0;

  @state() newRepoName = false;

  @state() createNewCapability = false;

  @state() repos: ProjectInfoWithName[] = [];

  @state() reposPerPage = 25;

  @state() loading = true;

  @state() filter = '';

  @state() private projectStatePredicateEnabled?: boolean;

  @state() private docsBaseUrl?: string;

  @state() private queryError?: string;

  @state() private queryErrorDetails?: string;

  @state() private loggedIn = false;

  @state() private canCreateChange = false;

  @state() private changeDialogKey = 0;

  @state() private pickerKey = 0;

  @state() private pickerReady = false;

  @state() private globalCreate = false;

  private openingChangeDialog = false;

  @state() private detailsRepo?: RepoName;

  @state() private detailsBranch?: BranchName;

  // Used to create a change
  @state() private repo?: RepoName;

  @state() private branch = '' as BranchName;

  private reposRequestId = 0;

  private readonly restApiService = getAppContext().restApiService;

  private readonly getUserModel = resolve(this, userModelToken);

  private readonly getConfigModel = resolve(this, configModelToken);

  private readonly getNavigation = resolve(this, navigationToken);

  private readonly layoutController?: ViewportLayoutController;

  private readonly repoFilterCodec: ListFilterCodec = {
    decode: filter => parseRepoListFilter(filter).name,
    encode: (text, filter) =>
      buildRepoListFilter(
        text,
        this.projectStatePredicateEnabled === true
          ? parseRepoListFilter(filter).status
          : null
      ),
  };

  private pickerConfirm = () => {
    assertIsDefined(this.createModal, 'createModal');
    assertIsDefined(this.createChangeModal, 'createChangeModal');

    this.createModal.close();
    this.createChangeModal.showModal();
  };

  private async confirmPicker() {
    const picker = this.createModal;
    const details = this.createChangeModal;
    if (!picker?.open || !details || !this.pickerReady) return;

    // Keep the draft on Back/Next for the same destination. A different
    // destination starts a new form, including its repository-specific defaults.
    if (this.detailsRepo !== this.repo || this.detailsBranch !== this.branch) {
      this.detailsRepo = this.repo;
      this.detailsBranch = this.branch;
      this.canCreateChange = false;
      this.changeDialogKey++;
    } else if (this.createNewChangeModal) {
      // Next always uses the destination selected in the picker.
      this.createNewChangeModal.branch = this.branch;
    }
    await this.updateComplete;
    if (!picker.open || !this.pickerReady) return;
    picker.close();
    details.showModal();
  }

  private backToPicker() {
    if (!this.globalCreate || !this.createChangeModal?.open) return;
    this.createChangeModal.close();
    this.createModal?.showModal();
  }

  private get modernLayout() {
    return getAppContext().flagsService.isEnabled(
      KnownExperimentId.ADMIN_MODERN_LAYOUT
    );
  }

  constructor() {
    super();
    if (this.modernLayout) {
      this.layoutController = new ViewportLayoutController(this, () =>
        this.requestUpdate()
      );
      subscribe(
        this,
        () => this.getConfigModel().serverConfig$,
        config => {
          this.projectStatePredicateEnabled =
            config === undefined
              ? undefined
              : config.gerrit?.project_state_predicate_enabled !== false;
        }
      );
      subscribe(
        this,
        () => this.getConfigModel().docsBaseUrl$,
        url => (this.docsBaseUrl = url)
      );
    }
    subscribe(
      this,
      () => this.getUserModel().capabilities$,
      x => (this.createNewCapability = x?.createProject ?? false)
    );
    subscribe(
      this,
      () => this.getUserModel().loggedIn$,
      x => (this.loggedIn = x)
    );
  }

  static override get styles() {
    return [
      sharedStyles,
      modalStyles,
      tableStyles,
      repoListLegacyStyles,
      materialStyles,
      repoListStyles,
    ];
  }

  override connectedCallback() {
    this.toggleAttribute('modern-layout', this.modernLayout);
    super.connectedCallback();

    fireTitleChange('Repos');

    this.maybeOpenCreateModal(this.params);
  }

  override willUpdate(changedProperties: PropertyValues) {
    if (changedProperties.has('params')) {
      this._paramsChanged();
    }
  }

  override render() {
    return this.modernLayout
      ? this.renderModernLayout()
      : this.renderLegacyLayout();
  }

  private renderModernLayout() {
    return html`
      <gr-list-view
        ?modern-layout=${this.modernLayout}
        .filterCodec=${this.repoFilterCodec}
        .createNew=${this.createNewCapability}
        .createNewText=${'Create Repository'}
        .createNewIcon=${'add'}
        .filterPlaceholder=${'Filter repositories'}
        .filterHelpUrl=${this.docsBaseUrl
          ? getDocUrl(
              this.docsBaseUrl,
              'user-search-projects.html#search-operators'
            )
          : undefined}
        .filter=${this.filter}
        .itemsPerPage=${this.reposPerPage}
        .items=${this.repos}
        .loading=${this.loading}
        .offset=${this.offset}
        .path=${createAdminUrl({
          adminView: AdminChildView.REPOS,
        })}
        @create-clicked=${this.handleCreateClicked}
      >
        ${this.renderHeading()} ${this.renderCreateChangeButton()}

        <slot name="admin-tabs" slot="after-heading"></slot>

        ${this.renderRepositoryStateFilter(
          parseRepoListFilter(this.filter).status
        )}
        ${this.layoutController?.isDesktop
          ? this.renderTable()
          : this.renderCards()}
      </gr-list-view>

      ${this.renderCreateRepoDialog()} ${this.renderRepoBranchPicker()}
      ${this.renderCreateChangeDialog()}
    `;
  }

  private renderLegacyLayout() {
    return html`
      <gr-list-view
        .createNew=${this.createNewCapability}
        .createNewText=${'Create Repository'}
        .filter=${this.filter}
        .itemsPerPage=${this.reposPerPage}
        .items=${this.repos}
        .loading=${this.loading}
        .offset=${this.offset}
        .path=${createAdminUrl({adminView: AdminChildView.REPOS})}
        @create-clicked=${() => this.handleCreateClicked()}
      >
        <gr-button
          id="createChangeButton"
          slot="createNewContainerTop"
          ?hidden=${!this.loggedIn}
          primary
          link
          @click=${() => this.legacyCreateNewChange()}
        >
          Create Change
        </gr-button>
        <table id="list" class="genericList">
          <tbody>
            <tr class="headerRow">
              <th class="name topHeader">Repository Name</th>
              <th class="repositoryBrowser topHeader">Repository Browser</th>
              <th class="changesLink topHeader">Changes</th>
              <th class="topHeader readOnly">Read only</th>
              <th class="description topHeader">Repository Description</th>
            </tr>
            <tr
              id="loading"
              class="loadingMsg ${this.computeLoadingClass(this.loading)}"
            >
              <td>Loading...</td>
            </tr>
          </tbody>
          <tbody class=${this.computeLoadingClass(this.loading)}>
            ${this.legacyRenderRepoList()}
          </tbody>
        </table>
      </gr-list-view>
      <dialog id="createRepoModal" tabindex="-1">
        <gr-dialog
          id="createDialog"
          class="confirmDialog"
          ?disabled=${!this.newRepoName}
          confirm-label="Create"
          @confirm=${() => this.handleCreateRepo()}
          @cancel=${() => this.handleCloseCreate()}
        >
          <div class="header" slot="header">Create Repository</div>
          <div class="main" slot="main">
            <gr-create-repo-dialog
              id="createNewModal"
              @new-repo-name=${() => this.handleNewRepoName()}
            ></gr-create-repo-dialog>
          </div>
        </gr-dialog>
      </dialog>
      <dialog id="createModal" tabindex="-1">
        <gr-dialog
          id="repoBranchPicker"
          confirm-label="Next"
          @confirm=${this.pickerConfirm}
          @cancel=${() => {
            assertIsDefined(this.createModal, 'createModal');
            this.createModal.close();
            this.repo = '' as RepoName;
            this.branch = '' as BranchName;
          }}
          ?disabled=${!(this.repo && this.branch)}
        >
          <div class="header" slot="header">Create change</div>
          <div class="main" slot="main">
            <gr-repo-branch-picker
              .repo=${this.repo}
              .branch=${this.branch}
              @repo-changed=${(e: BindValueChangeEvent) => {
                this.repo = e.detail.value as RepoName;
              }}
              @branch-changed=${(e: BindValueChangeEvent) => {
                this.branch = e.detail.value as BranchName;
              }}
            ></gr-repo-branch-picker>
          </div>
        </gr-dialog>
      </dialog>
      <dialog id="createChangeModal" tabindex="-1">
        <gr-dialog
          id="createChangeDialog"
          confirm-label="Create"
          ?disabled=${!this.canCreateChange}
          @confirm=${() => {
            this.handleCreateChange();
          }}
          @cancel=${() => {
            this.handleCloseCreateChange();
          }}
        >
          <div class="header" slot="header">Create Change</div>
          <div class="main" slot="main">
            <gr-create-change-dialog
              id="createNewChangeModal"
              .repoName=${this.repo}
              .branch=${this.branch}
              @can-create-change=${() => {
                this.handleCanCreateChange();
              }}
            ></gr-create-change-dialog>
          </div>
        </gr-dialog>
      </dialog>
    `;
  }

  private renderRepositoryStateFilter(status: RepoListStatus) {
    if (this.projectStatePredicateEnabled !== true) return nothing;
    return html`
      <md-outlined-select
        id="repositoryStateFilter"
        class="statusFilter"
        slot="filter-controls"
        aria-label="Filter by repository status"
        ?data-filtered=${status !== null}
        .value=${status ?? ''}
        menu-positioning="fixed"
        menu-align="end"
        @change=${this.handleRepositoryStateChange}
      >
        ${REPO_STATUS_OPTIONS.map(
          option => html`<md-select-option
            .value=${option.value ?? ''}
            .displayText=${option.label}
            .typeaheadText=${option.label}
            ?selected=${option.value === status}
          >
            <div slot="headline" class="statusOption">
              <gr-icon
                class="adminStatusIcon ${option.className}"
                icon=${option.icon}
                data-tone=${option.tone}
                aria-hidden="true"
              ></gr-icon
              >${option.label}
            </div>
          </md-select-option>`
        )}
      </md-outlined-select>
    `;
  }

  private renderHeading() {
    return html`
      <div class="pageHeading" slot="heading">
        <gr-icon icon="folder" aria-hidden="true"></gr-icon>

        <h1>Repositories</h1>

        <p>Browse and manage repositories.</p>
      </div>
    `;
  }

  private renderBranchIcon() {
    return html`
      <gr-icon
        class="branchIcon"
        slot="icon"
        icon="alt_route"
        aria-hidden="true"
      ></gr-icon>
    `;
  }

  private renderCreateChangeButton() {
    return html`
      <md-outlined-button
        id="createChangeButton"
        slot="createNewContainerTop"
        ?hidden=${!this.loggedIn}
        @click=${() => this.createNewChange()}
      >
        ${this.renderBranchIcon()} Create Change
      </md-outlined-button>
    `;
  }

  private renderTable() {
    // Use a separate class so shared legacy tableStyles cannot affect it.
    const columnCount = this.loggedIn ? 6 : 5;

    return html`
      <table
        id="list"
        class="repoTable"
        role="table"
        aria-label="Repositories"
        aria-busy=${this.loading ? 'true' : 'false'}
      >
        <thead role="rowgroup">
          <tr class="headerRow" role="row">
            <th class="name topHeader" scope="col" role="columnheader">
              Repository name
            </th>

            <th class="status topHeader" scope="col" role="columnheader">
              Status
            </th>

            <th
              class="repositoryBrowser topHeader"
              scope="col"
              role="columnheader"
            >
              Repository browser
            </th>

            <th class="changesLink topHeader" scope="col" role="columnheader">
              Changes
            </th>

            <th class="description topHeader" scope="col" role="columnheader">
              Description
            </th>

            ${this.loggedIn
              ? html`
                  <th
                    class="actions topHeader"
                    scope="col"
                    role="columnheader"
                    aria-label="Actions"
                  ></th>
                `
              : nothing}
          </tr>
        </thead>

        <tbody role="rowgroup">
          <tr
            id="loading"
            class="loadingMsg ${this.computeLoadingClass(this.loading)}"
            role="row"
          >
            <td colspan=${columnCount} role="cell">Loading...</td>
          </tr>
        </tbody>

        <tbody class=${this.computeLoadingClass(this.loading)} role="rowgroup">
          ${this.renderRepoList()}
          ${!this.loading && !this.repos.length
            ? html`
                <tr class="emptyRow" role="row">
                  <td colspan=${columnCount} role="cell">
                    ${this.renderEmptyMessage()}
                  </td>
                </tr>
              `
            : nothing}
        </tbody>
      </table>
    `;
  }

  private renderEmptyMessage() {
    if (!this.queryError) return 'No matching repositories found.';
    return html`
      <span class="queryError" role="alert">
        <span class="queryErrorMessage">${this.queryError}</span>
        ${this.queryErrorDetails
          ? html`
              <span class="queryErrorDetails">${this.queryErrorDetails}</span>
            `
          : nothing}
      </span>
    `;
  }

  private renderCards() {
    return html`
      <ul
        id="list"
        class="repoCards"
        role="list"
        aria-label="Repositories"
        aria-busy=${this.loading ? 'true' : 'false'}
      >
        ${this.loading
          ? html`
              <li id="loading" class="loadingMsg loading">
                <div role="status">Loading...</div>
              </li>
            `
          : this.repos.length
          ? this.repos
              .slice(0, this.reposPerPage)
              .map(item => this.renderRepoCard(item))
          : html` <li class="emptyRow">${this.renderEmptyMessage()}</li> `}
      </ul>
    `;
  }

  private renderRepoCard(item: ProjectInfoWithName) {
    const createChangeDisabled =
      item.state === RepoState.READ_ONLY || item.state === RepoState.HIDDEN;
    return html`
      <li class="repoCard">
        <div class="name">${this.renderRepoName(item)}</div>
        <div class="status">${this.renderRepoStatus(item.state)}</div>
        ${item.description
          ? html`<div class="description">${item.description}</div>`
          : nothing}
        <div class="repositoryBrowser">
          <div class="mobileActionRow">
            ${this.renderRepositoryBrowser(item, true)}
            <div class="mobileChangeActions">
              ${this.renderViewChangesLink(item.name)}
              ${this.loggedIn
                ? this.renderRepoCreateChangeButton(item, createChangeDisabled)
                : nothing}
            </div>
          </div>
        </div>
      </li>
    `;
  }

  private renderRepoList() {
    return this.repos
      .slice(0, this.reposPerPage)
      .map(item => this.renderRepo(item));
  }

  private legacyRenderRepoList() {
    const shownRepos = this.repos.slice(0, this.reposPerPage);
    return shownRepos.map(item => this.legacyRenderRepo(item));
  }

  private renderRepo(item: ProjectInfoWithName) {
    const createChangeDisabled =
      item.state === RepoState.READ_ONLY || item.state === RepoState.HIDDEN;

    return html`
      <tr class="table" role="row">
        <td class="name" role="cell">${this.renderRepoName(item)}</td>

        <td class="status" role="cell">${this.renderRepoStatus(item.state)}</td>

        <td class="repositoryBrowser" role="cell">
          <div class="desktopBrowserLinks">
            ${this.renderRepositoryBrowser(item)}
          </div>
        </td>

        <td class="changesLink" role="cell">
          <md-chip-set
            class="repositoryChips"
            aria-label="Changes for ${item.name}"
          >
            ${this.renderViewChangesLink(item.name)}
          </md-chip-set>
        </td>

        <td class="description" role="cell" ?data-empty=${!item.description}>
          ${item.description || html`<span class="emptyValue">—</span>`}
        </td>

        ${this.loggedIn
          ? html`
              <td class="actions" role="cell">
                ${this.renderRepoCreateChangeButton(item, createChangeDisabled)}
              </td>
            `
          : nothing}
      </tr>
    `;
  }

  private legacyRenderRepo(item: ProjectInfoWithName) {
    return html`
      <tr class="table">
        <td class="name">
          <a href=${createRepoUrl({repo: item.name})}>${item.name}</a>
        </td>
        <td class="repositoryBrowser">${this.renderWebLinks(item)}</td>
        <td class="changesLink">
          <a href=${createSearchUrl({repo: item.name})}>view all</a>
        </td>
        <td class="readOnly">
          ${item.state === RepoState.READ_ONLY ? 'Y' : ''}
        </td>
        <td class="description">${item.description}</td>
      </tr>
    `;
  }

  private renderRepoName(item: ProjectInfoWithName) {
    return html`
      <div class="repoNameContent">
        <gr-icon icon="folder" aria-hidden="true"></gr-icon>

        <div class="repoNameDetails">
          <a class="repoNameLink" href=${createRepoUrl({repo: item.name})}>
            <span>${item.name}</span>

            <gr-icon
              class="repoChevron"
              icon="chevron_right"
              aria-hidden="true"
            ></gr-icon>
          </a>
        </div>
      </div>
    `;
  }

  private renderRepoStatus(state?: RepoState) {
    switch (state) {
      case RepoState.ACTIVE:
        return html`
          <span class="adminStatus repoStatus active" data-tone="positive">
            <gr-icon
              class="adminStatusIcon"
              icon="check"
              aria-hidden="true"
            ></gr-icon>
            Active
          </span>
        `;

      case RepoState.READ_ONLY:
        return html`
          <span class="adminStatus repoStatus readOnly" data-tone="warning">
            <gr-icon
              class="adminStatusIcon"
              icon="lock"
              aria-hidden="true"
            ></gr-icon>
            Read only
          </span>
        `;

      case RepoState.HIDDEN:
        return html`
          <span class="adminStatus repoStatus hidden" data-tone="neutral">
            <gr-icon
              class="adminStatusIcon"
              icon="visibility_off"
              aria-hidden="true"
            ></gr-icon>
            Hidden
          </span>
        `;

      default:
        return html`
          <span class="adminStatus repoStatus unknown" data-tone="neutral">
            <gr-icon
              class="adminStatusIcon"
              icon="help"
              aria-hidden="true"
            ></gr-icon>
            Unknown
          </span>
        `;
    }
  }

  private renderRepositoryBrowser(item: ProjectInfoWithName, mobile = false) {
    const webLinks = (item.web_links ?? [])
      .map(link => this.renderWebLink(link, item.name))
      .filter(link => link !== nothing);

    if (!webLinks.length) {
      return mobile ? nothing : html`<span class="emptyValue">—</span>`;
    }

    return html`
      <div
        class="repositoryBrowserGroup"
        ?data-multiple=${webLinks.length > 1}
        role="group"
        aria-label="Repository browsers for ${item.name}"
      >
        ${mobile && webLinks.length > 1
          ? html`<div class="browserGroupLabel">Repository browser</div>`
          : nothing}
        <div
          class=${mobile
            ? 'repositoryChips mobileRepositoryChips'
            : 'repositoryChips'}
        >
          ${webLinks.map((link, index) =>
            index % 2 === 0
              ? html`<div class="browserLinkRow">
                  ${link} ${webLinks[index + 1] ?? nothing}
                </div>`
              : nothing
          )}
        </div>
      </div>
    `;
  }

  private renderViewChangesLink(repo: RepoName) {
    return html`
      <md-assist-chip
        class="repositoryChip"
        label="View All"
        .href=${createSearchUrl({repo})}
        aria-label="View all changes for ${repo}"
        title="View all changes for ${repo}"
        touch-target="none"
      >
        ${this.renderBranchIcon()}
      </md-assist-chip>
    `;
  }

  private renderRepoCreateChangeButton(
    item: ProjectInfoWithName,
    disabled: boolean
  ) {
    let disabledReason: string | undefined;

    if (item.state === RepoState.READ_ONLY) {
      disabledReason = 'This repository is read only';
    } else if (item.state === RepoState.HIDDEN) {
      disabledReason = 'This repository is hidden';
    }

    return html`
      <span class="createChangeAction" title=${ifDefined(disabledReason)}>
        ${this.layoutController?.isDesktop
          ? html`<md-outlined-button
              class="createChangeButton"
              touch-target="none"
              ?disabled=${disabled}
              aria-label="Create change for ${item.name}"
              @click=${() => this.createNewChange(item.name)}
            >
              ${this.renderBranchIcon()} Create Change
            </md-outlined-button>`
          : html`<md-filled-button
              class="createChangeButton"
              touch-target="none"
              ?disabled=${disabled}
              aria-label="Create change for ${item.name}"
              @click=${() => this.createNewChange(item.name)}
            >
              ${this.renderBranchIcon()} Create Change
            </md-filled-button>`}
      </span>
    `;
  }

  private renderWebLink(info: WebLinkInfo, repo: RepoName) {
    const url = getSafeAdminWebLinkUrl(info.url);
    const imageUrl = getSafeAdminWebLinkUrl(info.image_url);
    if (!url || !info.name) return nothing;

    return html`
      <a
        class="repositoryBrowserLink"
        href=${url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="${info.name} for ${repo} (opens in a new tab)"
        title=${info.tooltip ?? info.name}
      >
        ${imageUrl
          ? html` <img src=${imageUrl} alt="" /> `
          : html` <gr-icon icon="open_in_new" aria-hidden="true"></gr-icon> `}
        <span class="browserLinkLabel">${info.name}</span>
      </a>
    `;
  }

  private legacyRenderWebLink(info: WebLinkInfo) {
    return html`<gr-weblink imageAndText .info=${info}></gr-weblink>`;
  }

  private renderCreateRepoDialog() {
    return html`
      <dialog id="createRepoModal" tabindex="-1">
        <gr-dialog
          admin-layout
          id="createDialog"
          class="confirmDialog"
          ?disabled=${!this.newRepoName}
          confirm-label="Create"
          @confirm=${() => this.handleCreateRepo()}
          @cancel=${() => this.handleCloseCreate()}
        >
          <div class="header adminCreateDialogHeader" slot="header">
            <gr-icon icon="add" aria-hidden="true"></gr-icon>
            <div class="adminCreateDialogHeading">
              <h2>Create Repository</h2>
              <p>Configure a new repository.</p>
            </div>
          </div>

          <div class="main" slot="main">
            <gr-create-repo-dialog
              admin-layout
              id="createNewModal"
              @new-repo-name=${() => this.handleNewRepoName()}
            ></gr-create-repo-dialog>
          </div>
        </gr-dialog>
      </dialog>
    `;
  }

  private renderRepoBranchPicker() {
    return html`
      <dialog
        id="createModal"
        tabindex="-1"
        @cancel=${(e: Event) => {
          e.preventDefault();
          this.handleClosePicker();
        }}
      >
        <gr-dialog
          admin-layout
          id="repoBranchPicker"
          confirm-label="Next"
          confirm-icon="chevron_right"
          @confirm=${this.confirmPicker}
          @cancel=${this.handleClosePicker}
          ?disabled=${!this.pickerReady}
        >
          <div class="header adminCreateDialogHeader" slot="header">
            <gr-icon icon="add" aria-hidden="true"></gr-icon>
            <div class="adminCreateDialogHeading">
              <h2>Create Change</h2>
              <p>Select the repository and destination branch.</p>
            </div>
          </div>

          <div class="main" slot="main">
            ${keyed(
              this.pickerKey,
              html`<gr-repo-branch-picker
                admin-layout
                .repo=${this.repo}
                .branch=${this.branch}
                @picker-selection-changed=${(
                  e: CustomEvent<{value: boolean}>
                ) => {
                  this.pickerReady = e.detail.value;
                }}
                @repo-changed=${(e: BindValueChangeEvent) => {
                  this.repo = e.detail.value as RepoName;
                }}
                @branch-changed=${(e: BindValueChangeEvent) => {
                  this.branch = e.detail.value as BranchName;
                }}
              ></gr-repo-branch-picker>`
            )}
          </div>
        </gr-dialog>
      </dialog>
    `;
  }

  private renderCreateChangeDialog() {
    return html`
      <dialog
        id="createChangeModal"
        tabindex="-1"
        @cancel=${(e: Event) => {
          e.preventDefault();
          this.handleCloseCreateChange();
        }}
      >
        <gr-dialog
          admin-layout
          id="createChangeDialog"
          confirm-label="Create"
          ?disabled=${!this.canCreateChange}
          @confirm=${() => this.handleCreateChange()}
          @cancel=${() => this.handleCloseCreateChange()}
        >
          <div class="header adminCreateDialogHeader" slot="header">
            <gr-icon icon="add" aria-hidden="true"></gr-icon>
            <div class="adminCreateDialogHeading">
              <h2>Create Change</h2>
              <p>Create a new change for review.</p>
            </div>
          </div>

          <div class="main" slot="main">
            ${keyed(
              this.changeDialogKey,
              html`
                <gr-create-change-dialog
                  admin-layout
                  id="createNewChangeModal"
                  .repoName=${this.detailsRepo}
                  .branch=${this.detailsBranch ?? ''}
                  @can-create-change=${() => this.handleCanCreateChange()}
                ></gr-create-change-dialog>
              `
            )}
          </div>
          ${this.globalCreate
            ? html`<gr-button
                slot="footer"
                link
                class="pickerBackAction"
                @click=${this.backToPicker}
              >
                <span
                  ><gr-icon icon="chevron_left" aria-hidden="true"></gr-icon
                  >Back</span
                >
              </gr-button>`
            : nothing}
        </gr-dialog>
      </dialog>
    `;
  }

  private renderWebLinks(links: ProjectInfoWithName) {
    const webLinks = links.web_links ? links.web_links : [];
    return webLinks.map(link => this.legacyRenderWebLink(link));
  }

  private handleRepositoryStateChange(e: Event) {
    if (this.projectStatePredicateEnabled !== true) return;
    const target = e.currentTarget as MdOutlinedSelect;
    const status = target.value;
    if (status !== '' && !isRepoState(status)) return;
    const list = this.renderRoot.querySelector<GrListView>('gr-list-view');
    if (!list) return;
    // Use the latest search text, including input pending in the debounce.
    const {name} = parseRepoListFilter(list.filter);
    list.applyFilter(buildRepoListFilter(name, status || null));
  }

  async _paramsChanged() {
    const params = this.params;
    this.loading = true;
    this.filter = params?.filter ?? '';
    this.offset = Number(params?.offset ?? 0);
    return this.modernLayout
      ? await this.getRepos()
      : await this.legacyGetRepos();
  }

  /**
   * Opens the create overlay if the route has a hash 'create'.
   *
   * private but used in test
   */
  maybeOpenCreateModal(params?: AdminViewState) {
    if (params?.openCreateModal) {
      this.createModal?.showModal();
    }
  }

  async getRepos(): Promise<ProjectInfoWithName[] | undefined> {
    const requestId = ++this.reposRequestId;

    this.repos = [];
    this.loading = true;

    let filter = this.filter;
    let offset = this.offset;

    const {name, status: selectedStatus} = parseRepoListFilter(filter);
    let status = selectedStatus;
    this.queryError = undefined;
    this.queryErrorDetails = undefined;

    const isCurrent = () =>
      this.isConnected &&
      requestId === this.reposRequestId &&
      filter === this.filter &&
      offset === this.offset;
    let errorStatus: number | undefined;
    let errorDetails: Promise<string> | undefined;
    try {
      // Both the selector and explicit state predicates can use the index.
      const explicitState = hasStatePredicate(name);
      if (status !== null || explicitState) {
        let enabled = this.projectStatePredicateEnabled;
        if (enabled === undefined) {
          const config = await this.restApiService.getConfig();
          if (!isCurrent()) return undefined;
          enabled =
            this.projectStatePredicateEnabled ??
            (config
              ? config.gerrit?.project_state_predicate_enabled !== false
              : undefined);
          this.projectStatePredicateEnabled = enabled;
        }
        if (enabled === undefined) {
          this.queryError =
            'Unable to load the repository search configuration.';
          this.queryErrorDetails = 'Please try again.';
          return undefined;
        }
        if (!enabled) {
          if (status !== null) {
            // The selector is unavailable. Remove the obsolete URL prefix,
            // preserve the search text, and reset pagination.
            status = null;
            filter = buildRepoListFilter(name, status);
            this.filter = filter;
            offset = 0;
            this.offset = offset;
            const path = createAdminUrl({adminView: AdminChildView.REPOS});
            if (this.isConnected) {
              this.getNavigation().replaceUrl(
                filter ? `${path}/q/filter:${encodeURL(filter)}` : path
              );
            }
            if (!isCurrent()) return undefined;
          }
          if (explicitState) {
            this.queryError =
              'Searching with state: is disabled on this Gerrit server.';
            this.queryErrorDetails =
              'Remove state: from the search and try again.';
            return undefined;
          }
        }
      }

      // The REST service routes native filters; Gerrit validates indexed queries.
      const repos = await this.restApiService.getRepos(
        name,
        this.reposPerPage,
        offset,
        (response, err) => {
          errorStatus = response?.status;
          errorDetails =
            response &&
            (response.status === 400 ||
              response.status === 405 ||
              response.status === 422)
              ? response.text().catch(() => err?.message ?? '')
              : Promise.resolve(err?.message ?? '');
        },
        undefined,
        status
      );
      const details = await errorDetails;
      if (!isCurrent()) return undefined;
      if (!repos || errorDetails !== undefined) {
        const error = formatRepoSearchError(name, details, errorStatus);
        this.queryError = error.message;
        this.queryErrorDetails = error.details;
        return undefined;
      }
      this.repos = repos;
      return repos;
    } catch (e) {
      const details = await errorDetails;
      if (isCurrent()) {
        if (e instanceof RepoSearchError) {
          this.queryError = repoSearchErrorMessage(e.code);
          if (e.code === RepoSearchErrorCode.UNSUPPORTED_HIDDEN_FILTER) {
            this.queryErrorDetails =
              'Use a repository name, prefix: or substring: search.';
          }
          return undefined;
        }
        const error = formatRepoSearchError(
          name,
          details || (e instanceof Error ? e.message : undefined),
          errorStatus
        );
        this.queryError = error.message;
        this.queryErrorDetails = error.details;
      }
      return undefined;
    } finally {
      if (isCurrent()) this.loading = false;
    }
  }

  // private but used in test
  async legacyGetRepos() {
    this.repos = [];

    // We save the filter before getting the repos
    // and then we check the value hasn't changed aftwards.
    const filter = this.filter;

    const repos = await this.restApiService.getRepos(
      this.filter,
      this.reposPerPage,
      this.offset
    );

    // Late response.
    if (filter !== this.filter || !repos) return;

    this.repos = repos;
    this.loading = false;

    return repos;
  }

  private async refreshReposList() {
    this.restApiService.invalidateReposCache();
    return this.modernLayout
      ? await this.getRepos()
      : await this.legacyGetRepos();
  }

  async handleCreateRepo() {
    await this.createNewModal?.handleCreateRepo();
    await this.refreshReposList();
  }

  handleCloseCreate() {
    this.createRepoModal?.close();
  }

  handleCreateClicked() {
    this.createRepoModal?.showModal();
    this.createNewModal?.focus();
  }

  computeLoadingClass(loading: boolean) {
    return loading ? 'loading' : '';
  }

  private handleNewRepoName() {
    if (!this.createNewModal) return;

    this.newRepoName = this.createNewModal.nameChanged;
  }

  private async createNewChange(repo?: RepoName) {
    if (!this.loggedIn || this.openingChangeDialog) return;

    assertIsDefined(this.createModal, 'createModal');
    assertIsDefined(this.createChangeModal, 'createChangeModal');
    if (this.createModal.open || this.createChangeModal.open) return;

    if (repo) {
      const repository = this.repos.find(item => item.name === repo);

      if (
        repository?.state === RepoState.READ_ONLY ||
        repository?.state === RepoState.HIDDEN
      ) {
        return;
      }
    }

    this.openingChangeDialog = true;
    try {
      this.repo = repo;
      this.branch = '' as BranchName;
      this.pickerReady = false;
      this.globalCreate = !repo;
      this.detailsRepo = repo;
      this.detailsBranch = undefined;
      this.canCreateChange = false;
      this.pickerKey++;
      this.changeDialogKey++;

      await this.updateComplete;
      if (!this.isConnected) return;

      if (repo) {
        this.createChangeModal.showModal();
        await this.createNewChangeModal?.updateComplete;
        if (this.createChangeModal.open) this.createNewChangeModal?.focus();
      } else {
        this.createModal.showModal();
      }
    } finally {
      this.openingChangeDialog = false;
    }
  }

  private legacyCreateNewChange() {
    assertIsDefined(this.createModal, 'createModal');
    assertIsDefined(this.createNewChangeModal, 'createNewChangeModal');
    this.createModal.showModal();
  }

  private handleCreateChange() {
    assertIsDefined(this.createNewChangeModal, 'createNewChangeModal');
    this.createNewChangeModal.handleCreateChange();
    this.handleCloseCreateChange();
  }

  private handleCloseCreateChange() {
    assertIsDefined(this.createChangeModal, 'createChangeModal');
    this.createChangeModal.close();
    this.repo = '' as RepoName;
    this.branch = '' as BranchName;
    this.pickerReady = false;
    this.globalCreate = false;
    this.detailsRepo = undefined;
    this.detailsBranch = undefined;
    if (this.modernLayout) {
      this.canCreateChange = false;
    }
  }

  private handleClosePicker() {
    assertIsDefined(this.createModal, 'createModal');

    this.createModal.close();

    this.repo = '' as RepoName;
    this.branch = '' as BranchName;
    this.pickerReady = false;
    this.globalCreate = false;
    this.detailsRepo = undefined;
    this.detailsBranch = undefined;
  }

  private handleCanCreateChange() {
    assertIsDefined(this.createNewChangeModal, 'createNewChangeModal');

    this.canCreateChange =
      !!this.createNewChangeModal.repoName &&
      !!this.createNewChangeModal.branch &&
      !!this.createNewChangeModal.subject;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gr-repo-list': GrRepoList;
  }
}
