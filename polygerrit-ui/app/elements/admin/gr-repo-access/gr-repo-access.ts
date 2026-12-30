/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '@material/web/button/outlined-button';
import '@material/web/button/text-button';
import {
  repoAccessLegacyStyles,
  repoAccessStyles,
} from './gr-repo-access-styles';
import {ViewportLayoutController} from '../../lit/viewport-layout-controller';
import {getSafeAdminWebLinkUrl} from '../../../utils/admin-web-link-util';
import '../gr-access-section/gr-access-section';
import {GrAccessSection} from '../gr-access-section/gr-access-section';
import '../../shared/gr-autocomplete/gr-autocomplete';
import {AutocompleteQuery} from '../../shared/gr-autocomplete/gr-autocomplete';
import '../../shared/gr-button/gr-button';
import {GrButton} from '../../shared/gr-button/gr-button';
import '../../shared/gr-icon/gr-icon';
import {materialStyles} from '../../../styles/gr-material-styles';
import {singleDecodeURL} from '../../../utils/url-util';
import {navigationToken} from '../../core/gr-navigation/gr-navigation';
import {
  AccessPermissions,
  toSortedPermissionsArray,
} from '../../../utils/access-util';
import '@material/web/textfield/outlined-text-field';
import {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import '@material/web/iconbutton/icon-button';
import '@material/web/menu/menu';
import '@material/web/menu/menu-item';
import {
  CapabilityInfoMap,
  GitRef,
  LabelNameToLabelTypeInfoMap,
  ProjectAccessInput,
  ProjectInfo,
  RepoAccessGroups,
  RepoName,
  UrlEncodedRepoName,
} from '../../../types/common';
import {AutocompleteSuggestion} from '../../../utils/autocomplete-util';
import {
  EditableLocalAccessSectionInfo,
  PermissionAccessSection,
  PrimitiveValue,
  PropertyTreeNode,
} from './gr-repo-access-interfaces';
import {fireAlert, firePageError} from '../../../utils/event-util';
import {getAppContext} from '../../../services/app-context';
import {WebLinkInfo} from '../../../types/diff';
import {fontStyles} from '../../../styles/gr-font-styles';
import {sharedStyles} from '../../../styles/shared-styles';
import {html, LitElement, nothing, PropertyValues} from 'lit';
import {customElement, property, query, state} from 'lit/decorators.js';
import {assertIsDefined} from '../../../utils/common-util';
import {
  AutocompleteCommitEvent,
  ValueChangedEvent,
} from '../../../types/events';
import {resolve} from '../../../models/dependency';
import {createChangeUrl} from '../../../models/views/change';
import {throwingErrorCallback} from '../../shared/gr-rest-api-interface/gr-rest-apis/gr-rest-api-helper';
import {createRepoUrl, RepoDetailView} from '../../../models/views/repo';
import {ifDefined} from 'lit/directives/if-defined.js';
import {repeat} from 'lit/directives/repeat.js';
import {subpageStyles} from '../../../styles/gr-subpage-styles';
import '../../shared/gr-weblink/gr-weblink';
import {KnownExperimentId} from '../../../services/flags/flags';

const NOTHING_TO_SAVE = 'No changes to save.';

const MAX_AUTOCOMPLETE_RESULTS = 50;

export interface AccessReferenceIndexEntry {
  index: number;
  id: string;
  permissions: number;
  deleted: boolean;
}

/**
 * Fired when save is a no-op
 *
 * @event show-alert
 */
@customElement('gr-repo-access')
export class GrRepoAccess extends LitElement {
  @query('gr-access-section:last-of-type') accessSection?: GrAccessSection;

  @property({type: String})
  repo?: RepoName;

  // private but used in test
  @state() canUpload?: boolean = false; // restAPI can return undefined

  @state() disableSaveWithoutReview = true;

  @state() inheritFromFilter?: RepoName;

  @state() ownerOf?: GitRef[];

  @state() capabilities?: CapabilityInfoMap;

  @state() groups?: RepoAccessGroups;

  @state() inheritsFrom?: ProjectInfo;

  @state() labels?: LabelNameToLabelTypeInfoMap;

  @state() local?: EditableLocalAccessSectionInfo;

  @property({type: Boolean}) editing = false;

  @state() modified = false;

  @state() sections?: PermissionAccessSection[];

  @property({type: Boolean, attribute: 'desktop-layout'})
  private desktopLayout = false;

  @property({type: Boolean, attribute: 'sidebar-reference-index'})
  sidebarReferenceIndex = false;

  @property({type: Boolean, attribute: 'reference-index-open', reflect: true})
  referenceIndexOpen = false;

  @state() private referenceIndexFilter = '';

  @state() private highlightedReference?: PermissionAccessSection;

  private referenceIndexJump = 0;

  private referenceHighlightTimer?: number;

  @state() private accessFilter = '';

  @state() private jumpMenuOpen = false;

  private pendingReferenceJump?: PermissionAccessSection;

  @state() private collapsedSections = new Set<PermissionAccessSection>();

  private editingFilterMatches?: Set<PermissionAccessSection>;

  @state() private weblinks?: WebLinkInfo[];

  @state() loading = true;

  // private but used in the tests
  originalInheritsFrom?: ProjectInfo;

  private editSnapshot?: EditableLocalAccessSectionInfo;

  private readonly query: AutocompleteQuery;

  private readonly restApiService = getAppContext().restApiService;

  private readonly getNavigation = resolve(this, navigationToken);

  private get modernLayout() {
    return getAppContext().flagsService.isEnabled(
      KnownExperimentId.ADMIN_MODERN_LAYOUT
    );
  }

  private get visibleSections(): PermissionAccessSection[] {
    return (this.sections ?? []).filter(section =>
      this.isSectionVisible(section)
    );
  }

  constructor() {
    super();
    if (this.modernLayout) {
      new ViewportLayoutController(this);
      this.query = () => this.getInheritFromSuggestions();
      this.addEventListener('access-modified', () =>
        this._handleAccessModified()
      );
    } else {
      this.query = () => this.getInheritFromSuggestions();
      this.addEventListener('access-modified', () =>
        this.legacyHandleAccessModified()
      );
    }
  }

  static override get styles() {
    return [
      fontStyles,
      sharedStyles,
      repoAccessLegacyStyles,
      subpageStyles,
      materialStyles,
      repoAccessStyles,
    ];
  }

  override connectedCallback() {
    this.toggleAttribute('modern-layout', this.modernLayout);
    super.connectedCallback();
  }

  override disconnectedCallback() {
    if (this.modernLayout) {
      this.jumpMenuOpen = false;
      this.pendingReferenceJump = undefined;
      this.cancelReferenceIndexJump();
    }
    super.disconnectedCallback();
  }

  override willUpdate(changedProperties: PropertyValues) {
    if (this.modernLayout) {
      if (
        changedProperties.has('repo') ||
        changedProperties.has('desktopLayout')
      ) {
        this.jumpMenuOpen = false;
        this.pendingReferenceJump = undefined;
      }
      if (changedProperties.has('desktopLayout') && !this.desktopLayout) {
        this.cancelReferenceIndexJump();
      }
      if (changedProperties.has('repo')) {
        this.referenceIndexOpen = false;
        this.referenceIndexFilter = '';
        this._repoChanged(this.repo);
      }
      if (
        changedProperties.has('sidebarReferenceIndex') &&
        !this.sidebarReferenceIndex
      ) {
        this.referenceIndexOpen = false;
      }
    } else {
      if (changedProperties.has('repo')) {
        this._repoChanged(this.repo);
      }
    }
    if (changedProperties.has('editing')) {
      if (this.modernLayout) {
        this.editingFilterMatches =
          this.editing && this.accessFilter.trim()
            ? new Set(
                (this.sections ?? []).filter(section =>
                  this.matchesFilter(section)
                )
              )
            : undefined;
        if (this.editing && this.local) {
          this.editSnapshot = structuredClone(this.local);
          this.modified = false;
        }
        this.handleEditingChanged(changedProperties.get('editing') as boolean);
      } else {
        this.legacyHandleEditingChanged(
          changedProperties.get('editing') as boolean
        );
      }
      this.requestUpdate();
    }
  }

  override render() {
    return this.modernLayout
      ? this.renderModernLayout()
      : this.renderLegacyLayout();
  }

  private renderModernLayout() {
    const sharedHeading = !!this.querySelector('[slot="admin-heading"]');
    const canEdit = this.canEditAccess();
    return html`
      ${this.renderAccessReferenceIndex()}
      <div class="main ${this.computeMainClass()}">
        <header
          class="accessHeader"
          ?data-shared-heading=${sharedHeading}
          ?data-editing=${this.editing}
        >
          <div class="pageHeading">
            <gr-icon icon="security" aria-hidden="true"></gr-icon>
            <h1>Repository Access</h1>
            <p>Manage repository permissions and access rules.</p>
          </div>
          <slot class="sharedHeading" name="admin-heading"></slot>
          ${this.editing ? nothing : this.renderEditActions(canEdit)}
        </header>
        <div class="adminTabs" ?data-shared-heading=${sharedHeading}>
          <slot name="admin-tabs"></slot>
        </div>
        <div id="loading" role="status" ?hidden=${!this.loading}>
          Loading...
        </div>
        <div id="loadedContent" ?hidden=${this.loading}>
          <section class="inheritanceCard" aria-labelledby="inheritanceHeading">
            <h2 id="inheritanceHeading">
              <gr-icon icon="account_tree" aria-hidden="true"></gr-icon
              ><span>Inheritance</span>
            </h2>
            <div id="inheritsFrom">
              <span class="rightsText">Parent repository</span>
              <div
                class="parentRepoLink"
                ?hidden=${this.editing || !this.inheritsFrom?.name}
              >
                <a
                  id="inheritFromName"
                  ?hidden=${this.editing || !this.inheritsFrom?.name}
                  href=${this.computeParentHref()}
                  rel="noopener"
                >
                  <gr-icon icon="folder" aria-hidden="true"></gr-icon>
                  <span>${this.inheritsFrom?.name}</span>
                </a>
              </div>
              <p
                class="fieldHelp"
                ?hidden=${this.editing || !!this.inheritsFrom?.name}
              >
                No parent repository.
              </p>
              <gr-autocomplete
                id="editInheritFromInput"
                ?hidden=${!this.editing}
                .text=${this.inheritFromFilter ?? ''}
                .query=${this.query}
                .verticalOffset=${37}
                .showBlueFocusBorder=${true}
                placeholder="Parent repository"
                @commit=${(e: AutocompleteCommitEvent) =>
                  this.handleUpdateInheritFrom(e)}
                @text-changed=${(e: ValueChangedEvent) =>
                  this.handleEditInheritFromTextChanged(e)}
              ></gr-autocomplete>
              <p
                class="fieldHelp"
                ?hidden=${!this.editing && !this.inheritsFrom?.name}
              >
                This repository inherits access rules from its parent
                repository.
              </p>
            </div>
            ${this.renderAccessHistory()}
          </section>
          ${this.renderAccessControls()}
          <div class="referenceList">
            ${repeat(
              this.sections ?? [],
              section => section,
              (section, index) => this.renderPermissionSections(section, index)
            )}
          </div>
          ${this.accessFilter.trim() &&
          this.sections?.length &&
          !this.visibleSections.length
            ? html`<div class="emptyState" role="status">
                No matching references. Try a different filter.
              </div>`
            : nothing}
          ${!this.sections?.length && !this.editing
            ? html`<div class="emptyState" role="status">
                No local access rules.
              </div>`
            : ''}
          <div class="referenceContainer" ?hidden=${!this.editing}>
            <gr-button
              id="addReferenceBtn"
              class="secondary"
              flatten
              @click=${this.handleCreateSection}
              ><span class="buttonContent"
                ><gr-icon icon="add" aria-hidden="true"></gr-icon
                ><span>Add Reference</span></span
              ></gr-button
            >
          </div>
          ${this.editing && !this.loading
            ? html`
                <div
                  class="editToolbar"
                  role="group"
                  aria-label="Access editing actions"
                  tabindex="-1"
                >
                  <div class="editStatus" role="status">
                    <gr-icon
                      .icon=${this.modified ? 'edit' : 'check_circle'}
                      aria-hidden="true"
                    ></gr-icon>
                    <span
                      >${this.modified
                        ? 'Unsaved changes'
                        : 'No unsaved changes'}</span
                    >
                  </div>
                  ${this.renderEditActions(canEdit)}
                </div>
              `
            : nothing}
        </div>
      </div>
    `;
  }

  private renderLegacyLayout() {
    return html`
      <div class="main ${this.computeMainClass()}">
        <div id="loading" class=${this.loading ? 'loading' : ''}>
          Loading...
        </div>
        <div id="loadedContent" class=${this.loading ? 'loading' : ''}>
          <h3
            id="inheritsFrom"
            class="heading-3 ${this.editing || this.inheritsFrom?.id?.length
              ? 'show'
              : ''}"
          >
            <span class="rightsText">Rights Inherit From</span>
            <a
              id="inheritFromName"
              href=${this.computeParentHref()}
              rel="noopener"
            >
              ${this.inheritsFrom?.name}</a
            >
            <gr-autocomplete
              id="editInheritFromInput"
              .text=${this.inheritFromFilter ?? ''}
              .query=${this.query}
              .showBlueFocusBorder=${true}
              @commit=${(e: AutocompleteCommitEvent) => {
                this.handleUpdateInheritFrom(e);
              }}
              @text-changed=${(e: ValueChangedEvent) => {
                this.handleEditInheritFromTextChanged(e);
                this.handleUpdateInheritFrom(e);
              }}
            ></gr-autocomplete>
          </h3>
          <div class="topLevelButtons">
            <div class="weblinks ${this.weblinks?.length ? 'show' : ''}">
              History:
              ${this.weblinks?.map(
                info => html`<gr-weblink .info=${info}></gr-weblink>`
              )}
            </div>
            <div>
              <gr-button
                id="editBtn"
                @click=${() => {
                  this.handleEdit();
                }}
                >${this.editing ? 'Cancel' : 'Edit'}</gr-button
              >
              <gr-button
                id="saveBtn"
                class=${this.ownerOf && this.ownerOf.length === 0
                  ? 'invisible'
                  : ''}
                primary
                ?disabled=${!this.modified || this.disableSaveWithoutReview}
                @click=${this.legacyHandleSave}
                >Save</gr-button
              >
              <gr-button
                id="saveReviewBtn"
                class=${!this.canUpload ? 'invisible' : ''}
                primary
                ?disabled=${!this.modified}
                @click=${this.legacyHandleSaveForReview}
                >Save For Review</gr-button
              >
            </div>
          </div>
          ${this.sections?.map((section, index) =>
            this.legacyRenderPermissionSections(section, index)
          )}
          <div class="referenceContainer">
            <gr-button
              id="addReferenceBtn"
              @click=${() => this.legacyHandleCreateSection()}
              >Add Reference</gr-button
            >
          </div>
        </div>
      </div>
    `;
  }

  private renderAccessReferenceIndex() {
    if (!this.sidebarReferenceIndex || !this.repo) return nothing;

    // Permission objects can be mutated in place by child editors. Compute
    // counts directly on each render instead of publishing a snapshot.
    const entries: AccessReferenceIndexEntry[] = this.loading
      ? []
      : (this.sections ?? []).map((section, index) => {
          return {
            index,
            id: section.id ?? '',
            permissions: Object.values(section.value.permissions).filter(
              permission => !permission.deleted
            ).length,
            deleted: !!section.value.deleted,
          };
        });
    const terms = this.referenceIndexFilter
      .toLowerCase()
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    const visible = entries.filter(entry => {
      const name = this.referenceIndexName(entry);
      const text = `${entry.id} ${name}`.toLowerCase();
      return terms.every(term => text.includes(term));
    });
    const total = terms.length
      ? `${visible.length} / ${entries.length}`
      : entries.length;

    return html`
      <aside
        class="referenceIndexPane"
        ?hidden=${!this.referenceIndexOpen || !this.desktopLayout}
        aria-labelledby="referenceIndexHeading"
        @keydown=${this.handleReferenceIndexKeydown}
      >
        <div class="referenceIndexHeader">
          <h2 class="referenceIndexHeading" id="referenceIndexHeading">
            References
            <span class="referenceIndexTotal" aria-live="polite">
              ${total}
            </span>
          </h2>
          <md-icon-button
            class="referenceIndexClose"
            aria-label="Hide references"
            title="Hide references"
            @click=${this.closeAccessReferenceIndex}
          >
            <gr-icon icon="close" aria-hidden="true"></gr-icon>
          </md-icon-button>
        </div>
        <md-outlined-text-field
          id="referenceIndexFilter"
          aria-label="Filter reference index"
          placeholder="Filter references"
          .value=${this.referenceIndexFilter}
          @input=${this.handleReferenceIndexFilterInput}
        >
          <gr-icon
            icon="search"
            slot="leading-icon"
            aria-hidden="true"
          ></gr-icon>
          ${this.referenceIndexFilter
            ? html` <md-icon-button
                slot="trailing-icon"
                aria-label="Clear reference filter"
                @click=${this.clearReferenceIndexFilter}
              >
                <gr-icon icon="close" aria-hidden="true"></gr-icon>
              </md-icon-button>`
            : nothing}
        </md-outlined-text-field>
        ${this.renderReferenceIndexEntries(entries, visible)}
      </aside>
    `;
  }

  private renderReferenceIndexEntries(
    entries: AccessReferenceIndexEntry[],
    visible: AccessReferenceIndexEntry[]
  ) {
    if (this.loading) {
      return html`<p class="referenceIndexEmpty" role="status">
        Loading references…
      </p>`;
    }

    if (!visible.length) {
      return html`<p class="referenceIndexEmpty" role="status">
        ${entries.length ? 'No matching references.' : 'No local references.'}
      </p>`;
    }

    return html`
      <ul class="referenceIndexList" aria-label="Access reference definitions">
        ${visible.map(entry => this.renderReferenceIndexEntry(entry))}
      </ul>
    `;
  }

  private renderReferenceIndexEntry(entry: AccessReferenceIndexEntry) {
    const name = this.referenceIndexName(entry);
    const count = entry.permissions;
    const permissions = count === 1 ? 'permission' : 'permissions';

    return html`
      <li>
        <md-text-button
          class="referenceIndexButton"
          title=${`${name} · ${count} ${permissions}`}
          @click=${() => {
            // A reference index entry is a navigation action, not a selection.
            void this.jumpFromReferenceIndex(entry);
          }}
        >
          <span class="referenceIndexContent">
            <gr-icon icon="alt_route" aria-hidden="true"></gr-icon>
            <span class="referenceIndexName"
              >${name}${entry.deleted ? ' (removed)' : ''}</span
            >
            <span
              class="referenceIndexCount"
              aria-label=${`${count} permissions`}
              >${count}</span
            >
          </span>
        </md-text-button>
      </li>
    `;
  }

  private renderEditActions(canEdit: boolean) {
    return html`
      <div class="topLevelButtons">
        ${this.sidebarReferenceIndex && this.desktopLayout
          ? html`
              <gr-button
                id="referenceIndexToggle"
                class="secondary"
                flatten
                aria-expanded=${String(this.referenceIndexOpen)}
                @click=${this.toggleAccessReferenceIndex}
              >
                <span class="buttonContent">
                  <gr-icon icon="list" aria-hidden="true"></gr-icon>
                  <span
                    >${this.referenceIndexOpen
                      ? 'Hide references'
                      : 'Show references'}</span
                  >
                </span>
              </gr-button>
            `
          : nothing}
        <gr-button
          id="editBtn"
          ?primary=${!this.editing}
          class=${this.editing ? 'secondary' : ''}
          ?hidden=${this.loading || (!canEdit && !this.editing)}
          @click=${this.handleEdit}
        >
          <span class="buttonContent">
            <gr-icon
              .icon=${this.editing ? 'close' : 'edit'}
              aria-hidden="true"
            ></gr-icon>
            <span>${this.editing ? 'Cancel' : 'Edit'}</span>
          </span>
        </gr-button>
        <gr-button
          id="discardBtn"
          class="secondary"
          flatten
          ?hidden=${!this.editing}
          ?disabled=${!this.modified}
          @click=${this.handleDiscard}
        >
          <span class="buttonContent">
            <gr-icon icon="undo" aria-hidden="true"></gr-icon>
            <span>Discard</span>
          </span>
        </gr-button>
        <gr-button
          id="saveReviewBtn"
          class="secondary"
          flatten
          ?hidden=${!this.editing || !this.canUpload}
          ?disabled=${!this.modified}
          @click=${this.handleSaveForReview}
          ><span class="buttonContent"
            ><gr-icon icon="description" aria-hidden="true"></gr-icon
            ><span>Save for Review</span></span
          ></gr-button
        >
        <gr-button
          id="saveBtn"
          primary
          ?hidden=${!this.editing || !this.ownerOf?.length}
          ?disabled=${!this.modified || this.disableSaveWithoutReview}
          @click=${this.handleSave}
          ><span class="buttonContent"
            ><gr-icon icon="save" aria-hidden="true"></gr-icon
            ><span>Save</span></span
          ></gr-button
        >
      </div>
    `;
  }

  private renderAccessControls() {
    const sections = this.sections ?? [];
    const visible = this.visibleSections;
    const active = sections.filter(section => !section.value.deleted);
    const permissions = active
      .flatMap(section => Object.values(section.value.permissions))
      .filter(p => !p.deleted);
    const rules = permissions.reduce(
      (count, permission) =>
        count +
        Object.values(permission.rules ?? {}).filter(rule => !rule?.deleted)
          .length,
      0
    );
    const collapsible = visible.filter(section => !section.value.deleted);
    const count = (n: number, singular: string) =>
      `${n} ${singular}${n === 1 ? '' : 's'}`;
    return html` <section
      class="accessControls"
      aria-label="Access rule navigation"
    >
      <div class="filterRow">
        <md-outlined-text-field
          id="accessFilter"
          aria-label="Filter access references, permissions or groups"
          placeholder="Filter access rules"
          .value=${this.accessFilter}
          @input=${(e: Event) =>
            this.updateAccessFilter((e.target as MdOutlinedTextField).value)}
        >
          <gr-icon
            icon="search"
            slot="leading-icon"
            aria-hidden="true"
          ></gr-icon>
          ${this.accessFilter
            ? html`<md-icon-button
                slot="trailing-icon"
                aria-label="Clear filter"
                @click=${this.clearAccessFilter}
              >
                <gr-icon icon="close" aria-hidden="true"></gr-icon>
              </md-icon-button>`
            : nothing}
        </md-outlined-text-field>
        <div class="jumpReferenceControl">
          <md-outlined-button
            id="jumpReference"
            aria-label="Jump to reference"
            aria-haspopup="menu"
            aria-controls="jumpReferenceMenu"
            aria-expanded=${this.jumpMenuOpen ? 'true' : 'false'}
            ?disabled=${!visible.length}
            @click=${() => {
              this.pendingReferenceJump = undefined;
              this.jumpMenuOpen = !this.jumpMenuOpen;
            }}
          >
            <span class="jumpReferenceContent">
              ${this.desktopLayout
                ? html`<gr-icon icon="alt_route" aria-hidden="true"></gr-icon>`
                : nothing}
              <span
                >${this.desktopLayout ? 'Jump to reference' : 'Jump to'}</span
              >
              <gr-icon icon="arrow_drop_down" aria-hidden="true"></gr-icon>
            </span>
          </md-outlined-button>
          <md-menu
            id="jumpReferenceMenu"
            anchor="jumpReference"
            positioning="popover"
            anchor-corner="end-end"
            menu-corner="start-end"
            aria-label="Jump to reference"
            ?open=${this.jumpMenuOpen}
            @closing=${() => {
              this.jumpMenuOpen = false;
            }}
            @closed=${this.handleReferenceMenuClosed}
          >
            ${visible.map(
              section => html`
                <md-menu-item
                  @close-menu=${(
                    e: CustomEvent<{reason: {kind: string; key?: string}}>
                  ) => this.handleReferenceMenuAction(e, section)}
                >
                  <div slot="headline">
                    ${section.id === 'GLOBAL_CAPABILITIES'
                      ? 'Global Capabilities'
                      : section.id}
                  </div>
                </md-menu-item>
              `
            )}
          </md-menu>
        </div>
      </div>
      <div class="referenceTools">
        <span class="accessCount" role="status">
          ${this.accessFilter.trim()
            ? `${visible.length} of ${sections.length} references shown · `
            : ''}
          ${count(active.length, 'reference')} ·
          ${count(permissions.length, 'permission')} · ${count(rules, 'rule')}
        </span>
        <div class="expandActions">
          <gr-button
            flatten
            class="secondary"
            ?disabled=${!collapsible.some(s => this.collapsedSections.has(s))}
            @click=${() => this.setVisibleCollapsed(false)}
            >Expand all</gr-button
          >
          <gr-button
            flatten
            class="secondary"
            ?disabled=${!collapsible.some(s => !this.collapsedSections.has(s))}
            @click=${() => this.setVisibleCollapsed(true)}
            >Collapse all</gr-button
          >
        </div>
      </div>
      ${this.accessFilter.trim()
        ? html`<p class="fieldHelp">
            ${this.editing
              ? 'Matching references stay visible while editing. Change the filter to refresh matches.'
              : 'Matching references show all their rules for context.'}
          </p>`
        : nothing}
    </section>`;
  }

  private renderAccessHistory() {
    const links = (this.weblinks ?? [])
      .map(info => {
        const url = getSafeAdminWebLinkUrl(info.url);
        if (!url || !info.name) return nothing;
        return html`
          <a
            class="historyChip"
            href=${url}
            target="_blank"
            rel="noopener noreferrer"
            title=${ifDefined(info.tooltip)}
            aria-label=${`${info.name} (opens in a new tab)`}
          >
            <gr-icon icon="open_in_new" aria-hidden="true"></gr-icon>
            <span>${info.name}</span>
          </a>
        `;
      })
      .filter(link => link !== nothing);
    if (!links.length) return nothing;

    return html`
      <div class="weblinks">
        <span class="rightsText historyLabel"
          ><gr-icon icon="history" aria-hidden="true"></gr-icon
          ><span>Access history</span></span
        >
        <div class="historyLinks">${links}</div>
      </div>
    `;
  }

  private renderPermissionSections(
    section: PermissionAccessSection,
    index: number
  ) {
    return html`
      <gr-access-section
        data-reference-index=${index}
        ?data-index-highlight=${this.sidebarReferenceIndex &&
        this.desktopLayout &&
        this.highlightedReference === section}
        tabindex="-1"
        role="group"
        aria-label=${section.id === 'GLOBAL_CAPABILITIES'
          ? 'Global Capabilities'
          : `Reference: ${section.id ?? ''}`}
        ?hidden=${!this.isSectionVisible(section)}
        .collapsed=${this.collapsedSections.has(section) &&
        !section.value.deleted}
        @reference-toggle=${() => this.toggleSection(section)}
        .capabilities=${this.capabilities}
        .section=${section}
        .labels=${this.labels}
        .canUpload=${this.canUpload}
        .editing=${this.editing}
        .ownerOf=${this.ownerOf}
        .groups=${this.groups}
        .repo=${this.repo}
        @added-section-removed=${() => {
          this.handleAddedSectionRemoved(index);
        }}
        @section-changed=${(e: ValueChangedEvent<PermissionAccessSection>) => {
          this.handleAccessSectionChanged(e, index);
        }}
      ></gr-access-section>
    `;
  }

  private legacyRenderPermissionSections(
    section: PermissionAccessSection,
    index: number
  ) {
    return html`
      <gr-access-section
        .capabilities=${this.capabilities}
        .section=${section}
        .labels=${this.labels}
        .canUpload=${this.canUpload}
        .editing=${this.editing}
        .ownerOf=${this.ownerOf}
        .groups=${this.groups}
        .repo=${this.repo}
        @added-section-removed=${() => {
          this.legacyHandleAddedSectionRemoved(index);
        }}
        @section-changed=${(e: ValueChangedEvent<PermissionAccessSection>) => {
          this.handleAccessSectionChanged(e, index);
        }}
      ></gr-access-section>
    `;
  }

  focusReferenceIndexToggle() {
    this.renderRoot
      .querySelector<HTMLElement>('#referenceIndexToggle')
      ?.focus({preventScroll: true});
  }

  private referenceIndexName(entry: AccessReferenceIndexEntry) {
    return entry.id === 'GLOBAL_CAPABILITIES'
      ? 'Global Capabilities'
      : entry.id || 'Unnamed reference';
  }

  private async toggleAccessReferenceIndex() {
    if (!this.sidebarReferenceIndex || !this.desktopLayout) return;

    if (this.referenceIndexOpen) {
      this.closeAccessReferenceIndex();
      return;
    }

    this.referenceIndexOpen = true;
    await this.updateComplete;
    if (this.referenceIndexOpen) {
      const filter = this.renderRoot.querySelector<MdOutlinedTextField>(
        '#referenceIndexFilter'
      );
      if (filter?.getClientRects().length) filter.focus();
    }
  }

  private closeAccessReferenceIndex() {
    this.referenceIndexOpen = false;
    this.focusReferenceIndexToggle();
  }

  private handleReferenceIndexKeydown(e: KeyboardEvent) {
    if (e.key !== 'Escape' || e.defaultPrevented) return;

    e.preventDefault();
    this.closeAccessReferenceIndex();
  }

  private handleReferenceIndexFilterInput(e: Event) {
    this.referenceIndexFilter = (e.target as MdOutlinedTextField).value;
  }

  private clearReferenceIndexFilter() {
    this.referenceIndexFilter = '';
    this.renderRoot
      .querySelector<MdOutlinedTextField>('#referenceIndexFilter')
      ?.focus();
  }

  private matchesFilter(section: PermissionAccessSection): boolean {
    const terms = this.accessFilter
      .toLowerCase()
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (!terms.length) return true;
    // Do not hide deleted references while editing: Undo must remain accessible.
    if (this.editing && section.value.deleted) return true;
    const parts: string[] = [
      section.id ?? '',
      section.id === 'GLOBAL_CAPABILITIES' ? 'Global Capabilities' : '',
    ];
    for (const [id, permission] of Object.entries(section.value.permissions)) {
      parts.push(
        id,
        id.replace(/([a-z])([A-Z])/g, '$1 $2'),
        this.capabilities?.[id]?.name ?? '',
        AccessPermissions[id]?.name ?? '',
        permission.label ?? ''
      );
      if (permission.exclusive) parts.push('exclusive');
      for (const [group, rule] of Object.entries(permission.rules ?? {})) {
        parts.push(group, this.groups?.[group]?.name ?? '', rule?.action ?? '');
      }
    }
    const text = parts.join(' ').toLowerCase();
    return terms.every(term => text.includes(term));
  }

  private isSectionVisible(section: PermissionAccessSection): boolean {
    if (this.editing && this.accessFilter.trim() && this.editingFilterMatches) {
      return this.editingFilterMatches.has(section) || !!section.value.deleted;
    }
    return this.matchesFilter(section);
  }

  private updateAccessFilter(value: string) {
    this.jumpMenuOpen = false;
    this.pendingReferenceJump = undefined;
    this.accessFilter = value;
    this.editingFilterMatches =
      this.editing && value.trim()
        ? new Set(
            (this.sections ?? []).filter(section => this.matchesFilter(section))
          )
        : undefined;
    // Reveal matches immediately rather than hiding them in collapsed cards.
    if (value.trim()) {
      const visible = new Set(this.visibleSections);
      this.collapsedSections = new Set(
        [...this.collapsedSections].filter(s => !visible.has(s))
      );
    }
  }

  private async clearAccessFilter() {
    this.updateAccessFilter('');
    await this.updateComplete;
    this.renderRoot
      .querySelector<MdOutlinedTextField>('#accessFilter')
      ?.focus();
  }

  private toggleSection(section: PermissionAccessSection) {
    const next = new Set(this.collapsedSections);
    if (next.has(section)) next.delete(section);
    else next.add(section);
    this.collapsedSections = next;
  }

  private setVisibleCollapsed(collapsed: boolean) {
    const next = new Set(this.collapsedSections);
    for (const section of this.visibleSections) {
      if (collapsed && !section.value.deleted) next.add(section);
      else next.delete(section);
    }
    this.collapsedSections = next;
  }

  private handleReferenceMenuAction(
    e: CustomEvent<{reason: {kind: string; key?: string}}>,
    section: PermissionAccessSection
  ) {
    const {kind, key} = e.detail.reason;
    // Escape dismisses the menu without navigating.
    if (
      kind === 'click-selection' ||
      (kind === 'keydown' && (key === 'Enter' || key === 'Space'))
    ) {
      this.pendingReferenceJump = section;
    }
  }

  private async handleReferenceMenuClosed() {
    const section = this.pendingReferenceJump;
    this.pendingReferenceJump = undefined;
    if (
      !section ||
      !this.sections?.includes(section) ||
      !this.isSectionVisible(section)
    )
      return;

    if (this.desktopLayout && this.sidebarReferenceIndex) {
      this.cancelReferenceIndexJump();
      await this.navigateToReference(section, this.referenceIndexJump);
    } else {
      await this.navigateToReference(section);
    }
  }

  private cancelReferenceIndexJump() {
    this.referenceIndexJump++;
    if (this.referenceHighlightTimer !== undefined) {
      window.clearTimeout(this.referenceHighlightTimer);
      this.referenceHighlightTimer = undefined;
    }
    this.highlightedReference = undefined;
  }

  async jumpFromReferenceIndex(
    entry: AccessReferenceIndexEntry
  ): Promise<boolean> {
    this.cancelReferenceIndexJump();
    const jump = this.referenceIndexJump;
    const section = this.sections?.[entry.index];
    if (this.loading || !section || (section.id ?? '') !== entry.id)
      return false;
    if (!this.isSectionVisible(section)) this.updateAccessFilter('');
    return this.navigateToReference(section, jump);
  }

  private async navigateToReference(
    section: PermissionAccessSection,
    indexJump?: number
  ): Promise<boolean> {
    const next = new Set(this.collapsedSections);
    next.delete(section);
    this.collapsedSections = next;
    await this.updateComplete;

    const index = this.sections?.indexOf(section) ?? -1;
    if (index === -1 || !this.isSectionVisible(section)) return false;
    const target = this.renderRoot.querySelector<GrAccessSection>(
      `[data-reference-index="${index}"]`
    );
    if (!target) return false;
    await target.updateComplete;
    // Wait for the expanded reference to be laid out before navigating.
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
    if (
      !target.isConnected ||
      target.hidden ||
      this.sections?.[index] !== section
    ) {
      return false;
    }

    if (indexJump !== undefined) {
      if (indexJump !== this.referenceIndexJump || !this.desktopLayout)
        return false;
      // Keep keyboard focus on the index button, but briefly highlight the
      // destination. Repeated clicks always navigate, never toggle selection.
      target.scrollIntoView({block: 'start', inline: 'nearest'});
      this.highlightedReference = section;
      this.referenceHighlightTimer = window.setTimeout(() => {
        if (indexJump !== this.referenceIndexJump) return;
        this.highlightedReference = undefined;
        this.referenceHighlightTimer = undefined;
      }, 2200);
      return true;
    }

    target.focus({preventScroll: true});
    target.scrollIntoView({block: 'start', inline: 'nearest'});

    // On short pages there may be no scroll range. Highlight the destination
    // even in that case, so a jump always has visible feedback.
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      target.animate(
        [
          {outlineColor: 'var(--link-color, #1967d2)', offset: 0},
          {outlineColor: 'var(--link-color, #1967d2)', offset: 0.65},
          {outlineColor: 'transparent', offset: 1},
        ],
        {duration: 2200}
      );
    }
    return true;
  }

  _handleAccessModified() {
    if (!this.editing) return;
    const {add, remove, parent} = this.computeAddAndRemove();
    this.modified =
      Object.keys(add).length > 0 || Object.keys(remove).length > 0 || !!parent;
    // Counts and filter matches can change even when modified stays true.
    this.requestUpdate();
  }

  legacyHandleAccessModified() {
    this.modified = true;
  }

  _repoChanged(repo?: RepoName) {
    if (this.modernLayout) {
      this.cancelReferenceIndexJump();
    }
    this.loading = true;
    if (!repo) {
      return Promise.resolve();
    }
    return this.modernLayout ? this.reload(repo) : this.legacyReload(repo);
  }

  private reload(repo: RepoName) {
    const errFn = (response?: Response | null) => {
      firePageError(response);
    };

    this.editSnapshot = undefined;
    this.modified = false;
    this.editing = false;

    // Always reset sections when a repo changes.
    this.accessFilter = '';
    this.editingFilterMatches = undefined;
    this.collapsedSections = new Set();
    this.sections = [];
    const sectionsPromises = this.restApiService
      .getRepoAccessRights(repo, errFn)
      .then(res => {
        if (!res) {
          return Promise.resolve(undefined);
        }

        // Keep a copy of the original inherit from values separate from
        // the ones data bound to gr-autocomplete, so the original value
        // can be restored if the user cancels.
        if (res.inherits_from) {
          this.inheritsFrom = {...res.inherits_from};
          this.originalInheritsFrom = {...res.inherits_from};
        } else {
          this.inheritsFrom = undefined;
          this.originalInheritsFrom = undefined;
        }
        // Initialize the filter value so when the user clicks edit, the
        // current value appears. If there is no parent repo, it is
        // initialized as an empty string.
        this.inheritFromFilter = res.inherits_from
          ? res.inherits_from.name
          : ('' as RepoName);
        // 'as EditableLocalAccessSectionInfo' is required because res.local
        // type doesn't have index signature
        this.local = res.local as EditableLocalAccessSectionInfo;
        this.groups = res.groups;
        this.weblinks = res.config_web_links || [];
        this.canUpload = res.can_upload;
        this.disableSaveWithoutReview = !!res.require_change_for_config_update;
        this.ownerOf = res.owner_of || [];
        return toSortedPermissionsArray(this.local);
      });

    const capabilitiesPromises = this.restApiService
      .getCapabilities(errFn)
      .then(res => {
        if (!res) {
          return Promise.resolve(undefined);
        }

        return res;
      });

    const repoPromise = this.restApiService.getRepo(repo, errFn);

    return Promise.all([
      sectionsPromises,
      capabilitiesPromises,
      repoPromise,
    ]).then(([sections, capabilities, project]) => {
      this.capabilities = capabilities;
      this.labels = project?.labels;
      this.sections = sections;
      this.loading = false;
    });
  }

  private legacyReload(repo: RepoName) {
    const errFn = (response?: Response | null) => {
      firePageError(response);
    };

    this.editing = false;

    // Always reset sections when a repo changes.
    this.sections = [];
    const sectionsPromises = this.restApiService
      .getRepoAccessRights(repo, errFn)
      .then(res => {
        if (!res) {
          return Promise.resolve(undefined);
        }

        // Keep a copy of the original inherit from values separate from
        // the ones data bound to gr-autocomplete, so the original value
        // can be restored if the user cancels.
        if (res.inherits_from) {
          this.inheritsFrom = {...res.inherits_from};
          this.originalInheritsFrom = {...res.inherits_from};
        } else {
          this.inheritsFrom = undefined;
          this.originalInheritsFrom = undefined;
        }
        // Initialize the filter value so when the user clicks edit, the
        // current value appears. If there is no parent repo, it is
        // initialized as an empty string.
        this.inheritFromFilter = res.inherits_from
          ? res.inherits_from.name
          : ('' as RepoName);
        // 'as EditableLocalAccessSectionInfo' is required because res.local
        // type doesn't have index signature
        this.local = res.local as EditableLocalAccessSectionInfo;
        this.groups = res.groups;
        this.weblinks = res.config_web_links || [];
        this.canUpload = res.can_upload;
        this.disableSaveWithoutReview = !!res.require_change_for_config_update;
        this.ownerOf = res.owner_of || [];
        return toSortedPermissionsArray(this.local);
      });

    const capabilitiesPromises = this.restApiService
      .getCapabilities(errFn)
      .then(res => {
        if (!res) {
          return Promise.resolve(undefined);
        }

        return res;
      });

    const labelsPromises = this.restApiService
      .getRepo(repo, errFn)
      .then(res => {
        if (!res) {
          return Promise.resolve(undefined);
        }

        return res.labels;
      });

    return Promise.all([
      sectionsPromises,
      capabilitiesPromises,
      labelsPromises,
    ]).then(([sections, capabilities, labels]) => {
      this.capabilities = capabilities;
      this.labels = labels;
      this.sections = sections;
      this.loading = false;
    });
  }

  handleUpdateInheritFrom(e: AutocompleteCommitEvent) {
    this.inheritsFrom = {
      ...(this.inheritsFrom ?? {}),
      id: e.detail.value as UrlEncodedRepoName,
      name: this.inheritFromFilter,
    };
    if (this.modernLayout) {
      this._handleAccessModified();
    } else {
      this.legacyHandleAccessModified();
    }
  }

  private getInheritFromSuggestions(): Promise<AutocompleteSuggestion[]> {
    return this.restApiService
      .getRepos(
        this.inheritFromFilter,
        MAX_AUTOCOMPLETE_RESULTS,
        /* offset=*/ undefined,
        throwingErrorCallback
      )
      .then(response => {
        const repos: AutocompleteSuggestion[] = [];
        if (!response) {
          return repos;
        }
        for (const item of response) {
          repos.push({
            name: item.name,
            value: item.id,
          });
        }
        return repos;
      });
  }

  private canEditAccess() {
    return !!this.ownerOf?.length || !!this.canUpload;
  }

  private handleEdit() {
    if (this.modernLayout) {
      if (!this.editing && (this.loading || !this.canEditAccess())) return;
    }
    this.editing = !this.editing;
  }

  private async handleDiscard() {
    if (!this.editing || !this.modified || !this.editSnapshot) return;

    // Capture the document and scrollable ancestors across shadow roots.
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

    // The Discard button becomes disabled. Keep focus on the stable toolbar
    // instead of letting the browser move it when the button is disabled.
    if (this.shadowRoot?.activeElement?.id === 'discardBtn') {
      this.renderRoot
        .querySelector<HTMLElement>('.editToolbar')
        ?.focus({preventScroll: true});
    }

    // Use the original map keys, not editable reference names, so a renamed
    // reference retains its collapsed state after its name is restored.
    const collapsedValues = new Set(
      [...this.collapsedSections].map(section => section.value)
    );
    const collapsedIds = new Set(
      Object.entries(this.local ?? {})
        .filter(([, value]) => collapsedValues.has(value))
        .map(([id]) => id)
    );

    const repo = this.repo;
    this.cancelReferenceIndexJump();
    if (!this.restoreEditSnapshot()) return;
    this.collapsedSections = new Set(
      (this.sections ?? []).filter(section =>
        collapsedIds.has(section.id ?? '')
      )
    );
    const restoredSections = this.sections;
    await this.updateComplete;
    // Wait for the recreated reference editors to render before restoring
    // the viewport; otherwise the document may still have its old height.
    await Promise.all(
      Array.from(
        this.renderRoot.querySelectorAll<GrAccessSection>('gr-access-section'),
        section => section.updateComplete
      )
    );
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
    if (
      !this.isConnected ||
      !this.editing ||
      this.repo !== repo ||
      this.sections !== restoredSections
    )
      return;

    for (const [element, position] of scrollPositions) {
      if (!element.isConnected) continue;
      element.scrollTo({...position, behavior: 'instant'});
    }
  }

  private restoreEditSnapshot(): boolean {
    if (!this.editSnapshot) return false;

    // Keep the snapshot untouched so further edits can also be discarded.
    // Replacing the section objects recreates their nested editors.
    this.local = structuredClone(this.editSnapshot);
    this.sections = toSortedPermissionsArray(this.local);
    this.editingFilterMatches =
      this.editing && this.accessFilter.trim()
        ? new Set(this.sections.filter(section => this.matchesFilter(section)))
        : undefined;
    this.collapsedSections = new Set();
    this.inheritsFrom = this.originalInheritsFrom
      ? {...this.originalInheritsFrom}
      : undefined;
    this.inheritFromFilter = this.originalInheritsFrom?.name;
    this.modified = false;
    return true;
  }

  handleAddedSectionRemoved(index: number) {
    if (!this.sections) return;
    assertIsDefined(this.local, 'local');
    // The displayed ref may have been renamed since it was added.
    const section = this.sections[index];
    if (!section) return;
    const next = new Set(this.collapsedSections);
    next.delete(section);
    this.collapsedSections = next;
    const key = Object.keys(this.local).find(
      key => this.local?.[key] === section.value
    );
    if (key !== undefined) delete this.local[key];
    this.sections = this.sections
      .slice(0, index)
      .concat(this.sections.slice(index + 1, this.sections.length));
    this._handleAccessModified();
  }

  // private but used in tests
  legacyHandleAddedSectionRemoved(index: number) {
    if (!this.sections) return;
    assertIsDefined(this.local, 'local');
    delete this.local[this.sections[index].id];
    this.sections = this.sections
      .slice(0, index)
      .concat(this.sections.slice(index + 1, this.sections.length));
  }

  private handleEditingChanged(editingOld: boolean) {
    // Ignore when editing gets set initially.
    if (!editingOld || this.editing) {
      return;
    }
    this.modified = false;
    if (this.restoreEditSnapshot()) {
      this.editSnapshot = undefined;
      return;
    }
    // Remove any unsaved but added refs.
    if (this.sections) {
      this.sections = this.sections.filter(p => !p.value.added);
    }
    // Restore inheritFrom.
    if (this.inheritsFrom) {
      this.inheritsFrom = this.originalInheritsFrom
        ? {...this.originalInheritsFrom}
        : undefined;
      this.inheritFromFilter = this.originalInheritsFrom?.name;
    }
    this.inheritFromFilter = this.originalInheritsFrom?.name;
    if (!this.local) {
      return;
    }
    for (const key of Object.keys(this.local)) {
      if (this.local[key].added) {
        delete this.local[key];
      }
    }
  }

  private legacyHandleEditingChanged(editingOld: boolean) {
    // Ignore when editing gets set initially.
    if (!editingOld || this.editing) {
      return;
    }
    // Remove any unsaved but added refs.
    if (this.sections) {
      this.sections = this.sections.filter(p => !p.value.added);
    }
    // Restore inheritFrom.
    if (this.inheritsFrom) {
      this.inheritsFrom = this.originalInheritsFrom
        ? {...this.originalInheritsFrom}
        : undefined;
      this.inheritFromFilter = this.originalInheritsFrom?.name;
    }
    if (!this.local) {
      return;
    }
    for (const key of Object.keys(this.local)) {
      if (this.local[key].added) {
        delete this.local[key];
      }
    }
  }

  private updateRemoveObj(
    addRemoveObj: {remove: PropertyTreeNode},
    path: string[]
  ) {
    let curPos: PropertyTreeNode = addRemoveObj.remove;
    for (const item of path) {
      if (!curPos[item]) {
        if (item === path[path.length - 1]) {
          if (path[path.length - 2] === 'permissions') {
            curPos[item] = {rules: {}};
          } else if (path.length === 1) {
            curPos[item] = {permissions: {}};
          } else {
            curPos[item] = {};
          }
        } else {
          curPos[item] = {};
        }
      }
      // The last item can be a PrimitiveValue, but we don't use it
      // All intermediate items are PropertyTreeNode
      // TODO(TS): rewrite this loop and process the last item explicitly
      curPos = curPos[item] as PropertyTreeNode;
    }
    return addRemoveObj;
  }

  private updateAddObj(
    addRemoveObj: {add: PropertyTreeNode},
    path: string[],
    value: PropertyTreeNode | PrimitiveValue
  ) {
    let curPos: PropertyTreeNode = addRemoveObj.add;
    for (const item of path) {
      if (!curPos[item]) {
        if (item === path[path.length - 1]) {
          curPos[item] = value;
        } else {
          curPos[item] = {};
        }
      }
      // The last item can be a PrimitiveValue, but we don't use it
      // All intermediate items are PropertyTreeNode
      // TODO(TS): rewrite this loop and process the last item explicitly
      curPos = curPos[item] as PropertyTreeNode;
    }
    return addRemoveObj;
  }

  recursivelyRemoveDeleted(obj?: PropertyTreeNode) {
    if (!obj) return;
    for (const k of Object.keys(obj)) {
      const node = obj[k];
      if (typeof node === 'object') {
        if (node.deleted) {
          delete obj[k];
          continue;
        }
        this.recursivelyRemoveDeleted(node);
      }
    }
  }

  /**
   * Used to recursively remove any objects with a 'deleted' bit.
   *
   * private but used in test
   */
  legacyRecursivelyRemoveDeleted(obj?: PropertyTreeNode) {
    if (!obj) return;
    for (const k of Object.keys(obj)) {
      const node = obj[k];
      if (typeof node === 'object') {
        if (node.deleted) {
          delete obj[k];
          return;
        }
        this.legacyRecursivelyRemoveDeleted(node);
      }
    }
  }

  recursivelyUpdateAddRemoveObj(
    obj: PropertyTreeNode | undefined,
    addRemoveObj: {
      add: PropertyTreeNode;
      remove: PropertyTreeNode;
    },
    path: string[] = []
  ) {
    if (!obj) return;
    for (const k of Object.keys(obj)) {
      const node = obj[k];
      if (typeof node === 'object') {
        const updatedId = node.updatedId;
        const ref = updatedId ? updatedId : k;
        if (node.deleted) {
          this.updateRemoveObj(addRemoveObj, path.concat(k));
          continue;
        } else if (node.modified) {
          this.updateRemoveObj(addRemoveObj, path.concat(k));
          // Never prune the live editor tree when calculating pending changes.
          const value = structuredClone(node);
          this.recursivelyRemoveDeleted(value);
          this.updateAddObj(addRemoveObj, path.concat(ref), value);
          continue;
        } else if (node.added) {
          const value = structuredClone(node);
          this.recursivelyRemoveDeleted(value);
          this.updateAddObj(addRemoveObj, path.concat(ref), value);
          continue;
        }
        this.recursivelyUpdateAddRemoveObj(node, addRemoveObj, path.concat(k));
      }
    }
  }

  legacyRecursivelyUpdateAddRemoveObj(
    obj: PropertyTreeNode | undefined,
    addRemoveObj: {
      add: PropertyTreeNode;
      remove: PropertyTreeNode;
    },
    path: string[] = []
  ) {
    if (!obj) return;
    for (const k of Object.keys(obj)) {
      const node = obj[k];
      if (typeof node === 'object') {
        const updatedId = node.updatedId;
        const ref = updatedId ? updatedId : k;
        if (node.deleted) {
          this.updateRemoveObj(addRemoveObj, path.concat(k));
          continue;
        } else if (node.modified) {
          this.updateRemoveObj(addRemoveObj, path.concat(k));
          this.updateAddObj(addRemoveObj, path.concat(ref), node);
          /* Special case for ref changes because they need to be added and
          removed in a different way. The new ref needs to include all
          changes but also the initial state. To do this, instead of
          continuing with the same recursion, just remove anything that is
          deleted in the current state. */
          if (updatedId && updatedId !== k) {
            this.legacyRecursivelyRemoveDeleted(
              addRemoveObj.add[updatedId] as PropertyTreeNode
            );
          }
          continue;
        } else if (node.added) {
          this.updateAddObj(addRemoveObj, path.concat(ref), node);
          /**
           * As add / delete both can happen in the new section,
           * so here to make sure it will remove the deleted ones.
           *
           * @see Issue 11339
           */
          this.legacyRecursivelyRemoveDeleted(
            addRemoveObj.add[k] as PropertyTreeNode
          );
          continue;
        }
        this.legacyRecursivelyUpdateAddRemoveObj(
          node,
          addRemoveObj,
          path.concat(k)
        );
      }
    }
  }

  /**
   * Returns an object formatted for saving or submitting access changes for
   * review
   *
   * private but used in test
   */
  computeAddAndRemove() {
    const addRemoveObj: {
      add: PropertyTreeNode;
      remove: PropertyTreeNode;
      parent?: string | null;
    } = {
      add: {},
      remove: {},
    };
    const originalInheritsFromId = this.originalInheritsFrom
      ? singleDecodeURL(this.originalInheritsFrom.id)
      : undefined;
    const inheritsFromId = this.inheritsFrom
      ? singleDecodeURL(this.inheritsFrom.id)
      : undefined;
    const inheritFromChanged =
      // Inherit from changed
      (originalInheritsFromId && originalInheritsFromId !== inheritsFromId) ||
      // Inherit from added (did not have one initially);
      (!originalInheritsFromId && inheritsFromId);
    if (!this.local) {
      return addRemoveObj;
    }
    if (this.modernLayout) {
      this.recursivelyUpdateAddRemoveObj(this.local, addRemoveObj);
    } else {
      this.legacyRecursivelyUpdateAddRemoveObj(this.local, addRemoveObj);
    }
    if (inheritFromChanged) {
      addRemoveObj.parent = inheritsFromId;
    }
    return addRemoveObj;
  }

  private async handleCreateSection() {
    if (!this.local) return;
    // Ensure the new reference is visible and can receive focus.
    this.updateAccessFilter('');
    let newRef = 'refs/for/*';
    // Avoid using an already used key for the placeholder, since it
    // immediately gets added to an object.
    while (this.local[newRef]) {
      newRef = `${newRef}*`;
    }
    const section = {permissions: {}, added: true};
    this.sections!.push({id: newRef as GitRef, value: section});
    this.local[newRef] = section;
    this._handleAccessModified();
    this.requestUpdate();
    await this.updateComplete;
    const sectionEditor = this.accessSection;
    await sectionEditor?.updateComplete;
    sectionEditor?.editReference();
  }

  private legacyHandleCreateSection() {
    if (!this.local) return;
    let newRef = 'refs/for/*';
    // Avoid using an already used key for the placeholder, since it
    // immediately gets added to an object.
    while (this.local[newRef]) {
      newRef = `${newRef}*`;
    }
    const section = {permissions: {}, added: true};
    this.sections!.push({id: newRef as GitRef, value: section});
    this.local[newRef] = section;
    this.requestUpdate();
    assertIsDefined(this.accessSection, 'accessSection');
    // Template already instantiated at this point
    this.accessSection.editReference();
  }

  private getObjforSave(): ProjectAccessInput | undefined {
    const addRemoveObj = this.computeAddAndRemove();
    // If there are no changes, don't actually save.
    if (
      !Object.keys(addRemoveObj.add).length &&
      !Object.keys(addRemoveObj.remove).length &&
      !addRemoveObj.parent
    ) {
      fireAlert(this, NOTHING_TO_SAVE);
      return;
    }
    const obj: ProjectAccessInput = {
      add: addRemoveObj.add,
      remove: addRemoveObj.remove,
    } as unknown as ProjectAccessInput;
    if (addRemoveObj.parent) {
      obj.parent = addRemoveObj.parent;
    }
    return obj;
  }

  handleSave(e: Event) {
    const obj = this.getObjforSave();
    if (!obj) {
      return;
    }
    const button = e && (e.currentTarget as GrButton);
    if (button) {
      button.loading = true;
    }
    const repo = this.repo;
    if (!repo) {
      return Promise.resolve();
    }
    return this.restApiService
      .setRepoAccessRights(repo, obj)
      .then(() => this.reload(repo))
      .finally(() => {
        if (button) {
          button.loading = false;
        }
      });
  }

  legacyHandleSave(e: Event) {
    const obj = this.getObjforSave();
    if (!obj) {
      return;
    }
    const button = e && (e.target as GrButton);
    if (button) {
      button.loading = true;
    }
    const repo = this.repo;
    if (!repo) {
      return Promise.resolve();
    }
    return this.restApiService
      .setRepoAccessRights(repo, obj)
      .then(() => {
        this.legacyReload(repo);
      })
      .finally(() => {
        this.modified = false;
        if (button) {
          button.loading = false;
        }
      });
  }

  handleSaveForReview(e: Event) {
    const obj = this.getObjforSave();
    if (!obj) {
      return;
    }
    const button = e && (e.currentTarget as GrButton);
    if (button) {
      button.loading = true;
    }
    if (!this.repo) {
      return;
    }
    return this.restApiService
      .setRepoAccessRightsForReview(this.repo, obj)
      .then(change => {
        // Don't navigate on server error.
        if (change) {
          this.modified = false;
          this.getNavigation().setUrl(createChangeUrl({change}));
        }
      })
      .finally(() => {
        if (button) {
          button.loading = false;
        }
      });
  }

  legacyHandleSaveForReview(e: Event) {
    const obj = this.getObjforSave();
    if (!obj) {
      return;
    }
    const button = e && (e.target as GrButton);
    if (button) {
      button.loading = true;
    }
    if (!this.repo) {
      return;
    }
    return this.restApiService
      .setRepoAccessRightsForReview(this.repo, obj)
      .then(change => {
        // Don't navigate on server error.
        if (change) {
          this.getNavigation().setUrl(createChangeUrl({change}));
        }
      })
      .finally(() => {
        this.modified = false;
        if (button) {
          button.loading = false;
        }
      });
  }

  computeMainClass() {
    const classList = [];
    if (this.modernLayout) {
      if (this.canEditAccess()) {
        classList.push('admin');
      }
    } else {
      if ((this.ownerOf && this.ownerOf.length > 0) || this.canUpload) {
        classList.push('admin');
      }
    }
    if (this.editing) {
      classList.push('editing');
    }
    return classList.join(' ');
  }

  computeParentHref() {
    if (!this.inheritsFrom?.name) return '';
    return createRepoUrl({
      repo: this.inheritsFrom.name,
      detail: RepoDetailView.ACCESS,
    });
  }

  private handleEditInheritFromTextChanged(e: ValueChangedEvent) {
    this.inheritFromFilter = e.detail.value as RepoName;
  }

  private handleAccessSectionChanged(
    e: ValueChangedEvent<PermissionAccessSection>,
    index: number
  ) {
    this.sections![index] = e.detail.value;
    this.requestUpdate();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gr-repo-access': GrRepoAccess;
  }
}
