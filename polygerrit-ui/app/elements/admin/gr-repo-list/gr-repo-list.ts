/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../shared/gr-icon/gr-icon';
import '../../shared/gr-dialog/gr-dialog';
import '../../shared/gr-repo-branch-picker/gr-repo-branch-picker';
import '../gr-create-repo-dialog/gr-create-repo-dialog';
import '../gr-create-change-dialog/gr-create-change-dialog';
import '@material/web/button/outlined-button';
import '@material/web/chips/assist-chip';
import '@material/web/chips/chip-set';
import '@material/web/select/outlined-select';
import '@material/web/select/select-option';
import type {MdOutlinedSelect} from '@material/web/select/outlined-select';
import {
  GrListView,
  ListFilterCodec,
  ListLayoutController,
} from '../../shared/gr-list-view/gr-list-view';
import {
  BranchName,
  ProjectInfoWithName,
  RepoName,
  WebLinkInfo,
} from '../../../types/common';
import {GrCreateRepoDialog} from '../gr-create-repo-dialog/gr-create-repo-dialog';
import {RepoState} from '../../../constants/constants';
import {RepoListStatus} from '../../../services/gr-rest-api/gr-rest-api';
import {fireServerError, fireTitleChange} from '../../../utils/event-util';
import {getAppContext} from '../../../services/app-context';
import {sharedStyles} from '../../../styles/shared-styles';
import {materialStyles} from '../../../styles/gr-material-styles';
import {css, html, LitElement, nothing, PropertyValues} from 'lit';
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
import {subscribe} from '../../lit/subscription-controller';
import {resolve} from '../../../models/dependency';
import {assertIsDefined} from '../../../utils/common-util';
import {getDocUrl} from '../../../utils/url-util';
import {configModelToken} from '../../../models/config/config-model';
import {GrCreateChangeDialog} from '../gr-create-change-dialog/gr-create-change-dialog';
import {BindValueChangeEvent} from '../../../types/events';

const REPO_FILTER_PREFIX = 'repo-status:';
const REPO_STATUS_OPTIONS: readonly {
  value: RepoListStatus;
  label: string;
  className: string;
}[] = [
  {value: 'all', label: 'Non-hidden', className: 'all'},
  {value: RepoState.ACTIVE, label: 'Active', className: 'active'},
  {value: RepoState.READ_ONLY, label: 'Read only', className: 'readOnly'},
  {value: RepoState.HIDDEN, label: 'Hidden', className: 'hidden'},
];
interface RepoListFilter {
  name: string;
  status: RepoListStatus;
}
function isRepoListStatus(value: unknown): value is RepoListStatus {
  return (
    value === 'all' ||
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
      if (isRepoListStatus(status))
        return {name: value.slice(separator + 1), status};
    }
  }
  return {name: filter, status: 'all'};
}
export function buildRepoListFilter(
  name: string,
  status: RepoListStatus
): string {
  if (status === 'all' && !name.startsWith(REPO_FILTER_PREFIX)) {
    return name;
  }
  return `${REPO_FILTER_PREFIX}${status}:${name}`;
}

const STATE_FILTER_DISABLED_MESSAGE =
  'Filtering repositories by state is disabled on this Gerrit instance.';

const PROJECT_SEARCH_OPERATORS = new Set([
  'name',
  'prefix',
  'substring',
  'parent',
  'inname',
  'description',
  'state',
  'is',
  'limit',
]);

/**
 * Catch common incomplete or unsupported project queries before sending them.
 * Gerrit remains responsible for parsing and validating the complete query.
 */
export function validateRepoListQuery(
  filter: string,
  status?: RepoListStatus,
  projectStatePredicateEnabled = true
): string | undefined {
  if (!filter.includes(':')) return undefined;
  if (
    ['state:active', 'state:read-only', 'state:hidden'].includes(
      filter.trim().toLowerCase()
    )
  ) {
    return projectStatePredicateEnabled
      ? undefined
      : STATE_FILTER_DISABLED_MESSAGE;
  }
  // Keep quoted phrases intact (Gerrit accepts double quotes and braces).
  const tokens =
    filter.match(/"[^"]*"|\{[^{}]*\}|[():]|[^\s"{}():]+|\S/g) ?? [];
  const isValue = (token?: string): token is string =>
    !!token &&
    ![':', '(', ')', 'AND', 'OR', 'NOT', '-', '"', '{', '}'].includes(token);
  const unquote = (value: string) =>
    value.startsWith('"') || value.startsWith('{') ? value.slice(1, -1) : value;
  let depth = 0;
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token === '"' || token === '{' || token === '}') {
      return 'Complete the quoted search value.';
    }
    if (token === '(') {
      depth++;
      continue;
    }
    if (token === ')') {
      if (--depth < 0) return 'Check the parentheses in the search query.';
      continue;
    }
    if (token === ':') {
      return 'Enter a search operator before the colon, such as name:gerrit.';
    }
    if (tokens[i + 1] !== ':') continue;

    const operator = token.replace(/^-/, '');
    if (operator.toLowerCase() === 'state' && !projectStatePredicateEnabled) {
      return STATE_FILTER_DISABLED_MESSAGE;
    }
    if (!PROJECT_SEARCH_OPERATORS.has(operator)) {
      return `Unsupported project search operator: ${operator}.`;
    }

    // An unquoted field value can itself contain colons (for example a URL).
    // Consume the complete value, rather than treating each colon as a new
    // search operator.
    i += 2;
    if (!isValue(tokens[i])) return `Enter a value for ${operator}:`;
    let value = unquote(tokens[i]);
    if (!value.trim()) return `Enter a value for ${operator}:`;
    while (tokens[i + 1] === ':') {
      i += 2;
      if (!isValue(tokens[i])) return `Complete the value for ${operator}:`;
      value += `:${unquote(tokens[i])}`;
    }

    if (operator === 'state') {
      if (value.toLowerCase() === 'hidden') {
        return 'Use state:hidden on its own, or select Hidden from the status dropdown for a name search.';
      }
      if (!['active', 'read-only', 'read_only'].includes(value.toLowerCase())) {
        return 'Use state:active, state:read-only or state:hidden.';
      }
    }
    if (operator === 'is' && value !== 'visible') {
      return 'The supported is: value is visible.';
    }
    if (operator === 'limit' && !/^\d+$/.test(value)) {
      return 'Enter a whole number for limit:.';
    }
  }
  if (depth !== 0) return 'Complete the parentheses in the search query.';
  if (['AND', 'OR', 'NOT', '-'].includes(tokens[tokens.length - 1])) {
    return 'Complete the search expression.';
  }
  if (
    status === RepoState.HIDDEN &&
    !filter.trim().startsWith('state:') &&
    !/^(name|prefix|substring):(?:"([^"]+)"|\{([^{}]+)\}|([^\s"{}():]+))$/.test(
      filter.trim()
    )
  ) {
    return 'Hidden repositories support name:, prefix: and substring: searches only.';
  }
  return undefined;
}

declare global {
  interface HTMLElementTagNameMap {
    'gr-repo-list': GrRepoList;
  }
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

  @state() private queryError?: string;

  @state() private projectStatePredicateEnabled?: boolean;

  // private but used in test
  @state() docsBaseUrl = '';

  @state() private loggedIn = false;

  @state() private canCreateChange = false;

  @state() private changeDialogKey = 0;

  // Used to create a change.
  @state() private repo?: RepoName;

  // Used to create a change.
  @state() private branch = '' as BranchName;

  private readonly repoFilterCodec: ListFilterCodec = {
    decode: filter => parseRepoListFilter(filter).name,
    encode: (text, filter) =>
      buildRepoListFilter(
        text,
        this.projectStatePredicateEnabled !== false
          ? parseRepoListFilter(filter).status
          : 'all'
      ),
  };

  private reposRequestId = 0;

  private readonly restApiService = getAppContext().restApiService;

  private readonly getUserModel = resolve(this, userModelToken);

  private readonly getConfigModel = resolve(this, configModelToken);

  constructor() {
    super();

    new ListLayoutController(this);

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

    subscribe(
      this,
      () => this.getConfigModel().serverConfig$,
      config => {
        // Older servers may omit the flag; the server setting defaults to true.
        this.projectStatePredicateEnabled = config
          ? config.gerrit?.project_state_predicate_enabled !== false
          : undefined;
      }
    );

    subscribe(
      this,
      () => this.getConfigModel().docsBaseUrl$,
      docsBaseUrl => (this.docsBaseUrl = docsBaseUrl)
    );
  }

  override connectedCallback() {
    super.connectedCallback();

    fireTitleChange('Repos');

    this.maybeOpenCreateModal(this.params);
  }

  static override get styles() {
    return [
      materialStyles,
      sharedStyles,
      modalStyles,
      css`
        :host {
          --repo-list-inline-padding: 28px;
          --repo-list-surface: var(--background-color-primary);
          --repo-list-accent: var(--link-color);
          --repo-list-divider: var(--border-color);

          --repo-card-radius: 12px;

          --repo-status-active-color: #318653;
          --repo-status-read-only-color: #b7842c;
          --repo-status-hidden-color: var(--deemphasized-text-color);

          --repo-list-header-surface: color-mix(
            in srgb,
            var(--repo-list-surface) 94%,
            var(--primary-text-color)
          );

          --repo-list-hover-surface: color-mix(
            in srgb,
            var(--repo-list-surface) 97%,
            var(--primary-text-color)
          );

          --repo-list-pressed-surface: color-mix(
            in srgb,
            var(--repo-list-surface) 92%,
            var(--repo-list-accent)
          );

          --repo-list-shadow: 0 1px 3px
            color-mix(in srgb, var(--primary-text-color) 12%, transparent);

          box-sizing: border-box;
          display: block;
          max-width: 100%;
          min-width: 0;
          padding: 32px var(--repo-list-inline-padding) 24px;
        }

        /* Page heading */

        .pageHeading {
          align-items: start;
          display: grid;
          gap: 4px var(--spacing-m);
          grid-template-columns: auto minmax(0, 1fr);
          min-width: 0;
        }

        .pageHeading > gr-icon {
          --gr-icon-size: 28px;

          color: var(--primary-text-color);
          grid-column: 1;
          grid-row: 1;
          margin-block-start: 3px;
        }

        .pageHeading h1,
        .pageHeading p {
          grid-column: 2;
          margin: 0;
          min-width: 0;
        }

        .pageHeading h1 {
          color: var(--primary-text-color);
          font-size: 26px;
          font-weight: var(--font-weight-bold, 700);
          grid-row: 1;
          line-height: 34px;
        }

        .pageHeading p {
          color: var(--deemphasized-text-color);
          font-size: 14px;
          grid-row: 2;
          line-height: 20px;
        }

        /* Git branch icon */

        .branchIcon {
          color: var(--repo-list-accent);
          display: inline-block;
          flex-shrink: 0;
          height: 18px;
          vertical-align: middle;
          width: 18px;
        }

        md-outlined-button[disabled] .branchIcon {
          color: var(--deemphasized-text-color);
        }

        /* Create Change buttons */

        #createChangeButton,
        .createChangeButton {
          --md-outlined-button-container-shape: 9px;
          --md-outlined-button-outline-color: var(--repo-list-divider);

          --md-outlined-button-label-text-color: var(--repo-list-accent);
          --md-outlined-button-hover-label-text-color: var(--repo-list-accent);
          --md-outlined-button-focus-label-text-color: var(--repo-list-accent);
          --md-outlined-button-pressed-label-text-color: var(
            --repo-list-accent
          );

          --md-outlined-button-icon-color: var(--repo-list-accent);
          --md-outlined-button-hover-icon-color: var(--repo-list-accent);
          --md-outlined-button-focus-icon-color: var(--repo-list-accent);
          --md-outlined-button-pressed-icon-color: var(--repo-list-accent);
          --md-outlined-button-disabled-icon-color: var(
            --deemphasized-text-color
          );

          --md-outlined-button-hover-state-layer-color: var(--repo-list-accent);
          --md-outlined-button-pressed-state-layer-color: var(
            --repo-list-accent
          );

          --md-outlined-button-label-text-font: var(--font-family);
          --md-outlined-button-label-text-weight: var(--font-weight-medium);
          --md-outlined-button-icon-size: 18px;

          background-color: var(--repo-list-surface);
          border-radius: 9px;
          box-shadow: var(--repo-list-shadow);
          color: var(--repo-list-accent);
          white-space: nowrap;
        }

        #createChangeButton {
          --md-outlined-button-container-height: var(
            --list-button-height,
            44px
          );
          --md-outlined-button-container-shape: 10px;
          --md-outlined-button-label-text-size: 14px;
          --md-outlined-button-leading-space: 18px;
          --md-outlined-button-trailing-space: 18px;
          --md-outlined-button-with-icon-leading-space: 16px;

          border-radius: 10px;
        }

        #createChangeButton[hidden] {
          display: none;
        }

        .createChangeAction {
          display: inline-flex;
          max-width: 100%;
        }

        .createChangeButton {
          --md-outlined-button-container-height: 34px;
          --md-outlined-button-label-text-size: 13px;
          --md-outlined-button-leading-space: 12px;
          --md-outlined-button-trailing-space: 12px;
          --md-outlined-button-with-icon-leading-space: 10px;

          max-width: 100%;
        }

        .createChangeButton[disabled] {
          box-shadow: none;
          color: var(--deemphasized-text-color);
          opacity: 0.65;
        }

        /* Desktop repository table */

        .genericList {
          background-color: var(--repo-list-surface);
          border-collapse: collapse;
          border-spacing: 0;
          box-sizing: border-box;
          min-width: 780px;
          table-layout: fixed;
          width: 100%;
        }

        .genericList th,
        .genericList td {
          box-sizing: border-box;
          min-width: 0;
          padding: 10px 16px;
          text-align: start;
          vertical-align: middle;
        }

        .genericList th {
          background-color: var(--repo-list-header-surface);
          color: var(--primary-text-color);
          font-size: 13px;
          font-weight: var(--font-weight-medium);
          line-height: 20px;
          overflow-wrap: anywhere;
          padding-block: 14px;
        }

        .genericList td {
          border-block-end: 1px solid var(--repo-list-divider);
          color: var(--primary-text-color);
          font-size: 14px;
          line-height: 20px;
          overflow-wrap: anywhere;
        }

        :host([desktop-layout]) .genericList tbody tr.table:hover {
          background-color: var(--repo-list-hover-surface);
        }

        .genericList th.name {
          width: 22%;
        }

        .genericList th.status {
          width: 112px;
        }

        .genericList th.repositoryBrowser {
          width: 24%;
        }

        .genericList th.changesLink {
          width: 116px;
        }

        .genericList th.actions {
          width: 184px;
        }

        .genericList td.actions {
          text-align: end;
        }

        .genericList td.description {
          font-size: 13px;
          line-height: 20px;
        }

        /* Repository name */

        .repoNameContent {
          align-items: flex-start;
          display: flex;
          gap: var(--spacing-m);
          min-width: 0;
        }

        .repoNameContent > gr-icon {
          --gr-icon-size: 22px;

          color: var(--primary-text-color);
          flex-shrink: 0;
        }

        .repoNameDetails {
          flex: 1 1 auto;
          min-width: 0;
        }

        .repoNameLink {
          color: var(--primary-text-color);
          font-size: 14px;
          font-weight: var(--font-weight-medium);
          line-height: 22px;
          max-width: 100%;
          min-width: 0;
          overflow-wrap: anywhere;
          text-decoration: none;
        }

        .repoNameLink:hover {
          text-decoration: underline;
        }

        .repoChevron {
          display: none;
        }

        /* Repository status filter */

        .statusFilter {
          --md-outlined-select-text-field-container-shape: var(
            --list-button-radius
          );
          --md-outlined-select-text-field-outline-color: var(--border-color);
          --md-outlined-select-text-field-hover-outline-color: var(
            --deemphasized-text-color
          );
          --md-outlined-select-text-field-focus-outline-color: var(
            --list-accent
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
            --font-weight-normal,
            400
          );
          --md-outlined-select-text-field-trailing-icon-color: var(
            --primary-text-color
          );
          --md-outlined-select-text-field-hover-trailing-icon-color: var(
            --primary-text-color
          );
          --md-outlined-select-text-field-focus-trailing-icon-color: var(
            --list-accent
          );
          --md-outlined-select-text-field-trailing-icon-size: 20px;
          --md-outlined-field-top-space: calc(
            (var(--list-filter-height) - 20px) / 2
          );
          --md-outlined-field-bottom-space: calc(
            (var(--list-filter-height) - 20px) / 2
          );
          --md-outlined-field-leading-space: 12px;
          --md-outlined-field-content-space: 8px;
          --md-outlined-field-with-trailing-content-trailing-space: 10px;
          --md-sys-color-primary: var(--list-accent);
          --md-sys-color-on-surface: var(--primary-text-color);
          --md-sys-color-on-surface-variant: var(--deemphasized-text-color);
          --md-sys-color-surface: var(--list-surface);
          --md-sys-color-surface-container: var(--list-surface);
          --md-sys-color-secondary-container: var(--list-selected-surface);
          --md-sys-color-on-secondary-container: var(--list-accent);
          background-color: var(--list-surface);
          border-radius: var(--list-button-radius);
          box-sizing: border-box;
          flex: 0 0 auto;
          height: var(--list-filter-height);
          min-width: 0;
          width: 168px;
        }
        .statusFilter::part(field) {
          height: 100%;
        }
        .statusFilter[data-filtered] {
          --md-outlined-select-text-field-outline-color: var(--list-accent);
          --md-outlined-select-text-field-hover-outline-color: var(
            --list-accent
          );
          --md-outlined-select-text-field-input-text-color: var(--list-accent);
          --md-outlined-select-text-field-hover-input-text-color: var(
            --list-accent
          );
          --md-outlined-select-text-field-focus-input-text-color: var(
            --list-accent
          );
          --md-outlined-select-text-field-trailing-icon-color: var(
            --list-accent
          );
          --md-outlined-select-text-field-hover-trailing-icon-color: var(
            --list-accent
          );
          --md-outlined-select-text-field-input-text-weight: var(
            --font-weight-medium
          );
        }
        .statusFilter::part(menu) {
          --md-menu-container-color: var(--list-surface);
          --md-menu-container-shape: 10px;
        }
        .statusFilter md-select-option {
          --md-menu-item-label-text-color: var(--primary-text-color);
          --md-menu-item-label-text-font: var(--font-family);
          --md-menu-item-label-text-size: 13px;
          --md-menu-item-label-text-line-height: 20px;
          --md-menu-item-one-line-container-height: 44px;
        }
        .statusOption {
          align-items: center;
          display: flex;
          gap: 10px;
          white-space: nowrap;
        }
        .statusDot {
          background-color: var(--repo-status-hidden-color);
          border-radius: 50%;
          flex: 0 0 auto;
          height: 8px;
          width: 8px;
        }
        .statusDot.all {
          visibility: hidden;
        }
        .statusDot.active {
          background-color: var(--repo-status-active-color);
        }
        .statusDot.readOnly {
          background-color: var(--repo-status-read-only-color);
        }
        .statusDot.hidden {
          background-color: var(--repo-status-hidden-color);
        }
        :host(:not([desktop-layout])) .statusFilter {
          --md-outlined-select-text-field-input-text-size: 12px;
          --md-outlined-select-text-field-trailing-icon-size: 18px;
          --md-outlined-field-leading-space: 10px;
          --md-outlined-field-content-space: 6px;
          --md-outlined-field-with-trailing-content-trailing-space: 8px;
          width: 130px;
        }
        :host([narrow-layout]) .statusFilter {
          width: 124px;
        }
        :host([very-narrow-layout]) .statusFilter {
          width: 100%;
        }

        /* Repository status */

        .repoStatus {
          --repo-status-color: var(--deemphasized-text-color);

          align-items: center;
          background-color: color-mix(
            in srgb,
            var(--repo-status-color) 14%,
            var(--repo-list-surface)
          );
          border-radius: 999px;
          color: var(--primary-text-color);
          display: inline-flex;
          font-size: 12px;
          font-weight: var(--font-weight-medium);
          gap: 5px;
          line-height: 20px;
          padding: 2px 7px;
          white-space: nowrap;
        }

        .repoStatus::before {
          background-color: var(--repo-status-color);
          border-radius: 50%;
          content: '';
          flex: 0 0 auto;
          height: 8px;
          width: 8px;
        }

        .repoStatus.active {
          --repo-status-color: var(--repo-status-active-color);
        }

        .repoStatus.readOnly {
          --repo-status-color: var(--repo-status-read-only-color);
        }

        .repoStatus.hidden {
          --repo-status-color: var(--repo-status-hidden-color);
        }

        .repoStatus.unknown {
          --repo-status-color: var(--deemphasized-text-color);
        }

        /* Repository navigation chips */

        .desktopBrowserLinks {
          max-width: 100%;
          min-width: 0;
        }

        .repositoryChips {
          align-items: center;
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          max-width: 100%;
          min-width: 0;
        }

        .repositoryChip {
          --md-assist-chip-container-height: 30px;
          --md-assist-chip-container-shape: 7px;

          --md-assist-chip-outline-color: var(--repo-list-divider);
          --md-assist-chip-focus-outline-color: var(--repo-list-accent);

          --md-assist-chip-label-text-color: var(--repo-list-accent);
          --md-assist-chip-hover-label-text-color: var(--repo-list-accent);
          --md-assist-chip-focus-label-text-color: var(--repo-list-accent);
          --md-assist-chip-pressed-label-text-color: var(--repo-list-accent);

          --md-assist-chip-leading-icon-color: var(--repo-list-accent);
          --md-assist-chip-hover-leading-icon-color: var(--repo-list-accent);
          --md-assist-chip-focus-leading-icon-color: var(--repo-list-accent);
          --md-assist-chip-pressed-leading-icon-color: var(--repo-list-accent);

          --md-assist-chip-hover-state-layer-color: var(--repo-list-accent);
          --md-assist-chip-pressed-state-layer-color: var(--repo-list-accent);

          --md-assist-chip-label-text-font: var(--font-family);
          --md-assist-chip-label-text-size: 12px;
          --md-assist-chip-label-text-weight: var(--font-weight-medium);
          --md-assist-chip-label-text-line-height: 18px;

          --md-assist-chip-icon-size: 16px;
          --md-assist-chip-icon-label-space: 5px;
          --md-assist-chip-leading-space: 10px;
          --md-assist-chip-trailing-space: 10px;
          --md-assist-chip-with-leading-icon-leading-space: 8px;

          --md-sys-color-secondary: var(--repo-list-accent);

          background-color: var(--repo-list-surface);
          border-radius: 7px;
          box-sizing: border-box;
          color: var(--repo-list-accent);
          flex: 0 0 auto;
          max-width: 100%;
          min-width: 0;
        }

        .repositoryChip > [slot='icon'] {
          margin-inline-end: var(--md-assist-chip-icon-label-space);
        }

        .repositoryChip gr-icon {
          --gr-icon-size: 16px;

          color: var(--repo-list-accent);
          flex-shrink: 0;
        }

        .repositoryChip img,
        .repositoryChip .branchIcon {
          flex-shrink: 0;
          height: 16px;
          object-fit: contain;
          width: 16px;
        }

        .mobileActionRow {
          display: none;
        }

        .emptyValue {
          color: var(--deemphasized-text-color);
        }

        /* Keyboard navigation */

        a:focus-visible {
          border-radius: 4px;
          outline: 2px solid var(--repo-list-accent);
          outline-offset: 2px;
        }

        /* Loading and empty states */

        .genericList .loadingMsg td,
        .genericList .emptyRow td {
          color: var(--deemphasized-text-color);
          padding: 32px 16px;
          text-align: center;
        }

        .genericList tbody.loading,
        .genericList .loadingMsg:not(.loading) {
          display: none;
        }

        /*
         * Compact desktop layout.
         * Equivalent to the previous 53em < width <= 70em.
         */

        :host([compact-desktop-layout]) {
          --repo-list-inline-padding: 16px;
        }

        :host([compact-desktop-layout]) .genericList th,
        :host([compact-desktop-layout]) .genericList td {
          padding-inline: 10px;
        }

        :host([compact-desktop-layout]) .genericList th.status {
          width: 100px;
        }

        :host([compact-desktop-layout]) .genericList th.repositoryBrowser {
          width: 22%;
        }

        :host([compact-desktop-layout]) .genericList th.changesLink {
          width: 106px;
        }

        :host([compact-desktop-layout]) .genericList th.actions {
          width: 150px;
        }

        :host([compact-desktop-layout]) .createChangeButton {
          --md-outlined-button-label-text-size: 12px;
          --md-outlined-button-leading-space: 8px;
          --md-outlined-button-trailing-space: 8px;
          --md-outlined-button-with-icon-leading-space: 8px;
        }

        :host([compact-desktop-layout]) .repositoryChips {
          gap: 6px;
        }

        :host([compact-desktop-layout]) .repositoryChip {
          --md-assist-chip-label-text-size: 11px;
          --md-assist-chip-leading-space: 8px;
          --md-assist-chip-trailing-space: 8px;
          --md-assist-chip-with-leading-icon-leading-space: 6px;
        }

        :host([compact-desktop-layout]) .repoNameContent {
          gap: var(--spacing-s);
        }

        :host([compact-desktop-layout]) .pageHeading h1 {
          font-size: 24px;
        }

        :host([compact-desktop-layout]) #createChangeButton {
          --md-outlined-button-label-text-size: 12px;
          --md-outlined-button-leading-space: 12px;
          --md-outlined-button-trailing-space: 12px;
        }

        /*
         * Mobile layout.
         *
         * No viewport-width media queries are used.
         */

        :host(:not([desktop-layout])) {
          --repo-list-inline-padding: 12px;

          padding: 0 var(--repo-list-inline-padding) 16px;
        }

        :host(:not([desktop-layout])) .pageHeading {
          column-gap: 10px;
        }

        :host(:not([desktop-layout])) .pageHeading > gr-icon {
          --gr-icon-size: 24px;
        }

        :host(:not([desktop-layout])) .pageHeading h1 {
          font-size: 24px;
          line-height: 32px;
        }

        :host(:not([desktop-layout])) .pageHeading p {
          font-size: 13px;
          line-height: 18px;
        }

        :host(:not([desktop-layout])) #createChangeButton {
          --md-outlined-button-label-text-size: 12px;
          --md-outlined-button-leading-space: 12px;
          --md-outlined-button-trailing-space: 12px;
          --md-outlined-button-with-icon-leading-space: 10px;

          flex: 0 0 auto;
        }

        /* Mobile repository cards */

        :host(:not([desktop-layout])) .genericList,
        :host(:not([desktop-layout])) .genericList tbody {
          background-color: transparent;
          display: block;
          max-width: 100%;
          min-width: 0;
          width: 100%;
        }

        :host(:not([desktop-layout])) .genericList {
          container: repo-mobile-list / inline-size;
        }

        :host(:not([desktop-layout])) .genericList tbody.loading,
        :host(:not([desktop-layout])) .genericList thead {
          display: none;
        }

        :host(:not([desktop-layout])) .genericList tr.table {
          --repo-card-radius: 12px;
          --repo-card-icon-size: 34px;
          --repo-card-padding: 10px;
          --repo-card-icon-gap: 9px;
          --repo-card-text-inset: calc(
            var(--repo-card-icon-size) + var(--repo-card-icon-gap)
          );
          --repo-card-description-row: 2;
          --repo-card-actions-row: 3;

          align-items: start;
          background-color: var(--repo-list-surface);
          border: 1px solid var(--repo-list-divider);
          border-radius: var(--repo-card-radius);
          box-shadow: var(--repo-list-shadow);
          box-sizing: border-box;
          column-gap: 8px;
          cursor: pointer;
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto 18px;
          isolation: isolate;
          margin-block-end: 8px;
          max-width: 100%;
          min-width: 0;
          padding: var(--repo-card-padding);
          position: relative;
          row-gap: 4px;
          transition: background-color 120ms ease, border-color 120ms ease;
          width: 100%;
        }

        :host(:not([desktop-layout]))
          .genericList
          tr.table:has(td.description[data-empty]) {
          --repo-card-actions-row: 2;
        }

        :host(:not([desktop-layout])) .genericList tr.table:last-child {
          margin-block-end: 0;
        }

        :host(:not([desktop-layout])) .genericList tr.table td {
          border: none;
          box-sizing: border-box;
          display: block;
          max-width: 100%;
          min-width: 0;
          padding: 0;
          text-align: start;
          white-space: normal;
          width: auto;
        }

        /* Mobile repository name */

        :host(:not([desktop-layout])) .genericList tr.table td.name {
          grid-column: 1;
          grid-row: 1;
          order: 0;
          position: static;
        }

        :host(:not([desktop-layout])) .repoNameContent {
          align-items: flex-start;
          gap: var(--repo-card-icon-gap);
          min-width: 0;
          padding-inline-start: var(--repo-card-text-inset);
          position: static;
        }

        :host(:not([desktop-layout])) .repoNameContent > gr-icon {
          --gr-icon-size: 22px;

          align-items: center;
          background-color: color-mix(
            in srgb,
            var(--repo-list-accent) 12%,
            var(--repo-list-surface)
          );
          border-radius: 10px;
          color: var(--repo-list-accent);
          display: inline-flex;
          font-size: 22px;
          height: var(--repo-card-icon-size);
          inset-block-start: var(--repo-card-padding);
          inset-inline-start: var(--repo-card-padding);
          justify-content: center;
          pointer-events: none;
          position: absolute;
          width: var(--repo-card-icon-size);
        }

        :host(:not([desktop-layout])) .repoNameDetails {
          flex: 1 1 0;
          min-width: 0;
          position: static;
        }

        :host(:not([desktop-layout])) .repoNameLink {
          display: block;
          width: fit-content;
          font-size: 15px;
          font-weight: var(--font-weight-bold, 700);
          line-height: 22px;
          min-width: 0;
          overflow-wrap: anywhere;
          position: static;
          white-space: normal;
          word-break: normal;
        }

        :host(:not([desktop-layout])) .repoNameLink span {
          display: block;
          max-width: 100%;
          min-width: 0;
          overflow-wrap: anywhere;
          white-space: normal;
          word-break: normal;
        }

        /* Stretch the native repository link over the entire mobile card.
         * Individual navigation chips and buttons sit above this link.
         */
        :host(:not([desktop-layout])) .repoNameLink::after {
          border-radius: var(--repo-card-radius);
          content: '';
          cursor: pointer;
          inset: 0;
          position: absolute;
          z-index: 1;
          -webkit-tap-highlight-color: transparent;
        }

        :host(:not([desktop-layout])) .repoNameLink:hover {
          text-decoration: none;
        }

        :host(:not([desktop-layout])) .repoNameLink:focus-visible {
          outline: none;
        }

        :host(:not([desktop-layout])) .repoNameLink:focus-visible::after {
          outline: 2px solid var(--repo-list-accent);
          outline-offset: -2px;
        }

        :host(:not([desktop-layout]))
          .genericList
          tr.table:has(.repoNameLink:active) {
          background-color: var(--repo-list-pressed-surface);
          border-color: var(--repo-list-accent);
        }

        /* Mobile repository status */

        :host(:not([desktop-layout])) .genericList tr.table td.status {
          align-self: start;
          grid-column: 2;
          grid-row: 1;
          justify-self: end;
          order: 1;
          padding-block-start: 0;
        }

        :host(:not([desktop-layout])) .repoStatus {
          font-size: 11px;
          gap: 6px;
          line-height: 20px;
        }

        :host(:not([desktop-layout])) .repoStatus::before {
          height: 7px;
          width: 7px;
        }

        /* Mobile repository chevron */

        :host(:not([desktop-layout])) .repoChevron {
          --gr-icon-size: 20px;

          color: var(--primary-text-color);
          display: block;
          inset-block-start: calc(var(--repo-card-padding) + 2px);
          inset-inline-end: var(--repo-card-padding);
          margin: 0;
          pointer-events: none;
          position: absolute;
          z-index: 2;
        }

        :host(:not([desktop-layout]))
          .genericList
          tr.table:has(.repoNameLink:active)
          .repoChevron {
          color: var(--repo-list-accent);
        }

        /* Mobile description */

        :host(:not([desktop-layout])) .genericList tr.table td.description {
          color: var(--deemphasized-text-color);
          font-size: 12px;
          grid-column: 1 / 3;
          grid-row: var(--repo-card-description-row);
          line-height: 18px;
          order: 2;
          overflow-wrap: anywhere;
          padding-inline-start: var(--repo-card-text-inset);
        }

        :host(:not([desktop-layout]))
          .genericList
          tr.table
          td.description[data-empty] {
          display: none;
        }

        /* Mobile navigation chips */

        :host(:not([desktop-layout]))
          .genericList
          tr.table
          td.repositoryBrowser {
          align-self: center;
          grid-column: 1 / -1;
          grid-row: var(--repo-card-actions-row);
          order: 3;
          margin-block-start: 4px;
          padding-inline-start: var(--repo-card-text-inset);
        }

        :host(:not([desktop-layout])) .mobileActionRow {
          align-items: center;
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          min-width: 0;
        }

        :host(:not([desktop-layout])) .genericList tr.table td.changesLink,
        :host(:not([desktop-layout])) .genericList tr.table td.actions {
          display: none;
        }

        :host(:not([desktop-layout])) .desktopBrowserLinks {
          display: none;
        }

        :host(:not([desktop-layout])) .mobileRepositoryChips {
          display: flex;
          flex: 0 1 auto;
          position: static;
        }

        :host(:not([desktop-layout])) .repositoryChips {
          align-items: center;
          flex-wrap: wrap;
          gap: 6px 4px;
          max-width: 100%;
          min-width: 0;
          padding-block: 0;
        }

        :host(:not([desktop-layout])) .repositoryChip {
          --md-assist-chip-container-height: 28px;
          --md-assist-chip-container-shape: 8px;
          --md-assist-chip-label-text-size: 11px;
          --md-assist-chip-icon-size: 14px;
          --md-assist-chip-icon-label-space: 3px;
          --md-assist-chip-leading-space: 4px;
          --md-assist-chip-trailing-space: 4px;
          --md-assist-chip-with-leading-icon-leading-space: 4px;

          box-shadow: var(--repo-list-shadow);
          cursor: pointer;
          flex: 0 0 auto;
          max-width: 100%;
          min-width: 0;
          position: relative;
          z-index: 2;
        }

        :host(:not([desktop-layout])) .repositoryChip gr-icon {
          --gr-icon-size: 14px;
        }

        :host(:not([desktop-layout])) .repositoryChip img,
        :host(:not([desktop-layout])) .repositoryChip .branchIcon {
          height: 14px;
          width: 14px;
        }

        /* Mobile Create Change button */

        /*
         * The wrapper prevents disabled button taps from
         * falling through to the stretched repository link.
         */
        :host(:not([desktop-layout])) .createChangeAction {
          cursor: default;
          display: inline-flex;
          flex: 0 0 auto;
          max-width: 100%;
          pointer-events: auto;
          position: relative;
          z-index: 2;
        }

        :host(:not([desktop-layout])) .mobileActionRow .createChangeAction {
          align-items: center;
          margin-inline-start: 8px;
        }

        :host(:not([desktop-layout]))
          .mobileActionRow
          .createChangeAction::before {
          background-color: var(--repo-list-divider);
          content: '';
          height: 18px;
          inset-block-start: 50%;
          inset-inline-start: -8px;
          pointer-events: none;
          position: absolute;
          transform: translateY(-50%);
          width: 1px;
        }

        :host(:not([desktop-layout])) .createChangeButton {
          --md-outlined-button-container-height: 28px;
          --md-outlined-button-label-text-size: 11px;
          --md-outlined-button-container-shape: 8px;
          --md-outlined-button-icon-size: 14px;
          --md-outlined-button-leading-space: 6px;
          --md-outlined-button-trailing-space: 6px;
          --md-outlined-button-with-icon-leading-space: 6px;

          cursor: pointer;
          display: inline-flex;
          max-width: 100%;
          min-width: 0;
        }

        :host(:not([desktop-layout])) .createChangeButton .branchIcon {
          height: 14px;
          width: 14px;
        }

        :host(:not([desktop-layout])) .createChangeButton:not([disabled]) {
          --repo-action-text: var(--primary-button-text-color, white);
          --md-outlined-button-outline-color: transparent;
          --md-outlined-button-hover-outline-color: transparent;
          --md-outlined-button-focus-outline-color: var(--repo-action-text);
          --md-outlined-button-pressed-outline-color: transparent;
          --md-outlined-button-label-text-color: var(--repo-action-text);
          --md-outlined-button-hover-label-text-color: var(--repo-action-text);
          --md-outlined-button-focus-label-text-color: var(--repo-action-text);
          --md-outlined-button-pressed-label-text-color: var(
            --repo-action-text
          );
          --md-outlined-button-icon-color: var(--repo-action-text);
          --md-outlined-button-hover-icon-color: var(--repo-action-text);
          --md-outlined-button-focus-icon-color: var(--repo-action-text);
          --md-outlined-button-pressed-icon-color: var(--repo-action-text);
          --md-outlined-button-hover-state-layer-color: var(--repo-action-text);
          --md-outlined-button-pressed-state-layer-color: var(
            --repo-action-text
          );

          background-color: var(--primary-button-background-color);
          box-shadow: none;
          color: var(--repo-action-text);
        }

        :host(:not([desktop-layout]))
          .createChangeButton:not([disabled])
          .branchIcon {
          color: var(--repo-action-text);
        }

        :host(:not([desktop-layout])) .createChangeButton[disabled] {
          cursor: default;
        }

        /* On very narrow cards, leave room for wrapped actions. */
        @container repo-mobile-list (max-width: 380px) {
          :host(:not([desktop-layout])) .mobileActionRow .createChangeAction {
            margin-inline-start: 0;
          }

          :host(:not([desktop-layout]))
            .mobileActionRow
            .createChangeAction::before {
            display: none;
          }
        }

        /* Mobile loading and empty states */

        :host(:not([desktop-layout])) .genericList .loadingMsg.loading,
        :host(:not([desktop-layout])) .genericList .emptyRow,
        :host(:not([desktop-layout])) .genericList .loadingMsg td,
        :host(:not([desktop-layout])) .genericList .emptyRow td {
          display: block;
        }

        :host(:not([desktop-layout])) #repoBranchPicker {
          height: 90vh;
        }

        /* Narrow mobile layout */

        :host(:not([desktop-layout])[narrow-layout]) {
          --repo-list-inline-padding: 8px;
        }

        :host(:not([desktop-layout])[narrow-layout]) #createChangeButton {
          --md-outlined-button-label-text-size: 11px;
          --md-outlined-button-leading-space: 8px;
          --md-outlined-button-trailing-space: 8px;
          --md-outlined-button-with-icon-leading-space: 8px;
        }

        :host(:not([desktop-layout])[narrow-layout]) .genericList tr.table {
          --repo-card-icon-size: 32px;
          --repo-card-icon-gap: 8px;
          --repo-card-padding: 10px;
          column-gap: 6px;
        }

        /* Exceptionally narrow mobile layout */

        :host(:not([desktop-layout])[very-narrow-layout])
          .genericList:not([data-state-filter-disabled])
          tr.table {
          --repo-card-actions-row: 4;
        }

        :host(:not([desktop-layout])[very-narrow-layout])
          .genericList:not([data-state-filter-disabled])
          tr.table:has(td.description[data-empty]) {
          --repo-card-actions-row: 3;
        }

        :host(:not([desktop-layout])[very-narrow-layout])
          .genericList:not([data-state-filter-disabled])
          tr.table
          td.name {
          grid-column: 1 / 3;
          grid-row: 1;
        }

        :host(:not([desktop-layout])[very-narrow-layout])
          .genericList:not([data-state-filter-disabled])
          tr.table
          td.status {
          grid-column: 1 / 3;
          grid-row: 3;
          justify-self: start;
          padding-inline-start: var(--repo-card-text-inset);
        }

        :host(:not([desktop-layout])[very-narrow-layout])
          .genericList:not([data-state-filter-disabled])
          tr.table:has(td.description[data-empty])
          td.status {
          grid-row: 2;
        }

        /* Do not reserve a status column when state filtering is disabled. */
        :host(:not([desktop-layout]))
          .genericList[data-state-filter-disabled]
          tr.table {
          grid-template-columns: minmax(0, 1fr) 18px;
        }

        :host(:not([desktop-layout]))
          .genericList[data-state-filter-disabled]
          tr.table
          td.description {
          grid-column: 1;
        }

        /*
         * Input capability and accessibility media queries
         * remain safe to use for non-width-related styling.
         */
        @media (hover: hover) and (pointer: fine) {
          :host(:not([desktop-layout]))
            .genericList
            tr.table:has(.repoNameLink:hover) {
            background-color: var(--repo-list-hover-surface);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .genericList tr.table {
            transition: none;
          }
        }
      `,
    ];
  }

  override render() {
    return html`
      <gr-list-view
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

        ${this.projectStatePredicateEnabled
          ? this.renderRepositoryStateFilter(
              parseRepoListFilter(this.filter).status
            )
          : nothing}
        ${this.renderTable()}
      </gr-list-view>

      ${this.renderCreateRepoDialog()} ${this.renderRepoBranchPicker()}
      ${this.renderCreateChangeDialog()}
    `;
  }

  private renderRepositoryStateFilter(status: RepoListStatus) {
    return html`
      <md-outlined-select
        id="repositoryStateFilter"
        slot="filter-controls"
        class="statusFilter"
        aria-label="Filter by repository status"
        ?data-filtered=${status !== 'all'}
        .value=${status}
        menu-positioning="fixed"
        menu-align="end"
        @change=${this.handleRepositoryStateChange}
      >
        ${REPO_STATUS_OPTIONS.map(
          option => html`<md-select-option
            .value=${option.value}
            .displayText=${option.label}
            .typeaheadText=${option.label}
            ?selected=${option.value === status}
          >
            <div slot="headline" class="statusOption">
              <span
                class="statusDot ${option.className}"
                aria-hidden="true"
              ></span
              >${option.label}
            </div>
          </md-select-option>`
        )}
      </md-outlined-select>
    `;
  }

  private handleRepositoryStateChange(e: Event) {
    if (!this.projectStatePredicateEnabled) return;
    const target = e.currentTarget as MdOutlinedSelect;
    if (!isRepoListStatus(target.value)) return;
    const list = this.renderRoot.querySelector<GrListView>('gr-list-view');
    if (!list) return;
    // Use the latest search text, including input pending in the debounce.
    const {name} = parseRepoListFilter(list.filter);
    list.applyFilter(buildRepoListFilter(name, target.value));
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

  private renderBranchIcon(slot?: string) {
    return html`
      <svg
        class="branchIcon"
        slot=${ifDefined(slot)}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="6" cy="5" r="3"></circle>
        <circle cx="18" cy="6" r="3"></circle>
        <circle cx="6" cy="19" r="3"></circle>
        <path d="M6 8v8"></path>
        <path d="M18 9c0 5-5 7-9 7H6"></path>
      </svg>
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
        ${this.renderBranchIcon('icon')} Create Change
      </md-outlined-button>
    `;
  }

  private renderTable() {
    const columnCount =
      4 + Number(this.loggedIn) + Number(!!this.projectStatePredicateEnabled);

    return html`
      <table
        id="list"
        class="genericList"
        ?data-state-filter-disabled=${!this.projectStatePredicateEnabled}
        role="table"
        aria-label="Repositories"
        aria-busy=${this.loading ? 'true' : 'false'}
      >
        <thead role="rowgroup">
          <tr class="headerRow" role="row">
            <th class="name topHeader" scope="col" role="columnheader">
              Repository name
            </th>

            ${this.projectStatePredicateEnabled
              ? html`<th
                  class="status topHeader"
                  scope="col"
                  role="columnheader"
                >
                  Status
                </th>`
              : nothing}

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
                    ${this.queryError
                      ? html`<span role="alert">${this.queryError}</span>`
                      : 'No matching repositories found.'}
                  </td>
                </tr>
              `
            : nothing}
        </tbody>
      </table>
    `;
  }

  private renderRepoList() {
    return this.repos
      .slice(0, this.reposPerPage)
      .map(item => this.renderRepo(item));
  }

  private renderRepo(item: ProjectInfoWithName) {
    const webLinks = (item.web_links ?? []).filter(
      link => link.url && link.name
    );

    const createChangeDisabled =
      item.state === RepoState.READ_ONLY || item.state === RepoState.HIDDEN;

    return html`
      <tr class="table" role="row">
        <td class="name" role="cell">${this.renderRepoName(item)}</td>

        ${this.projectStatePredicateEnabled
          ? html`<td class="status" role="cell">
              ${this.renderRepoStatus(item.state)}
            </td>`
          : nothing}

        <td class="repositoryBrowser" role="cell">
          ${this.renderRepositoryBrowser(item, webLinks)}
          ${this.renderMobileRepositoryActions(
            item,
            webLinks,
            createChangeDisabled
          )}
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
        return html` <span class="repoStatus active">Active</span> `;

      case RepoState.READ_ONLY:
        return html` <span class="repoStatus readOnly">Read only</span> `;

      case RepoState.HIDDEN:
        return html` <span class="repoStatus hidden">Hidden</span> `;

      default:
        return html` <span class="repoStatus unknown">Unknown</span> `;
    }
  }

  private renderRepositoryBrowser(
    item: ProjectInfoWithName,
    webLinks: WebLinkInfo[]
  ) {
    return html`
      <div class="desktopBrowserLinks">
        ${webLinks.length
          ? html`
              <md-chip-set
                class="repositoryChips"
                aria-label="Repository browsers for ${item.name}"
              >
                ${webLinks.map(link => this.renderWebLink(link))}
              </md-chip-set>
            `
          : html`<span class="emptyValue">—</span>`}
      </div>
    `;
  }

  private renderMobileRepositoryChips(
    item: ProjectInfoWithName,
    webLinks: WebLinkInfo[]
  ) {
    return html`
      <md-chip-set
        class="repositoryChips mobileRepositoryChips"
        aria-label="Navigation for ${item.name}"
      >
        ${webLinks.map(link => this.renderWebLink(link))}
        ${this.renderViewChangesLink(item.name)}
      </md-chip-set>
    `;
  }

  private renderMobileRepositoryActions(
    item: ProjectInfoWithName,
    webLinks: WebLinkInfo[],
    createChangeDisabled: boolean
  ) {
    return html`
      <div class="mobileActionRow">
        ${this.renderMobileRepositoryChips(item, webLinks)}
        ${this.loggedIn
          ? this.renderRepoCreateChangeButton(item, createChangeDisabled)
          : nothing}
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
        touch-target="wrapper"
      >
        ${this.renderBranchIcon('icon')}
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
        <md-outlined-button
          class="createChangeButton"
          ?disabled=${disabled}
          aria-label="Create change for ${item.name}"
          @click=${() => this.createNewChange(item.name)}
        >
          ${this.renderBranchIcon('icon')} Create Change
        </md-outlined-button>
      </span>
    `;
  }

  private renderWebLink(info: WebLinkInfo) {
    if (!info.url || !info.name) return nothing;

    return html`
      <md-assist-chip
        class="repositoryChip"
        .label=${info.name}
        .href=${info.url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="${info.name} (opens in a new tab)"
        title=${info.tooltip ?? info.name}
        touch-target="wrapper"
      >
        ${info.image_url
          ? html` <img slot="icon" src=${info.image_url} alt="" /> `
          : html`
              <gr-icon
                slot="icon"
                icon="open_in_new"
                aria-hidden="true"
              ></gr-icon>
            `}
      </md-assist-chip>
    `;
  }

  private renderCreateRepoDialog() {
    return html`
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
    `;
  }

  private renderRepoBranchPicker() {
    return html`
      <dialog id="createModal" tabindex="-1">
        <gr-dialog
          id="repoBranchPicker"
          confirm-label="Next"
          @confirm=${this.pickerConfirm}
          @cancel=${this.handleClosePicker}
          ?disabled=${!(this.repo && this.branch)}
        >
          <div class="header" slot="header">Create Change</div>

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
    `;
  }

  private renderCreateChangeDialog() {
    return html`
      <dialog id="createChangeModal" tabindex="-1">
        <gr-dialog
          id="createChangeDialog"
          confirm-label="Create"
          ?disabled=${!this.canCreateChange}
          @confirm=${() => this.handleCreateChange()}
          @cancel=${() => this.handleCloseCreateChange()}
        >
          <div class="header" slot="header">Create Change</div>

          <div class="main" slot="main">
            ${keyed(
              this.changeDialogKey,
              html`
                <gr-create-change-dialog
                  id="createNewChangeModal"
                  .repoName=${this.repo}
                  .branch=${this.branch}
                  @can-create-change=${() => this.handleCanCreateChange()}
                ></gr-create-change-dialog>
              `
            )}
          </div>
        </gr-dialog>
      </dialog>
    `;
  }

  override willUpdate(changedProperties: PropertyValues) {
    if (
      changedProperties.has('params') ||
      (this.params && changedProperties.has('projectStatePredicateEnabled'))
    ) {
      this._paramsChanged();
    }
  }

  async _paramsChanged() {
    const params = this.params;

    this.loading = true;
    this.filter = params?.filter ?? '';
    this.offset = Number(params?.offset ?? 0);

    return await this.getRepos();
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

  // private but used in test
  async getRepos() {
    const requestId = ++this.reposRequestId;

    this.repos = [];
    this.loading = true;
    this.queryError = undefined;

    const filter = this.filter;
    const offset = this.offset;

    // Wait for the config model before sending queries, including direct links.
    // willUpdate() reloads the current route when the flag becomes available.
    if (this.projectStatePredicateEnabled === undefined) return;

    const {name, status: selectedStatus} = parseRepoListFilter(filter);
    // Ignore stale status selections in bookmarked URLs when disabled.
    const status = this.projectStatePredicateEnabled ? selectedStatus : 'all';
    this.queryError = validateRepoListQuery(
      name,
      status,
      this.projectStatePredicateEnabled
    );
    if (this.queryError) {
      this.loading = false;
      return;
    }

    let queryError: Promise<string> | undefined;
    const repos = await this.restApiService.getRepos(
      name,
      this.reposPerPage,
      offset,
      name.includes(':')
        ? response => {
            if (response?.status === 400) {
              queryError = response.text().catch(() => '');
            } else if (response) {
              fireServerError(response);
            }
          }
        : undefined,
      undefined,
      status
    );
    const serverQueryError = await queryError;

    if (
      requestId !== this.reposRequestId ||
      filter !== this.filter ||
      offset !== this.offset
    ) {
      return;
    }

    this.loading = false;

    if (serverQueryError !== undefined) {
      this.queryError =
        serverQueryError.trim() || 'Invalid repository search query.';
      return;
    }

    if (!repos) return;

    this.repos = repos;

    return repos;
  }

  private async refreshReposList() {
    this.restApiService.invalidateReposCache();

    return await this.getRepos();
  }

  // private but used in test
  async handleCreateRepo() {
    await this.createNewModal?.handleCreateRepo();
    await this.refreshReposList();
  }

  // private but used in test
  handleCloseCreate() {
    this.createRepoModal?.close();
  }

  // private but used in test
  handleCreateClicked() {
    this.createRepoModal?.showModal();
    this.createNewModal?.focus();
  }

  // private but used in test
  computeLoadingClass(loading: boolean) {
    return loading ? 'loading' : '';
  }

  private handleNewRepoName() {
    if (!this.createNewModal) return;

    this.newRepoName = this.createNewModal.nameChanged;
  }

  private async createNewChange(repo?: RepoName) {
    if (!this.loggedIn) return;

    assertIsDefined(this.createModal, 'createModal');
    assertIsDefined(this.createChangeModal, 'createChangeModal');

    if (repo) {
      const repository = this.repos.find(item => item.name === repo);

      if (
        repository?.state === RepoState.READ_ONLY ||
        repository?.state === RepoState.HIDDEN
      ) {
        return;
      }
    }

    this.repo = repo;
    this.branch = '' as BranchName;
    this.canCreateChange = false;

    this.changeDialogKey++;

    if (!repo) {
      this.createModal.showModal();
      return;
    }

    await this.updateComplete;

    if (!this.isConnected) return;

    this.createChangeModal.showModal();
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
    this.canCreateChange = false;
  }

  private handleClosePicker() {
    assertIsDefined(this.createModal, 'createModal');

    this.createModal.close();

    this.repo = '' as RepoName;
    this.branch = '' as BranchName;
  }

  private handleCanCreateChange() {
    assertIsDefined(this.createNewChangeModal, 'createNewChangeModal');

    this.canCreateChange =
      !!this.createNewChangeModal.branch && !!this.createNewChangeModal.subject;
  }

  private pickerConfirm = () => {
    assertIsDefined(this.createModal, 'createModal');
    assertIsDefined(this.createChangeModal, 'createChangeModal');

    this.createModal.close();
    this.createChangeModal.showModal();
  };
}
