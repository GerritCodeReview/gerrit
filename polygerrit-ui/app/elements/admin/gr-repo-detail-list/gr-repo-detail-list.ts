/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {
  repoDetailListLegacyStyles,
  repoDetailListStyles,
} from './gr-repo-detail-list-styles';
import {ViewportLayoutController} from '../../lit/viewport-layout-controller';
import '../../shared/gr-account-label/gr-account-label';
import '../../shared/gr-button/gr-button';
import '../../shared/gr-copy-clipboard/gr-copy-clipboard';
import '../../shared/gr-date-formatter/gr-date-formatter';
import '../../shared/gr-dialog/gr-dialog';
import '../../shared/gr-icon/gr-icon';
import '../../shared/gr-tooltip-content/gr-tooltip-content';
import '../gr-create-pointer-dialog/gr-create-pointer-dialog';
import {GrCreatePointerDialog} from '../gr-create-pointer-dialog/gr-create-pointer-dialog';
import '../gr-confirm-delete-item-dialog/gr-confirm-delete-item-dialog';
import '@material/web/textfield/outlined-text-field';
import {type MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import '@material/web/chips/assist-chip';
import '../../shared/gr-list-view/gr-list-view';
import {
  BranchInfo,
  GitPersonInfo,
  GitRef,
  ProjectInfo,
  RepoName,
  ServerInfo,
  TagInfo,
  WebLinkInfo,
} from '../../../types/common';
import {firePageError} from '../../../utils/event-util';
import {getSafeAdminWebLinkUrl} from '../../../utils/admin-web-link-util';
import {computeMainCodeBrowserWeblink} from '../../../utils/weblink-util';
import {getAppContext} from '../../../services/app-context';
import {ErrorCallback} from '../../../api/rest';
import {grFormStyles} from '../../../styles/gr-form-styles';
import {sharedStyles} from '../../../styles/shared-styles';
import {materialStyles} from '../../../styles/gr-material-styles';
import {modalStyles} from '../../../styles/gr-modal-styles';
import {html, LitElement, nothing, PropertyValues} from 'lit';
import {customElement, property, query, state} from 'lit/decorators.js';
import {assertIsDefined} from '../../../utils/common-util';
import {subscribe} from '../../lit/subscription-controller';
import {configModelToken} from '../../../models/config/config-model';
import {resolve} from '../../../models/dependency';
import {
  createRepoUrl,
  RepoDetailView,
  RepoViewState,
} from '../../../models/views/repo';
import '../../shared/gr-weblink/gr-weblink';
import {tableStyles} from '../../../styles/gr-table-styles';
import {ifDefined} from 'lit/directives/if-defined.js';
import {KnownExperimentId} from '../../../services/flags/flags';

const PGP_START = '-----BEGIN PGP SIGNATURE-----';

@customElement('gr-repo-detail-list')
export class GrRepoDetailList extends LitElement {
  @query('#modal')
  private readonly modal?: HTMLDialogElement;

  @query('#createModal')
  private readonly createModal?: HTMLDialogElement;

  @query('#createNewModal')
  private readonly createNewModal?: GrCreatePointerDialog;

  @property({type: Object})
  params?: RepoViewState;

  @property()
  newItemName = false;

  @state()
  detailType?: RepoDetailView.BRANCHES | RepoDetailView.TAGS;

  @state() isOwner = false;

  @state() private canAdd = false;

  @state() loggedIn = false;

  @state() offset = 0;

  @state() repo?: RepoName;

  @state() items?: BranchInfo[] | TagInfo[];

  @state() readonly itemsPerPage = 25;

  @state() loading = true;

  @state() filter?: string;

  @state() refName?: GitRef;

  @state() isEditing = false;

  @state() revisedRef?: GitRef;

  @state() serverConfig?: ServerInfo;

  private itemsRequestId = 0;

  private readonly restApiService = getAppContext().restApiService;

  private readonly getConfigModel = resolve(this, configModelToken);

  private get modernLayout() {
    return getAppContext().flagsService.isEnabled(
      KnownExperimentId.ADMIN_MODERN_LAYOUT
    );
  }

  constructor() {
    super();
    if (this.modernLayout) {
      new ViewportLayoutController(this);
    }
    subscribe(
      this,
      () => this.getConfigModel().serverConfig$,
      config => (this.serverConfig = config)
    );
  }

  static override get styles() {
    return [
      materialStyles,
      grFormStyles,
      sharedStyles,
      modalStyles,
      tableStyles,
      repoDetailListLegacyStyles,
      repoDetailListStyles,
    ];
  }

  override connectedCallback() {
    this.toggleAttribute('modern-layout', this.modernLayout);
    super.connectedCallback();
  }

  override willUpdate(changedProperties: PropertyValues) {
    if (changedProperties.has('params')) {
      if (this.modernLayout) {
        this.paramsChanged();
      } else {
        this.legacyParamsChanged();
      }
    }
  }

  override render() {
    return this.modernLayout
      ? this.renderModernLayout()
      : this.renderLegacyLayout();
  }

  private renderModernLayout() {
    if (!this.repo || !this.detailType) return nothing;

    const isBranches = this.detailType === RepoDetailView.BRANCHES;

    return html`
      <gr-list-view
        ?modern-layout=${this.modernLayout}
        .createNew=${this.loggedIn && (!isBranches || this.canAdd)}
        .createNewText=${isBranches ? 'Create Branch' : 'Create Tag'}
        .createNewIcon=${'add'}
        .filterPlaceholder=${isBranches ? 'Filter branches' : 'Filter tags'}
        .filter=${this.filter}
        .itemsPerPage=${this.itemsPerPage}
        .items=${this.items}
        .loading=${this.loading}
        .offset=${this.offset}
        .path=${this.getPath()}
        @create-clicked=${() => this.handleCreateClicked()}
      >
        <slot name="admin-heading" slot="mobile-heading"></slot>
        <slot name="admin-tabs" slot="after-heading"></slot>
        ${this.renderHeading()} ${this.renderTable()}
      </gr-list-view>

      ${this.renderDeleteDialog()} ${this.renderCreateDialog()}
      ${this.renderDefaultBranchDialog()}
    `;
  }

  private renderLegacyLayout() {
    if (!this.repo) return nothing;
    if (!this.detailType) return nothing;
    return html`
      <gr-list-view
        .createNew=${this.loggedIn &&
        (this.detailType !== RepoDetailView.BRANCHES || this.canAdd)}
        .createNewText=${this.detailType === RepoDetailView.BRANCHES
          ? 'Create Branch'
          : ' Create Tag'}
        .filter=${this.filter}
        .itemsPerPage=${this.itemsPerPage}
        .items=${this.items}
        .loading=${this.loading}
        .offset=${this.offset}
        .path=${this.getPath()}
        @create-clicked=${() => {
          this.handleCreateClicked();
        }}
      >
        <table id="list" class="genericList gr-form-styles">
          <tbody>
            <tr class="headerRow">
              <th class="name topHeader">Name</th>
              <th class="revision topHeader">Revision</th>
              <th
                class="message topHeader ${this.detailType ===
                RepoDetailView.BRANCHES
                  ? 'hideItem'
                  : ''}"
              >
                Message
              </th>
              <th
                class="tagger topHeader ${this.detailType ===
                RepoDetailView.BRANCHES
                  ? 'hideItem'
                  : ''}"
              >
                Tagger
              </th>
              <th class="repositoryBrowser topHeader">Repository Browser</th>
              <th class="delete topHeader"></th>
            </tr>
            <tr
              id="loading"
              class="loadingMsg ${this.loading ? 'loading' : ''}"
            >
              <td>Loading...</td>
            </tr>
          </tbody>
          <tbody class=${this.loading ? 'loading' : ''}>
            ${this.items
              ?.slice(0, this.itemsPerPage)
              .map((item, index) => this.legacyRenderItemList(item, index))}
          </tbody>
        </table>
        <dialog id="modal" tabindex="-1">
          <gr-confirm-delete-item-dialog
            class="confirmDialog"
            .item=${this.refName}
            .itemTypeName=${this.computeItemName(this.detailType)}
            @confirm=${() => this.legacyHandleDeleteItemConfirm()}
            @cancel=${() => {
              this.handleConfirmDialogCancel();
            }}
          ></gr-confirm-delete-item-dialog>
        </dialog>
      </gr-list-view>
      <dialog id="createModal" tabindex="-1">
        <gr-dialog
          id="createDialog"
          ?disabled=${!this.newItemName}
          confirm-label="Create"
          @confirm=${() => {
            this.handleCreateItem();
          }}
          @cancel=${() => {
            this.handleCloseCreate();
          }}
        >
          <div class="header" slot="header">
            Create ${this.computeItemName(this.detailType)}
          </div>
          <div class="main" slot="main">
            <gr-create-pointer-dialog
              id="createNewModal"
              .detailType=${this.computeItemName(this.detailType)}
              .itemDetail=${this.detailType}
              .repoName=${this.repo}
              @update-item-name=${() => {
                this.handleUpdateItemName();
              }}
            ></gr-create-pointer-dialog>
          </div>
        </gr-dialog>
      </dialog>
    `;
  }

  private renderHeading() {
    const isBranches = this.detailType === RepoDetailView.BRANCHES;

    return html`
      <div class="pageHeading" slot="heading">
        ${this.renderHeadingIcon(isBranches)}

        <h1>${isBranches ? 'Branches' : 'Tags'}</h1>

        <p>
          ${isBranches
            ? 'Browse and manage repository branches.'
            : 'Browse and manage repository tags.'}
        </p>
      </div>
    `;
  }

  private renderHeadingIcon(isBranches: boolean) {
    return html`
      <gr-icon
        class="headingIcon"
        icon=${isBranches ? 'alt_route' : 'sell'}
        aria-hidden="true"
      ></gr-icon>
    `;
  }

  private renderTable() {
    const isTags = this.detailType === RepoDetailView.TAGS;
    const columnCount = isTags ? 6 : 4;

    return html`
      <table
        id="list"
        class="genericList ${isTags ? 'tags' : 'branches'}"
        role="table"
        aria-label=${isTags ? 'Tags' : 'Branches'}
        aria-busy=${this.loading ? 'true' : 'false'}
      >
        <thead role="rowgroup">
          <tr class="headerRow" role="row">
            <th class="name topHeader" scope="col" role="columnheader">Name</th>

            <th class="revision topHeader" scope="col" role="columnheader">
              Revision
            </th>

            ${isTags
              ? html`
                  <th class="message topHeader" scope="col" role="columnheader">
                    Message
                  </th>

                  <th class="tagger topHeader" scope="col" role="columnheader">
                    Tagger
                  </th>
                `
              : nothing}

            <th
              class="repositoryBrowser topHeader"
              scope="col"
              role="columnheader"
            >
              Repository browser
            </th>

            <th
              class="delete topHeader"
              scope="col"
              role="columnheader"
              aria-label="Actions"
            ></th>
          </tr>
        </thead>

        <tbody role="rowgroup">
          ${this.loading
            ? html`
                <tr id="loading" class="loadingMsg loading" role="row">
                  <td colspan=${columnCount} role="cell">Loading...</td>
                </tr>
              `
            : this.renderItems(columnCount)}
        </tbody>
      </table>
    `;
  }

  private renderItems(columnCount: number) {
    if (!this.items?.length) {
      const itemName =
        this.detailType === RepoDetailView.BRANCHES ? 'branches' : 'tags';

      return html`
        <tr class="emptyRow" role="row">
          <td colspan=${columnCount} role="cell" aria-live="polite">
            ${this.filter?.trim()
              ? `No matching ${itemName} found.`
              : `No ${itemName} found.`}
          </td>
        </tr>
      `;
    }

    return this.items
      .slice(0, this.itemsPerPage)
      .map((item, index) => this.renderItemList(item, index));
  }

  private renderItemList(item: BranchInfo | TagInfo, index: number) {
    const isTags = this.detailType === RepoDetailView.TAGS;

    const name = this.stripRefs(item.ref, this.detailType);

    const isHead = !isTags && item.ref === 'HEAD';

    const canEdit =
      this.computeCanEditClass(item.ref, this.detailType, this.isOwner) ===
      'canEdit';

    const isEditing = canEdit && this.isEditing;

    const canDelete = item.can_delete === true;

    const webLinks = this.computeWeblink(item)
      .map(link => this.renderWeblink(link))
      .filter(link => link !== nothing);

    const hasActions = canDelete || webLinks.length > 0;

    return html`
      <tr
        class="table"
        role="row"
        ?data-deletable=${canDelete}
        ?data-actions=${hasActions}
      >
        <td class="${this.detailType} name" role="cell">
          ${this.renderItemName(item, name, isHead)}
        </td>

        <td
          class="${this.detailType} revision
            ${canEdit ? 'canEdit' : ''}
            ${isHead ? 'symbolicRevision' : ''}"
          role="cell"
        >
          <span class="fieldLabel"> ${isHead ? 'Branch' : 'Revision'} </span>

          ${this.renderRevision(item, index, isHead, canEdit && !isEditing)}
        </td>

        ${isTags ? this.renderTagFields(item as TagInfo) : nothing}

        <td
          class="repositoryBrowser"
          role="cell"
          ?data-empty=${!webLinks.length}
        >
          ${webLinks.length
            ? html`
                <div
                  class="repositoryChips"
                  role="group"
                  aria-label="Repository browsers for ${name}"
                >
                  ${webLinks}
                </div>
              `
            : html`<span class="placeholder">—</span>`}
        </td>

        <td class="delete" role="cell" ?data-empty=${!canDelete}>
          ${this.renderDeleteButton(name, index, canDelete)}
        </td>
      </tr>
    `;
  }

  private legacyRenderItemList(item: BranchInfo | TagInfo, index: number) {
    return html`
      <tr class="table">
        <td class="${this.detailType} name">
          <a href=${ifDefined(this.computeFirstWebLink(item)?.url)}>
            ${this.stripRefs(item.ref, this.detailType)}
          </a>
        </td>
        <td
          class="${this.detailType} revision ${this.computeCanEditClass(
            item.ref,
            this.detailType,
            this.isOwner
          )}"
        >
          <span class="revisionNoEditing"> ${item.revision} </span>
          <span class="revisionEdit ${this.isEditing ? 'editing' : ''}">
            <span class="revisionWithEditing"> ${item.revision} </span>
            <gr-button
              class="editBtn"
              link
              data-index=${index}
              @click=${() => {
                this.legacyHandleEditRevision(index);
              }}
            >
              Edit
            </gr-button>
            <md-outlined-text-field
              class="editItem showBlueFocusBorder"
              .value=${this.revisedRef ?? ''}
              @input=${(e: InputEvent) => {
                const target = e.target as HTMLInputElement;
                this.revisedRef = target.value as GitRef;
              }}
            >
            </md-outlined-text-field>
            <gr-button
              class="cancelBtn editItem"
              link
              @click=${() => {
                this.handleCancelRevision();
              }}
            >
              Cancel
            </gr-button>
            <gr-button
              class="saveBtn editItem"
              link
              data-index=${index}
              ?disabled=${!this.revisedRef}
              @click=${() => {
                this.legacyHandleSaveRevision(index);
              }}
            >
              Save
            </gr-button>
          </span>
        </td>
        <td
          class="message ${this.detailType === RepoDetailView.BRANCHES
            ? 'hideItem'
            : ''}"
        >
          ${(item as TagInfo)?.message
            ? (item as TagInfo).message?.split(PGP_START)[0]
            : ''}
        </td>
        <td
          class="tagger ${this.detailType === RepoDetailView.BRANCHES
            ? 'hideItem'
            : ''}"
        >
          ${this.legacyRenderTagger((item as TagInfo).tagger)}
        </td>
        <td class="repositoryBrowser">
          ${this.legacyComputeWeblink(item).map(link =>
            this.legacyRenderWeblink(link)
          )}
        </td>
        <td class="delete">
          <gr-button
            class="deleteButton ${item.can_delete ? 'show' : ''}"
            link
            data-index=${index}
            @click=${() => {
              this.legacyHandleDeleteItem(index);
            }}
          >
            Delete
          </gr-button>
        </td>
      </tr>
    `;
  }

  private renderItemName(
    item: BranchInfo | TagInfo,
    name: string,
    isHead: boolean
  ) {
    const href = getSafeAdminWebLinkUrl(this.computeFirstWebLink(item)?.url);

    return html`
      <div class="nameContent">
        <gr-icon
          class="referenceIcon"
          .icon=${this.detailType === RepoDetailView.TAGS
            ? 'sell'
            : 'alt_route'}
          aria-hidden="true"
        ></gr-icon>
        ${href
          ? html`<a class="refName" href=${href}>${name}</a>`
          : html`<span class="refName">${name}</span>`}
        ${isHead ? this.renderDefaultBranchLabel() : nothing}
      </div>
    `;
  }

  private renderDefaultBranchLabel() {
    return html`
      <gr-tooltip-content
        class="defaultBranchTooltip"
        has-tooltip
        title="HEAD determines the default branch checked out when cloning this repository without specifying a branch."
      >
        <span class="adminStatus defaultBranchLabel" data-tone="positive">
          <gr-icon
            class="adminStatusIcon"
            icon="check"
            aria-hidden="true"
          ></gr-icon>
          Default branch
        </span>
      </gr-tooltip-content>
    `;
  }

  private renderRevision(
    item: BranchInfo | TagInfo,
    index: number,
    isHead: boolean,
    canEdit: boolean
  ) {
    return html`
      <div class="revisionContent ${isHead ? 'symbolic' : ''}">
        <code class="revisionValue revisionNoEditing">${item.revision}</code>

        ${!isHead && item.revision
          ? this.renderRevisionCopy(item.revision)
          : nothing}
        ${canEdit
          ? html`
              <gr-tooltip-content has-tooltip title="Change the default branch">
                <gr-button
                  class="rowAction editBtn"
                  link
                  touch-target="none"
                  data-index=${index}
                  aria-label="Edit default branch"
                  @click=${() => this.handleEditRevision(index)}
                >
                  <span class="rowActionContent">
                    <gr-icon icon="edit" aria-hidden="true"></gr-icon>
                    <span>Edit</span>
                  </span>
                </gr-button>
              </gr-tooltip-content>
            `
          : nothing}
      </div>
    `;
  }

  private renderRevisionCopy(revision: string) {
    return html`
      <gr-copy-clipboard
        class="revisionCopy"
        .text=${revision}
        .hideInput=${true}
        .buttonTitle=${'Copy revision'}
        .copyTargetName=${'Revision'}
      ></gr-copy-clipboard>
    `;
  }

  private renderDefaultBranchDialog() {
    if (!this.isEditing) return nothing;
    const index = this.items?.findIndex(item => item.ref === 'HEAD') ?? -1;
    if (index < 0) return nothing;
    return html`
      <dialog
        id="defaultBranchDialog"
        tabindex="-1"
        @cancel=${(e: Event) => {
          e.preventDefault();
          this.handleCancelRevision();
        }}
      >
        <gr-dialog
          admin-layout
          .cancelLabel=${''}
          .confirmLabel=${''}
          @cancel=${() => this.handleCancelRevision()}
        >
          <div class="header adminCreateDialogHeader" slot="header">
            <gr-icon icon="edit" aria-hidden="true"></gr-icon>
            <div class="adminCreateDialogHeading">
              <h2>Edit Default Branch</h2>
              <p>Change where HEAD points.</p>
            </div>
          </div>
          ${this.renderRevisionEditor(index)}
        </gr-dialog>
      </dialog>
    `;
  }

  private renderRevisionEditor(index: number) {
    return html`
      <div class="main revisionEdit editing" slot="main">
        <label for="defaultBranchInput">Branch name *</label>
        <md-outlined-text-field
          id="defaultBranchInput"
          class="editItem"
          aria-label="Default branch"
          placeholder="Branch name"
          .value=${this.revisedRef ?? ''}
          @input=${(e: Event) => {
            const target = e.currentTarget as MdOutlinedTextField;

            this.revisedRef = target.value as GitRef;
          }}
          @keydown=${(e: KeyboardEvent) => {
            if (e.isComposing) return;

            if (e.key === 'Enter') {
              e.preventDefault();
              this.handleSaveRevision(index);
            } else if (e.key === 'Escape') {
              e.preventDefault();
              this.handleCancelRevision();
            }
          }}
        ></md-outlined-text-field>
      </div>
      <div class="revisionEditorActions" slot="footer">
        <gr-button
          class="rowAction cancelBtn editItem"
          link
          touch-target="none"
          @click=${() => this.handleCancelRevision()}
        >
          <span class="rowActionContent">
            <gr-icon icon="close" aria-hidden="true"></gr-icon>
            <span>Cancel</span>
          </span>
        </gr-button>

        <gr-button
          class="rowAction saveBtn editItem"
          primary
          touch-target="none"
          data-index=${index}
          ?disabled=${!this.revisedRef?.trim() ||
          this.revisedRef === this.items?.[index]?.revision}
          @click=${() => this.handleSaveRevision(index)}
        >
          <span class="rowActionContent">
            <gr-icon icon="save" aria-hidden="true"></gr-icon>
            <span>Save</span>
          </span>
        </gr-button>
      </div>
    `;
  }

  private renderTagFields(tag: TagInfo) {
    const message = tag.message?.split(PGP_START)[0].trim() ?? '';

    return html`
      <td class="message" role="cell" ?data-empty=${!message}>
        <span class="fieldLabel">Message</span>

        ${message
          ? html`<div class="messageText">${message}</div>`
          : html`<span class="placeholder">—</span>`}
      </td>

      <td class="tagger" role="cell" ?data-empty=${!tag.tagger}>
        <span class="fieldLabel">Tagger</span>

        ${tag.tagger
          ? this.renderTagger(tag.tagger)
          : html`<span class="placeholder">—</span>`}
      </td>
    `;
  }

  private renderTagger(tagger?: GitPersonInfo) {
    if (!tagger) return nothing;

    return html`
      <div class="taggerDetails">
        <gr-account-label .account=${tagger} clickable></gr-account-label>

        ${tagger.date
          ? html`
              <span class="taggerDate">
                <gr-date-formatter
                  withTooltip
                  .dateStr=${tagger.date}
                ></gr-date-formatter>
              </span>
            `
          : nothing}
      </div>
    `;
  }

  private legacyRenderTagger(tagger?: GitPersonInfo) {
    if (!tagger) return;

    return html`
      <div class="tagger">
        <gr-account-label .account=${tagger} clickable> </gr-account-label>
        (<gr-date-formatter withTooltip .dateStr=${tagger.date}>
        </gr-date-formatter
        >)
      </div>
    `;
  }

  private renderWeblink(info: WebLinkInfo) {
    const url = getSafeAdminWebLinkUrl(info.url);
    const imageUrl = getSafeAdminWebLinkUrl(info.image_url);
    if (!url || !info.name) return nothing;

    return html`
      <gr-tooltip-content
        title=${info.tooltip ?? ''}
        ?has-tooltip=${!!info.tooltip}
      >
        <md-assist-chip
          class="repositoryChip"
          .label=${info.name}
          .href=${url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="${info.name} (opens in a new tab)"
          touch-target="none"
        >
          ${imageUrl
            ? html` <img slot="icon" src=${imageUrl} alt="" /> `
            : html`
                <gr-icon
                  slot="icon"
                  icon="open_in_new"
                  aria-hidden="true"
                ></gr-icon>
              `}
        </md-assist-chip>
      </gr-tooltip-content>
    `;
  }

  private legacyRenderWeblink(info: WebLinkInfo) {
    return html`<gr-weblink imageAndText .info=${info}></gr-weblink>`;
  }

  private renderDeleteButton(name: string, index: number, canDelete: boolean) {
    return html`
      <gr-button
        class="rowAction deleteButton ${canDelete ? 'show' : ''}"
        link
        touch-target="none"
        data-index=${index}
        ?hidden=${!canDelete}
        aria-label="Delete ${name}"
        @click=${() => this.handleDeleteItem(index)}
      >
        <span class="rowActionContent">
          <gr-icon icon="delete" aria-hidden="true"></gr-icon>
          <span>Delete</span>
        </span>
      </gr-button>
    `;
  }

  private renderDeleteDialog() {
    return html`
      <dialog id="modal" tabindex="-1">
        <gr-confirm-delete-item-dialog
          admin-layout
          .repository=${this.repo}
          class="confirmDialog"
          .item=${this.refName}
          .itemTypeName=${this.computeItemName(this.detailType)}
          @confirm=${() => this.handleDeleteItemConfirm()}
          @cancel=${() => this.handleConfirmDialogCancel()}
        ></gr-confirm-delete-item-dialog>
      </dialog>
    `;
  }

  private renderCreateDialog() {
    const itemName = this.computeItemName(this.detailType);
    return html`
      <dialog id="createModal" tabindex="-1">
        <gr-dialog
          admin-layout
          id="createDialog"
          ?disabled=${!this.newItemName}
          confirm-label="Create"
          @confirm=${() => this.handleCreateItem()}
          @cancel=${() => this.handleCloseCreate()}
        >
          <div class="header adminCreateDialogHeader" slot="header">
            <gr-icon icon="add" aria-hidden="true"></gr-icon>
            <div class="adminCreateDialogHeading">
              <h2>Create ${itemName}</h2>
              <p>Create a ${itemName.toLowerCase()} in the repository.</p>
            </div>
          </div>

          <div class="main" slot="main">
            <gr-create-pointer-dialog
              admin-layout
              id="createNewModal"
              .detailType=${this.computeItemName(this.detailType)}
              .itemDetail=${this.detailType}
              .repoName=${this.repo}
              @update-item-name=${() => this.handleUpdateItemName()}
            ></gr-create-pointer-dialog>
          </div>
        </gr-dialog>
      </dialog>
    `;
  }

  // private but used in test
  determineRepoAccess(repo: RepoName) {
    this.canAdd = false;
    if (this.modernLayout) {
      this.isOwner = false;
      return this.restApiService.getRepoAccess(repo).then(access => {
        if (this.repo !== repo) return;

        this.isOwner = !!access?.[repo]?.is_owner;
        this.canAdd = !!access?.[repo]?.can_add;
      });
    } else {
      return this.restApiService.getRepoAccess(repo).then(access => {
        this.isOwner = !!access?.[repo]?.is_owner;
        this.canAdd = !!access?.[repo]?.can_add;
      });
    }
  }

  paramsChanged() {
    if (!this.params?.repo) {
      return Promise.reject(new Error('undefined repo'));
    }

    const detail = this.params.detail;

    if (detail !== RepoDetailView.BRANCHES && detail !== RepoDetailView.TAGS) {
      return;
    }

    const repo = this.params.repo;

    if (this.repo !== repo) {
      this.isOwner = false;
      this.canAdd = false;
    }

    this.repo = repo;
    this.detailType = detail;
    this.filter = this.params.filter ?? '';
    this.offset = Number(this.params.offset ?? 0);

    this.isEditing = false;
    this.revisedRef = undefined;

    this.getLoggedIn().then(loggedIn => {
      if (this.repo !== repo) return;

      this.loggedIn = loggedIn;

      if (loggedIn) {
        this.determineRepoAccess(repo);
      } else {
        this.isOwner = false;
        this.canAdd = false;
      }
    });

    return this.getItems(
      this.filter,
      repo,
      this.itemsPerPage,
      this.offset,
      detail
    );
  }

  legacyParamsChanged() {
    if (!this.params?.repo) {
      return Promise.reject(new Error('undefined repo'));
    }

    if (
      !(
        this.params?.detail === RepoDetailView.BRANCHES ||
        this.params?.detail === RepoDetailView.TAGS
      )
    ) {
      return;
    }

    this.repo = this.params.repo;

    this.getLoggedIn().then(loggedIn => {
      this.loggedIn = loggedIn;
      if (loggedIn && this.repo) {
        this.determineRepoAccess(this.repo);
      }
    });

    this.detailType = this.params.detail;

    this.filter = this.params?.filter ?? '';
    this.offset = Number(this.params?.offset ?? 0);
    if (!this.detailType)
      return Promise.reject(new Error('undefined detailType'));

    return this.legacyGetItems(
      this.filter,
      this.repo,
      this.itemsPerPage,
      this.offset,
      this.detailType
    );
  }

  private async getItems(
    filter: string | undefined,
    repo: RepoName | undefined,
    itemsPerPage: number,
    offset: number | undefined,
    detailType?: string
  ) {
    if (filter === undefined || !repo || offset === undefined) {
      throw new Error('filter or repo or offset undefined');
    }

    if (
      detailType !== RepoDetailView.BRANCHES &&
      detailType !== RepoDetailView.TAGS
    ) {
      throw new Error('unknown detail type');
    }

    const requestId = ++this.itemsRequestId;

    this.loading = true;
    this.items = [];

    const errFn: ErrorCallback = response => {
      if (requestId === this.itemsRequestId) {
        firePageError(response);
      }
    };

    try {
      const items =
        detailType === RepoDetailView.BRANCHES
          ? await this.restApiService.getRepoBranches(
              filter,
              repo,
              itemsPerPage,
              offset,
              errFn
            )
          : await this.restApiService.getRepoTags(
              filter,
              repo,
              itemsPerPage,
              offset,
              errFn
            );

      /*
       * Prevent an old request from overwriting a newer
       * search or branch/tag navigation.
       */
      if (requestId !== this.itemsRequestId) return;

      this.items = items ?? [];
    } finally {
      if (requestId === this.itemsRequestId) {
        this.loading = false;
      }
    }
  }

  // TODO(TS) Move this to object for easier read, understand.
  private legacyGetItems(
    filter: string | undefined,
    repo: RepoName | undefined,
    itemsPerPage: number,
    offset: number | undefined,
    detailType?: string
  ) {
    if (filter === undefined || !repo || offset === undefined) {
      return Promise.reject(new Error('filter or repo or offset undefined'));
    }
    this.loading = true;
    this.items = [];

    const errFn: ErrorCallback = response => {
      firePageError(response);
    };

    if (detailType === RepoDetailView.BRANCHES) {
      return this.restApiService
        .getRepoBranches(filter, repo, itemsPerPage, offset, errFn)
        .then(items => {
          this.items = items ?? [];
          this.loading = false;
        })
        .finally(() => {
          this.loading = false;
        });
    } else if (detailType === RepoDetailView.TAGS) {
      return this.restApiService
        .getRepoTags(filter, repo, itemsPerPage, offset, errFn)
        .then(items => {
          this.items = items ?? [];
        })
        .finally(() => {
          this.loading = false;
        });
    }
    return Promise.reject(new Error('unknown detail type'));
  }

  private getPath() {
    if (this.modernLayout) {
      if (!this.repo || !this.detailType) return '';
    } else {
      if (!this.repo) return '';
      if (!this.detailType) return '';
    }
    return createRepoUrl({
      repo: this.repo,
      detail: this.detailType,
    });
  }

  private computeWeblink(item: ProjectInfo | BranchInfo | TagInfo) {
    return item.web_links ?? [];
  }

  private legacyComputeWeblink(repo: ProjectInfo | BranchInfo | TagInfo) {
    if (!repo.web_links) return [];
    const webLinks = repo.web_links;
    return webLinks.length ? webLinks : [];
  }

  private computeFirstWebLink(item: ProjectInfo | BranchInfo | TagInfo) {
    return this.modernLayout
      ? computeMainCodeBrowserWeblink(item.web_links, this.serverConfig)
      : computeMainCodeBrowserWeblink(item?.web_links, this.serverConfig);
  }

  stripRefs(item: GitRef, detailType?: RepoDetailView) {
    if (this.modernLayout) {
      switch (detailType) {
        case RepoDetailView.BRANCHES:
          return item.replace(/^refs\/heads\//, '');

        case RepoDetailView.TAGS:
          return item.replace(/^refs\/tags\//, '');

        default:
          throw new Error('unknown detailType');
      }
    } else {
      if (detailType === RepoDetailView.BRANCHES) {
        return item.replace('refs/heads/', '');
      } else if (detailType === RepoDetailView.TAGS) {
        return item.replace('refs/tags/', '');
      }
      throw new Error('unknown detailType');
    }
  }

  getLoggedIn() {
    return this.restApiService.getLoggedIn();
  }

  private computeCanEditClass(
    ref?: GitRef,
    detailType?: RepoDetailView,
    isOwner?: boolean
  ) {
    if (this.modernLayout) {
      /*
       * Only the actual symbolic HEAD reference is editable.
       *
       * Do not confuse refs/heads/HEAD or a tag named HEAD
       * with the repository's default branch reference.
       */
      return isOwner && detailType === RepoDetailView.BRANCHES && ref === 'HEAD'
        ? 'canEdit'
        : '';
    } else {
      if (ref === undefined || detailType === undefined) return '';
      return isOwner && this.stripRefs(ref, detailType) === 'HEAD'
        ? 'canEdit'
        : '';
    }
  }

  private handleEditRevision(index: number) {
    const item = this.items?.[index];

    if (!item) return;

    if (
      this.computeCanEditClass(item.ref, this.detailType, this.isOwner) !==
      'canEdit'
    ) {
      return;
    }

    this.revisedRef = item.revision as GitRef;
    this.isEditing = true;

    this.updateComplete.then(() => {
      const dialog = this.renderRoot.querySelector<HTMLDialogElement>(
        '#defaultBranchDialog'
      );
      if (!dialog || !this.isEditing || !this.isConnected) return;
      if (!dialog.open) dialog.showModal();
      this.renderRoot
        .querySelector<MdOutlinedTextField>(
          '.revisionEdit md-outlined-text-field'
        )
        ?.focus();
    });
  }

  private legacyHandleEditRevision(index: number) {
    if (!this.items) return;

    this.revisedRef = this.items[index].revision as GitRef;
    this.isEditing = true;
  }

  private handleCancelRevision() {
    this.isEditing = false;
    if (this.modernLayout) {
      this.revisedRef = undefined;
      this.updateComplete.then(() => {
        this.renderRoot.querySelector<HTMLElement>('.editBtn')?.focus();
      });
    }
  }

  handleSaveRevision(index: number) {
    const revisedRef = this.revisedRef?.trim();

    if (!revisedRef || !this.repo) return;

    const item = this.items?.[index];

    if (
      !item ||
      this.computeCanEditClass(item.ref, this.detailType, this.isOwner) !==
        'canEdit'
    ) {
      return;
    }

    return this.setRepoHead(this.repo, revisedRef as GitRef, index);
  }

  legacyHandleSaveRevision(index: number) {
    if (this.revisedRef && this.repo)
      this.legacySetRepoHead(this.repo, this.revisedRef, index);
  }

  setRepoHead(repo: RepoName, ref: GitRef, index: number) {
    if (!this.items) return;

    return this.restApiService.setRepoHead(repo, ref).then(res => {
      if (res.status >= 400) return;

      /*
       * Do not modify another repository's list if
       * navigation occurred while saving HEAD.
       */
      if (this.repo !== repo || this.detailType !== RepoDetailView.BRANCHES) {
        return;
      }

      this.isEditing = false;
      this.revisedRef = undefined;

      const item = this.items?.[index];

      if (item?.ref === 'HEAD') {
        item.revision = ref;
      }

      /*
       * Changing HEAD may also change which branches
       * are eligible for deletion.
       */
      return this.refreshItems();
    });
  }

  legacySetRepoHead(repo: RepoName, ref: GitRef, index: number) {
    if (!this.items) return;
    return this.restApiService.setRepoHead(repo, ref).then(res => {
      if (res.status < 400) {
        this.isEditing = false;
        this.items![index].revision = ref;
        // This is needed to refresh 'items' property with fresh data,
        // specifically can_delete from the json response.
        this.legacyGetItems(
          this.filter,
          this.repo,
          this.itemsPerPage,
          this.offset,
          this.detailType
        );
      }
    });
  }

  computeItemName(detailType?: RepoDetailView) {
    if (this.modernLayout) {
      switch (detailType) {
        case RepoDetailView.BRANCHES:
          return 'Branch';

        case RepoDetailView.TAGS:
          return 'Tag';

        case undefined:
          return '';

        default:
          throw new Error('unknown detailType');
      }
    } else {
      if (detailType === undefined) return '';
      if (detailType === RepoDetailView.BRANCHES) {
        return 'Branch';
      } else if (detailType === RepoDetailView.TAGS) {
        return 'Tag';
      }
      throw new Error('unknown detailType');
    }
  }

  private refreshItems() {
    return this.getItems(
      this.filter,
      this.repo,
      this.itemsPerPage,
      this.offset,
      this.detailType
    );
  }

  private async handleDeleteItemConfirm() {
    assertIsDefined(this.modal, 'modal');

    this.modal.close();

    const repo = this.repo;
    const refName = this.refName;
    const detailType = this.detailType;

    if (!repo || !refName) {
      throw new Error('undefined repo or refName');
    }

    if (
      detailType !== RepoDetailView.BRANCHES &&
      detailType !== RepoDetailView.TAGS
    ) {
      throw new Error('unknown detail type');
    }

    const response =
      detailType === RepoDetailView.BRANCHES
        ? await this.restApiService.deleteRepoBranches(repo, refName)
        : await this.restApiService.deleteRepoTags(repo, refName);

    if (
      response.status === 204 &&
      this.repo === repo &&
      this.detailType === detailType
    ) {
      return this.refreshItems();
    }
  }

  private legacyHandleDeleteItemConfirm() {
    assertIsDefined(this.modal, 'modal');
    this.modal.close();
    if (!this.repo || !this.refName) {
      return Promise.reject(new Error('undefined repo or refName'));
    }
    if (this.detailType === RepoDetailView.BRANCHES) {
      return this.restApiService
        .deleteRepoBranches(this.repo, this.refName)
        .then(itemDeleted => {
          if (itemDeleted.status === 204) {
            this.legacyGetItems(
              this.filter,
              this.repo,
              this.itemsPerPage,
              this.offset,
              this.detailType
            );
          }
        });
    } else if (this.detailType === RepoDetailView.TAGS) {
      return this.restApiService
        .deleteRepoTags(this.repo, this.refName)
        .then(itemDeleted => {
          if (itemDeleted.status === 204) {
            this.legacyGetItems(
              this.filter,
              this.repo,
              this.itemsPerPage,
              this.offset,
              this.detailType
            );
          }
        });
    }
    return Promise.reject(new Error('unknown detail type'));
  }

  private handleConfirmDialogCancel() {
    assertIsDefined(this.modal, 'modal');

    this.modal.close();
  }

  private handleDeleteItem(index: number) {
    const item = this.items?.[index];

    if (!item?.can_delete) return;

    assertIsDefined(this.modal, 'modal');

    const name = this.stripRefs(item.ref, this.detailType) as GitRef;

    if (!name) return;

    this.refName = name;

    this.modal.showModal();
  }

  private legacyHandleDeleteItem(index: number) {
    if (!this.items) return;
    assertIsDefined(this.modal, 'modal');
    const name = this.stripRefs(
      this.items[index].ref,
      this.detailType
    ) as GitRef;
    if (!name) return;
    this.refName = name;
    this.modal.showModal();
  }

  handleCreateItem() {
    assertIsDefined(this.createNewModal, 'createNewModal');

    this.createNewModal.handleCreateItem();

    this.handleCloseCreate();
  }

  handleCloseCreate() {
    assertIsDefined(this.createModal, 'createModal');

    this.createModal.close();
  }

  handleCreateClicked() {
    assertIsDefined(this.createModal, 'createModal');

    this.createModal.showModal();
    this.createNewModal?.focus();
  }

  private handleUpdateItemName() {
    assertIsDefined(this.createNewModal, 'createNewModal');

    this.newItemName = !!this.createNewModal.itemName;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gr-repo-detail-list': GrRepoDetailList;
  }
}
